/**
 * ListenStage – Stage 1: "הקשבה / Hagiva"
 *
 * Displays all phrases in the lesson.
 * Each phrase card has a large "Play Audio" button.
 * On load, plays the Amharic instruction automatically.
 */

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { useAppContext } from '../../context/AppContext';
import { speakHebrew, speakAmharicInstruction, stopSpeaking } from '../../utils/audioManager';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../theme';

// ─── Phrase Card ──────────────────────────────────────────────────────────────

function PhraseCard({ phrase, color, isPlaying, onPlay }) {
  return (
    <View style={[styles.phraseCard, SHADOWS.card]}>
      {/* Hebrew – largest, RTL */}
      <Text style={styles.hebrewText} writingDirection="rtl">
        {phrase.he}
      </Text>

      {/* Amharic */}
      <Text style={styles.amharicText}>{phrase.am}</Text>

      {/* Phonetic */}
      <Text style={styles.phoneticText}>{phrase.phonetic}</Text>

      {/* Play button */}
      <TouchableOpacity
        style={[styles.playButton, { backgroundColor: color }, isPlaying && styles.playButtonActive]}
        onPress={onPlay}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`שמע: ${phrase.he}`}
      >
        {isPlaying ? (
          <ActivityIndicator color="#FFF" size="small" />
        ) : (
          <Text style={styles.playButtonText}>▶  שמע  ·  ስማ</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ─── ListenStage ──────────────────────────────────────────────────────────────

export default function ListenStage({ lesson, category, onComplete }) {
  const { setAudioPlaying, audioState } = useAppContext();
  const [loadingInstruction, setLoadingInstruction] = useState(true);
  const [playingPhraseId, setPlayingPhraseId] = useState(null);

  // Auto-play Amharic instruction on mount
  useEffect(() => {
    let cancelled = false;

    async function playInstruction() {
      setLoadingInstruction(true);
      try {
        await speakAmharicInstruction(
          category.amharicInstruction ?? 'ከታች ያለውን የድምጽ ቁልፍ ይጫኑ'
        );
      } catch (e) {
        console.warn('[ListenStage] Instruction audio error:', e);
      } finally {
        if (!cancelled) setLoadingInstruction(false);
      }
    }

    playInstruction();
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [category.amharicInstruction]);

  const handlePlayPhrase = useCallback(
    async (phrase) => {
      if (playingPhraseId === phrase.id) return; // Debounce

      stopSpeaking();
      setPlayingPhraseId(phrase.id);
      setAudioPlaying(true, phrase.audio_key);

      try {
        await speakHebrew(phrase.he, { rate: 0.75 });
      } finally {
        setPlayingPhraseId(null);
        setAudioPlaying(false, null);
      }
    },
    [playingPhraseId, setAudioPlaying]
  );

  const allPhrasesCount = lesson.phrases.length;

  return (
    <View style={styles.container}>
      {/* Stage header */}
      <View style={[styles.stageHeader, { backgroundColor: category.color }]}>
        <Text style={styles.stageNumber}>שלב 1 · ደረጃ 1</Text>
        <Text style={styles.stageTitle}>הקשבה · ማዳመጥ</Text>
        <Text style={styles.stageSubtitle}>Hagiva – Listen</Text>
      </View>

      {/* Amharic instruction banner */}
      <View style={styles.instructionBanner}>
        {loadingInstruction ? (
          <ActivityIndicator color={category.color} size="small" />
        ) : (
          <Text style={styles.instructionText}>
            🔊  {category.amharicInstruction ?? 'ከታች ያለውን የድምጽ ቁልፍ ይጫኑ'}
          </Text>
        )}
      </View>

      {/* Phrase count */}
      <Text style={styles.phraseCount}>
        {allPhrasesCount} צירופים · {allPhrasesCount} ሐረጎች
      </Text>

      {/* Phrase list */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {lesson.phrases.map((phrase) => (
          <PhraseCard
            key={phrase.id}
            phrase={phrase}
            color={category.color}
            isPlaying={playingPhraseId === phrase.id}
            onPlay={() => handlePlayPhrase(phrase)}
          />
        ))}

        {/* Continue button */}
        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: category.color }]}
          onPress={onComplete}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.continueText}>המשך ←  ቀጥል</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.stageListenBg,
  },
  stageHeader: {
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
  },
  stageNumber: {
    fontSize: FONTS.xs,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  stageTitle: {
    fontSize: FONTS.xl,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
    writingDirection: 'rtl',
  },
  stageSubtitle: {
    fontSize: FONTS.sm,
    color: 'rgba(255,255,255,0.75)',
    fontStyle: 'italic',
  },
  instructionBanner: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  instructionText: {
    fontSize: FONTS.sm,
    color: COLORS.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
  },
  phraseCount: {
    textAlign: 'center',
    fontSize: FONTS.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    marginTop: SPACING.sm,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl,
  },

  // Phrase card
  phraseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  hebrewText: {
    fontSize: FONTS.xl,
    fontWeight: '900',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
    lineHeight: FONTS.xl * 1.4,
  },
  amharicText: {
    fontSize: FONTS.md,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  phoneticText: {
    fontSize: FONTS.sm,
    fontStyle: 'italic',
    color: '#888',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    minWidth: 180,
    ...SHADOWS.button,
  },
  playButtonActive: {
    opacity: 0.75,
  },
  playButtonText: {
    fontSize: FONTS.md,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // Continue button
  continueButton: {
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.lg,
    marginTop: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.button,
  },
  continueText: {
    fontSize: FONTS.lg,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
});
