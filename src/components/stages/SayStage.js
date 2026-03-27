/**
 * SayStage – Stage 2: "דיבור / Diibur"
 *
 * Presents one Hebrew phrase at a time.
 * The user presses the large red Record button to speak,
 * then the app uses the STT placeholder to transcribe.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  Platform,
} from 'react-native';

import { useAppContext } from '../../context/AppContext';
import {
  speakHebrew,
  speakAmharicInstruction,
  stopSpeaking,
  startRecording,
  stopRecording,
  transcribeAudio,
} from '../../utils/audioManager';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../theme';

// Recording states
const STATE = {
  IDLE:        'idle',
  LISTENING:   'listening', // User is speaking
  PROCESSING:  'processing', // Whisper is working
  DONE:        'done',
};

// ─── Pulse animation for Record button ───────────────────────────────────────

function usePulse(active) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      scale.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.12, duration: 500, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1.0,  duration: 500, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [active, scale]);

  return scale;
}

// ─── SayStage ─────────────────────────────────────────────────────────────────

export default function SayStage({ lesson, category, onComplete }) {
  const { setRecording, setProcessingSTT, setTranscription } = useAppContext();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [recordState, setRecordState]   = useState(STATE.IDLE);
  const [transcription, setLocalTranscription] = useState(null);
  const [attempts, setAttempts]          = useState({}); // phraseId → attempts count
  const pulseScale = usePulse(recordState === STATE.LISTENING);

  const currentPhrase = lesson.phrases[currentIndex];
  const isLastPhrase  = currentIndex === lesson.phrases.length - 1;

  // Play Amharic instruction on mount
  useEffect(() => {
    speakAmharicInstruction('ቃሉን ካዳመጡ በኋላ ይናገሩ').catch(console.warn);
    return () => stopSpeaking();
  }, []);

  // Auto-play Hebrew phrase when it changes
  useEffect(() => {
    if (!currentPhrase) return;
    const timer = setTimeout(() => {
      speakHebrew(currentPhrase.he, { rate: 0.75 }).catch(console.warn);
    }, 400);
    return () => clearTimeout(timer);
  }, [currentPhrase]);

  // ── Recording lifecycle ──────────────────────────────────────────────────

  const handleRecord = useCallback(async () => {
    if (recordState !== STATE.IDLE && recordState !== STATE.DONE) return;

    setLocalTranscription(null);
    setRecordState(STATE.LISTENING);
    setRecording(true);

    let fileUri = null;
    try {
      await startRecording();
    } catch (err) {
      console.warn('[SayStage] startRecording error:', err);
      setRecordState(STATE.IDLE);
      setRecording(false);
      return;
    }

    // On web/simulator, auto-stop after 4 seconds if user doesn't tap stop
    const autoStopTimeout = setTimeout(() => handleStopRecording(fileUri), 4000);
    // Store cleanup
    handleRecord._autoStop = autoStopTimeout;
  }, [recordState]);

  const handleStopRecording = useCallback(async () => {
    if (recordState !== STATE.LISTENING) return;
    clearTimeout(handleRecord._autoStop);

    setRecordState(STATE.PROCESSING);
    setRecording(false);
    setProcessingSTT(true);

    let uri = null;
    try {
      uri = await stopRecording();
    } catch (err) {
      console.warn('[SayStage] stopRecording error:', err);
    }

    // Transcribe (placeholder function)
    let result = '';
    try {
      result = await transcribeAudio(uri, currentPhrase.he);
    } catch (err) {
      console.warn('[SayStage] transcribeAudio error:', err);
      result = currentPhrase.he; // Fail-safe: assume correct
    }

    setLocalTranscription(result);
    setTranscription(result);
    setProcessingSTT(false);
    setRecordState(STATE.DONE);

    // Track attempts
    setAttempts((prev) => ({
      ...prev,
      [currentPhrase.id]: (prev[currentPhrase.id] ?? 0) + 1,
    }));
  }, [recordState, currentPhrase, setRecording, setProcessingSTT, setTranscription]);

  // Toggle record / stop with a single button
  const handleRecordToggle = useCallback(() => {
    if (recordState === STATE.LISTENING) {
      handleStopRecording();
    } else {
      handleRecord();
    }
  }, [recordState, handleRecord, handleStopRecording]);

  const handleNext = useCallback(() => {
    setRecordState(STATE.IDLE);
    setLocalTranscription(null);
    if (isLastPhrase) {
      onComplete();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }, [isLastPhrase, onComplete]);

  const handleReplay = useCallback(() => {
    speakHebrew(currentPhrase.he, { rate: 0.7 }).catch(console.warn);
  }, [currentPhrase]);

  // ── Render ───────────────────────────────────────────────────────────────

  const buttonColor =
    recordState === STATE.LISTENING ? COLORS.recordBtn : category.color;
  const buttonLabel =
    recordState === STATE.LISTENING  ? '■  עצור  ·  አቁም' :
    recordState === STATE.PROCESSING ? '⏳  מעבד…  ·  በሂደት ላይ…' :
    '🎙  דבר  ·  ተናገር';

  return (
    <View style={styles.container}>
      {/* Stage header */}
      <View style={[styles.stageHeader, { backgroundColor: category.color }]}>
        <Text style={styles.stageNumber}>שלב 2 · ደረጃ 2</Text>
        <Text style={styles.stageTitle}>דיבור · ንግግር</Text>
        <Text style={styles.stageSubtitle}>Diibur – Speak</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Progress indicator */}
        <Text style={styles.progressText}>
          {currentIndex + 1} / {lesson.phrases.length}
        </Text>

        {/* Current phrase */}
        <View style={[styles.phraseBox, SHADOWS.card]}>
          <Text style={styles.hebrewPhrase} writingDirection="rtl">
            {currentPhrase.he}
          </Text>
          <Text style={styles.amharicPhrase}>{currentPhrase.am}</Text>
          <Text style={styles.phoneticPhrase}>{currentPhrase.phonetic}</Text>

          {/* Replay button */}
          <TouchableOpacity
            style={[styles.replayButton, { borderColor: category.color }]}
            onPress={handleReplay}
            accessibilityLabel="שמע שוב"
          >
            <Text style={[styles.replayText, { color: category.color }]}>
              ↩  שמע שוב  ·  እንደገና ስማ
            </Text>
          </TouchableOpacity>
        </View>

        {/* Instruction */}
        <Text style={styles.instructionText}>
          {recordState === STATE.IDLE && '⬇  לחץ על הכפתור האדום ודבר  ·  ቀይ ቁልፉን ይጫኑ'}
          {recordState === STATE.LISTENING && '🔴  מקשיב…  ·  ሲሰማ ነው…'}
          {recordState === STATE.PROCESSING && '⏳  מעבד הקלטה…  ·  ድምጽ በሂደት ላይ…'}
          {recordState === STATE.DONE && '✅  הושלם  ·  ተጠናቀቀ'}
        </Text>

        {/* BIG Record button */}
        <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
          <TouchableOpacity
            style={[
              styles.recordButton,
              { backgroundColor: recordState === STATE.LISTENING ? COLORS.recordBtn : category.color },
              recordState === STATE.PROCESSING && styles.recordButtonDisabled,
            ]}
            onPress={handleRecordToggle}
            disabled={recordState === STATE.PROCESSING}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
          >
            <Text style={styles.recordIcon}>
              {recordState === STATE.LISTENING ? '⏹' :
               recordState === STATE.PROCESSING ? '⌛' : '🎙'}
            </Text>
            <Text style={styles.recordLabel}>{buttonLabel}</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Transcription result */}
        {transcription !== null && (
          <View style={styles.transcriptionBox}>
            <Text style={styles.transcriptionLabel}>שמעתי · የሰማሁት:</Text>
            <Text style={styles.transcriptionText} writingDirection="rtl">
              {transcription || '(ללא תוצאה)'}
            </Text>
          </View>
        )}

        {/* Next / Continue */}
        {recordState === STATE.DONE && (
          <TouchableOpacity
            style={[styles.nextButton, { backgroundColor: COLORS.nextBtn }]}
            onPress={handleNext}
            activeOpacity={0.85}
          >
            <Text style={styles.nextText}>
              {isLastPhrase ? 'למבחן ← · ለፈተና →' : 'הבא ← · ቀጣይ →'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Skip phrase (for accessibility) */}
        {recordState === STATE.IDLE && !isLastPhrase && (
          <TouchableOpacity onPress={handleNext} style={styles.skipButton}>
            <Text style={styles.skipText}>דלג · ዝለል</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.stageSayBg,
  },
  stageHeader: {
    paddingVertical: SPACING.lg,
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
  content: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    paddingBottom: SPACING.xxl,
  },
  progressText: {
    fontSize: FONTS.sm,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },

  // Phrase box
  phraseBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    width: '100%',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  hebrewPhrase: {
    fontSize: FONTS.xxl,
    fontWeight: '900',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: FONTS.xxl * 1.4,
    marginBottom: SPACING.sm,
  },
  amharicPhrase: {
    fontSize: FONTS.lg,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  phoneticPhrase: {
    fontSize: FONTS.md,
    fontStyle: 'italic',
    color: '#888',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  replayButton: {
    borderWidth: 2,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xs,
  },
  replayText: {
    fontSize: FONTS.sm,
    fontWeight: '700',
  },

  // Instruction
  instructionText: {
    fontSize: FONTS.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginVertical: SPACING.md,
    fontWeight: '600',
    minHeight: 30,
  },

  // Record button – BIG red pill
  recordButton: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.md,
    ...SHADOWS.button,
  },
  recordButtonDisabled: {
    opacity: 0.55,
  },
  recordIcon: {
    fontSize: 64,
    marginBottom: SPACING.xs,
  },
  recordLabel: {
    fontSize: FONTS.md,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  // Transcription
  transcriptionBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    width: '100%',
    marginTop: SPACING.md,
    ...SHADOWS.card,
  },
  transcriptionLabel: {
    fontSize: FONTS.xs,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginBottom: 4,
  },
  transcriptionText: {
    fontSize: FONTS.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },

  // Next
  nextButton: {
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    marginTop: SPACING.lg,
    ...SHADOWS.button,
  },
  nextText: {
    fontSize: FONTS.lg,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Skip
  skipButton: {
    marginTop: SPACING.md,
    padding: SPACING.sm,
  },
  skipText: {
    fontSize: FONTS.sm,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
});
