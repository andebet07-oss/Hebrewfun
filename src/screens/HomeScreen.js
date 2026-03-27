/**
 * HomeScreen – Main dashboard for "עברית בצעדים"
 *
 * Shows a 2-column grid of category cards.
 * Each card navigates to the first lesson in that category.
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';

import { useAppContext } from '../context/AppContext';
import CategoryCard from '../components/CategoryCard';
import { COLORS, FONTS, SPACING } from '../theme';

export default function HomeScreen({ navigation }) {
  const { categories, progress, startLesson } = useAppContext();

  const handleCategoryPress = useCallback(
    (category) => {
      const firstLesson = category.lessons[0];
      if (!firstLesson) return;
      startLesson(category.id, firstLesson.id);
      navigation.navigate('Lesson', {
        categoryId: category.id,
        lessonId: firstLesson.id,
      });
    },
    [navigation, startLesson]
  );

  const renderCard = useCallback(
    ({ item, index }) => {
      const catProgress = progress[item.id];
      const completed   = catProgress?.completedLessons?.length ?? 0;
      const total       = item.lessons?.length ?? 0;

      // Pair cards in rows of 2
      if (index % 2 !== 0) return null; // Skip odd indices (rendered with even)

      const nextItem = categories[index + 1];

      return (
        <View style={styles.row}>
          <CategoryCard
            category={item}
            onPress={() => handleCategoryPress(item)}
            completed={completed}
            total={total}
          />
          {nextItem ? (
            <CategoryCard
              category={nextItem}
              onPress={() => handleCategoryPress(nextItem)}
              completed={progress[nextItem.id]?.completedLessons?.length ?? 0}
              total={nextItem.lessons?.length ?? 0}
            />
          ) : (
            <View style={styles.emptyCard} />
          )}
        </View>
      );
    },
    [categories, progress, handleCategoryPress]
  );

  const totalScore = Object.values(progress).reduce((sum, p) => sum + p.score, 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.family} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>עברית בצעדים</Text>
        <Text style={styles.headerSubtitle}>עברית ትማሩ</Text>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>⭐ {totalScore}</Text>
        </View>
      </View>

      {/* Instruction */}
      <Text style={styles.instruction}>בחר נושא · ርዕስ ይምረጡ</Text>

      {/* Category grid */}
      <FlatList
        data={categories}
        renderItem={renderCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.family,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONTS.xl,
    fontWeight: '900',
    color: '#FFFFFF',
    writingDirection: 'rtl',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: FONTS.md,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  scoreBadge: {
    marginTop: SPACING.sm,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
  },
  scoreText: {
    fontSize: FONTS.sm,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  instruction: {
    textAlign: 'center',
    fontSize: FONTS.md,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginVertical: SPACING.md,
    writingDirection: 'rtl',
  },
  grid: {
    paddingHorizontal: SPACING.sm,
    paddingBottom: SPACING.xxl,
  },
  row: {
    flexDirection: 'row',
  },
  emptyCard: {
    flex: 1,
    margin: SPACING.sm,
  },
});
