/**
 * LessonScreen – Multi-stage lesson container.
 *
 * Wraps the three stage components (Listen → Say → Succeed)
 * and manages the stage transition via AppContext.
 *
 * Stage order: listen → say → succeed → done (back to Home)
 */

import React, { useCallback, useLayoutEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';

import { useAppContext } from '../context/AppContext';
import ListenStage  from '../components/stages/ListenStage';
import SayStage     from '../components/stages/SayStage';
import SucceedStage from '../components/stages/SucceedStage';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';

const STAGE_ORDER = ['listen', 'say', 'succeed'];

// Stage labels for the breadcrumb bar
const STAGE_META = {
  listen:  { label: 'הקשבה · ማዳመጥ', icon: '👂', color: COLORS.playBtn  },
  say:     { label: 'דיבור · ንግግር',  icon: '🎙', color: COLORS.recordBtn },
  succeed: { label: 'מבחן · ፈተና',    icon: '🏆', color: COLORS.nextBtn   },
};

// ─── Stage breadcrumb ─────────────────────────────────────────────────────────

function StageBreadcrumb({ currentStage, categoryColor }) {
  return (
    <View style={styles.breadcrumb}>
      {STAGE_ORDER.map((s, i) => {
        const meta       = STAGE_META[s];
        const isActive   = s === currentStage;
        const isDone     = STAGE_ORDER.indexOf(s) < STAGE_ORDER.indexOf(currentStage);
        const opacity    = isActive ? 1 : isDone ? 0.6 : 0.3;
        return (
          <React.Fragment key={s}>
            <View style={[styles.stepDot, { backgroundColor: categoryColor, opacity }]}>
              <Text style={styles.stepIcon}>{isDone ? '✓' : meta.icon}</Text>
            </View>
            {i < STAGE_ORDER.length - 1 && (
              <View style={[styles.stepLine, { opacity: isDone ? 0.6 : 0.2 }]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ─── LessonScreen ─────────────────────────────────────────────────────────────

export default function LessonScreen({ route, navigation }) {
  const { categoryId, lessonId } = route.params;
  const {
    getCategoryById,
    getLessonById,
    getCurrentStage,
    advanceToStage,
    closeLesson,
  } = useAppContext();

  const category = getCategoryById(categoryId);
  const lesson   = getLessonById(categoryId, lessonId);
  const stage    = getCurrentStage(categoryId, lessonId);

  // Configure the nav header
  useLayoutEffect(() => {
    navigation.setOptions({
      title: lesson?.title_he ?? 'שיעור',
      headerStyle: { backgroundColor: category?.color ?? COLORS.family },
      headerTintColor: '#FFFFFF',
      headerTitleStyle: { fontWeight: '900', fontSize: FONTS.md },
      headerLeft: () => (
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            Alert.alert(
              'יציאה משיעור · ከትምህርቱ ውጣ',
              'האם ברצונך לעזוב את השיעור? · ትምህርቱን ለቀው ለመውጣት ይፈልጋሉ?',
              [
                { text: 'ביטול · ሰርዝ', style: 'cancel' },
                {
                  text: 'יציאה · ውጣ',
                  style: 'destructive',
                  onPress: () => { closeLesson(); navigation.goBack(); },
                },
              ]
            );
          }}
        >
          <Text style={styles.backBtnText}>← חזרה</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, lesson, category, closeLesson]);

  // ── Stage advance callbacks ──────────────────────────────────────────────

  const handleListenComplete = useCallback(() => {
    advanceToStage(categoryId, lessonId, 'say');
  }, [advanceToStage, categoryId, lessonId]);

  const handleSayComplete = useCallback(() => {
    advanceToStage(categoryId, lessonId, 'succeed');
  }, [advanceToStage, categoryId, lessonId]);

  const handleSucceedComplete = useCallback(() => {
    advanceToStage(categoryId, lessonId, 'done');
    Alert.alert(
      '🎉 שיעור הושלם! · ትምህርቱ ተጠናቀቀ!',
      'כל הכבוד! השיעור הסתיים בהצלחה.\nእናንተ ጥሩ ናችሁ! ትምህርቱ ተጠናቅቋል።',
      [
        {
          text: 'חזרה לבית · ወደ ቤት ተመለስ',
          onPress: () => { closeLesson(); navigation.goBack(); },
        },
      ]
    );
  }, [advanceToStage, categoryId, lessonId, closeLesson, navigation]);

  // ── Guard: missing data ───────────────────────────────────────────────────

  if (!category || !lesson) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>שגיאה: שיעור לא נמצא · ስህተት: ትምህርቱ አልተገኘም</Text>
      </View>
    );
  }

  // ── Render current stage ──────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {/* Breadcrumb */}
      <StageBreadcrumb currentStage={stage} categoryColor={category.color} />

      {/* Stage title strip */}
      <View style={styles.stageTitleStrip}>
        <Text style={styles.stageTitleText}>
          {STAGE_META[stage]?.icon}  {STAGE_META[stage]?.label ?? ''}
        </Text>
      </View>

      {/* Stage content */}
      <View style={styles.stageContent}>
        {stage === 'listen' && (
          <ListenStage
            lesson={lesson}
            category={category}
            onComplete={handleListenComplete}
          />
        )}
        {stage === 'say' && (
          <SayStage
            lesson={lesson}
            category={category}
            onComplete={handleSayComplete}
          />
        )}
        {stage === 'succeed' && (
          <SucceedStage
            lesson={lesson}
            category={category}
            onComplete={handleSucceedComplete}
          />
        )}
        {stage === 'done' && (
          <View style={styles.doneContainer}>
            <Text style={styles.doneEmoji}>🎓</Text>
            <Text style={styles.doneText}>שיעור הושלם!</Text>
            <Text style={styles.doneSubtext}>ትምህርቱ ተጠናቀቀ!</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Breadcrumb
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stepDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIcon: {
    fontSize: 22,
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: COLORS.border,
    maxWidth: 60,
  },

  // Stage title
  stageTitleStrip: {
    backgroundColor: '#F5F5F5',
    paddingVertical: SPACING.xs,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stageTitleText: {
    fontSize: FONTS.sm,
    fontWeight: '800',
    color: COLORS.textSecondary,
    writingDirection: 'rtl',
  },

  // Stage content wrapper
  stageContent: {
    flex: 1,
  },

  // Navigation header back button
  backBtn: {
    paddingLeft: SPACING.sm,
    paddingRight: SPACING.md,
  },
  backBtnText: {
    fontSize: FONTS.sm,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Error state
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    fontSize: FONTS.md,
    color: COLORS.error,
    textAlign: 'center',
    fontWeight: '700',
  },

  // Done state
  doneContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneEmoji: {
    fontSize: 96,
  },
  doneText: {
    fontSize: FONTS.xl,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    writingDirection: 'rtl',
  },
  doneSubtext: {
    fontSize: FONTS.lg,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
});
