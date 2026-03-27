/**
 * SucceedStage – Stage 3: "מבחן / Machan"
 *
 * Quiz: shows each phrase's Hebrew audio and asks the user to
 * speak it back. Uses calculateSpeechMatch() to score each answer.
 * Uses placeholder STT (simulated Whisper response).
 *
 * Flow per question:
 *   1. Play Hebrew audio automatically
 *   2. User presses Record → speaks phrase
 *   3. STT returns transcription
 *   4. calculateSpeechMatch() scores it
 *   5. Show pass/fail feedback → next question
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
} from 'react-native';

import { useAppContext }              from '../../context/AppContext';
import { speakHebrew, startRecording, stopRecording, transcribeAudio } from '../../utils/audioManager';
import { calculateSpeechMatch }      from '../../utils/speechMatcher';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../theme';

// Quiz states
const Q_STATE = {
  PLAYING:    'playing',    // Auto-playing Hebrew audio
  READY:      'ready',      // Waiting for user to press Record
  RECORDING:  'recording',  // User is speaking
  PROCESSING: 'processing', // STT working
  RESULT:     'result',     // Score shown
};

// ─── Progress dots ────────────────────────────────────────────────────────────

function ProgressDots({ total, current, results }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }).map((_, i) => {
        const result = results[i];
        const isCurrent = i === current;
        const bg =
          result === undefined ? (isCurrent ? '#999' : COLORS.border) :
          result.passed ? COLORS.success : COLORS.error;
        return (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: bg },
              isCurrent && styles.dotActive,
            ]}
          />
        );
      })}
    </View>
  );
}

// ─── Score badge shown after each question ────────────────────────────────────

function ScoreBadge({ result }) {
  const bg = result.isGreat ? COLORS.success : result.passed ? COLORS.warning : COLORS.error;
  return (
    <Animated.View style={[styles.scoreBadge, { backgroundColor: bg }]}>
      <Text style={styles.scorePct}>{result.scorePercent}%</Text>
      <Text style={styles.scoreFeedbackHe}>{result.feedback_he}</Text>
      <Text style={styles.scoreFeedbackAm}>{result.feedback_am}</Text>
      {result.scorePercent < 100 && (
        <View style={styles.compareRow}>
          <Text style={styles.compareLabel}>הגית · ያዳምጠው:</Text>
          <Text style={styles.compareUser}>{result.userSaid}</Text>
          <Text style={styles.compareLabel}>נכון · ትክክለኛ:</Text>
          <Text style={styles.compareCorrect}>{result.expected}</Text>
        </View>
      )}
    </Animated.View>
  );
}

// ─── SucceedStage ─────────────────────────────────────────────────────────────

export default function SucceedStage({ lesson, category, onComplete }) {
  const { setRecording, setProcessingSTT, setTranscription, completeLesson } = useAppContext();

  const [qIndex,    setQIndex]    = useState(0);
  const [qState,    setQState]    = useState(Q_STATE.PLAYING);
  const [results,   setResults]   = useState([]);
  const [curResult, setCurResult] = useState(null);
  const [finished,  setFinished]  = useState(false);

  // Summary stats
  const [finalScore, setFinalScore] = useState(null);

  const phrases = lesson.phrases;
  const currentPhrase = phrases[qIndex];

  // ── Auto-play audio for each new question ───────────────────────────────

  useEffect(() => {
    if (finished) return;
    setQState(Q_STATE.PLAYING);
    setCurResult(null);

    speakHebrew(currentPhrase.he, { rate: 0.75 })
      .then(() => setQState(Q_STATE.READY))
      .catch(() => setQState(Q_STATE.READY));
  }, [qIndex, finished]);

  // ── Recording ────────────────────────────────────────────────────────────

  const handleStartRecord = useCallback(async () => {
    if (qState !== Q_STATE.READY) return;
    setQState(Q_STATE.RECORDING);
    setRecording(true);
    try {
      await startRecording();
    } catch (e) {
      console.warn('[SucceedStage] startRecording:', e);
      setQState(Q_STATE.READY);
      setRecording(false);
    }
  }, [qState, setRecording]);

  const handleStopRecord = useCallback(async () => {
    if (qState !== Q_STATE.RECORDING) return;
    setQState(Q_STATE.PROCESSING);
    setRecording(false);
    setProcessingSTT(true);

    let uri = null;
    try { uri = await stopRecording(); } catch (e) { console.warn(e); }

    let spokenText = '';
    try {
      spokenText = await transcribeAudio(uri, currentPhrase.he);
    } catch (e) {
      console.warn('[SucceedStage] transcribeAudio:', e);
      spokenText = currentPhrase.he;
    }

    setTranscription(spokenText);
    setProcessingSTT(false);

    // Score it
    const matchResult = calculateSpeechMatch(spokenText, currentPhrase.he);
    setCurResult(matchResult);
    setResults((prev) => [...prev, matchResult]);
    setQState(Q_STATE.RESULT);
  }, [qState, currentPhrase, setRecording, setProcessingSTT, setTranscription]);

  const handleRecordToggle = useCallback(() => {
    if (qState === Q_STATE.READY)      handleStartRecord();
    else if (qState === Q_STATE.RECORDING) handleStopRecord();
  }, [qState, handleStartRecord, handleStopRecord]);

  // ── Next question / finish ───────────────────────────────────────────────

  const handleNext = useCallback(() => {
    const isLast = qIndex === phrases.length - 1;
    if (isLast) {
      // Calculate final score
      const allResults = [...results];
      const avg = allResults.reduce((s, r) => s + r.score, 0) / allResults.length;
      const passed = avg >= 0.7;
      setFinalScore({ avg, passed, pct: Math.round(avg * 100) });
      setFinished(true);
      completeLesson(category.id, lesson.id);
    } else {
      setQIndex((i) => i + 1);
    }
  }, [qIndex, phrases.length, results, completeLesson, category.id, lesson.id]);

  // ── Replay question audio ────────────────────────────────────────────────

  const handleReplay = useCallback(() => {
    setQState(Q_STATE.PLAYING);
    speakHebrew(currentPhrase.he, { rate: 0.7 })
      .then(() => setQState(Q_STATE.READY))
      .catch(() => setQState(Q_STATE.READY));
  }, [currentPhrase]);

  // ─── Finished screen ────────────────────────────────────────────────────

  if (finished && finalScore) {
    const bg = finalScore.passed ? COLORS.stageSucceedBg : COLORS.stageSayBg;
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <View style={[styles.stageHeader, { backgroundColor: category.color }]}>
          <Text style={styles.stageTitle}>מבחן הושלם! · ፈተናው ተጠናቀቀ!</Text>
        </View>
        <ScrollView contentContainerStyle={styles.finishContent}>
          <Text style={styles.trophyEmoji}>{finalScore.passed ? '🏆' : '💪'}</Text>
          <Text style={styles.finalPct}>{finalScore.pct}%</Text>
          <Text style={styles.finalFeedbackHe}>
            {finalScore.passed ? '🎉 כל הכבוד! עברת את המבחן!' : '💪 המשך להתאמן!'}
          </Text>
          <Text style={styles.finalFeedbackAm}>
            {finalScore.passed ? '🎉 እናንተ ጥሩ ናችሁ! ፈተናው አለፉ!' : '💪 ልምምድ ይቀጥሉ!'}
          </Text>

          {/* Per-phrase summary */}
          {phrases.map((p, i) => {
            const r = results[i];
            if (!r) return null;
            return (
              <View key={p.id} style={[styles.summaryRow, { borderLeftColor: r.passed ? COLORS.success : COLORS.error }]}>
                <Text style={styles.summaryHe}>{p.he}</Text>
                <Text style={styles.summaryPct}>{r.scorePercent}%  {r.passed ? '✅' : '❌'}</Text>
              </View>
            );
          })}

          <TouchableOpacity
            style={[styles.doneButton, { backgroundColor: category.color }]}
            onPress={onComplete}
          >
            <Text style={styles.doneText}>סיום 🎓 · ጨርስ 🎓</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ─── Active quiz UI ─────────────────────────────────────────────────────

  const isRecording   = qState === Q_STATE.RECORDING;
  const isProcessing  = qState === Q_STATE.PROCESSING;
  const isReady       = qState === Q_STATE.READY;
  const isResult      = qState === Q_STATE.RESULT;

  return (
    <View style={styles.container}>
      {/* Stage header */}
      <View style={[styles.stageHeader, { backgroundColor: category.color }]}>
        <Text style={styles.stageNumber}>שלב 3 · ደረጃ 3</Text>
        <Text style={styles.stageTitle}>מבחן · ፈተና</Text>
        <Text style={styles.stageSubtitle}>Machan – Quiz</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Progress dots */}
        <ProgressDots total={phrases.length} current={qIndex} results={results} />

        {/* Question card */}
        <View style={[styles.questionCard, SHADOWS.card]}>
          <Text style={styles.questionLabel}>אמור את המשפט הזה · ይህን ዓረፍተ ነገር ይናገሩ</Text>
          <Text style={styles.hebrewQuestion} writingDirection="rtl">
            {currentPhrase.he}
          </Text>
          <Text style={styles.amharicQuestion}>{currentPhrase.am}</Text>
          <Text style={styles.phoneticQuestion}>{currentPhrase.phonetic}</Text>

          {/* Replay */}
          <TouchableOpacity
            style={[styles.replayBtn, { borderColor: category.color }]}
            onPress={handleReplay}
            disabled={qState === Q_STATE.PLAYING}
          >
            <Text style={[styles.replayText, { color: category.color }]}>
              🔊  שמע שוב  ·  እንደገና ስማ
            </Text>
          </TouchableOpacity>
        </View>

        {/* State hint */}
        <Text style={styles.hintText}>
          {qState === Q_STATE.PLAYING   && '🔊  מנגן…  ·  ሲጫወት ነው…'}
          {qState === Q_STATE.READY     && '⬇  לחץ ודבר  ·  ይጫኑ ይናገሩ'}
          {qState === Q_STATE.RECORDING && '🔴  מקשיב…  ·  ሲሰማ ነው…'}
          {qState === Q_STATE.PROCESSING&& '⏳  מעבד…  ·  በሂደት ላይ…'}
          {qState === Q_STATE.RESULT    && '✅  תוצאה  ·  ውጤት'}
        </Text>

        {/* Record button */}
        {!isResult && (
          <TouchableOpacity
            style={[
              styles.recordBtn,
              { backgroundColor: isRecording ? COLORS.recordBtn : category.color },
              (isProcessing || qState === Q_STATE.PLAYING) && styles.recordBtnDisabled,
            ]}
            onPress={handleRecordToggle}
            disabled={isProcessing || qState === Q_STATE.PLAYING}
            activeOpacity={0.8}
          >
            <Text style={styles.recordBtnIcon}>
              {isRecording   ? '⏹' :
               isProcessing  ? '⌛' :
               isReady       ? '🎙' : '⏸'}
            </Text>
            <Text style={styles.recordBtnLabel}>
              {isRecording   ? 'עצור · አቁም' :
               isProcessing  ? 'מעבד… · ሂደት…' :
               isReady       ? 'דבר · ተናገር' : '…'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Score result */}
        {isResult && curResult && <ScoreBadge result={curResult} />}

        {/* Next */}
        {isResult && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: COLORS.nextBtn }]}
            onPress={handleNext}
          >
            <Text style={styles.nextText}>
              {qIndex === phrases.length - 1 ? '🏁 סיום · ጨርስ' : 'הבא ← · ቀጣይ →'}
            </Text>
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
    backgroundColor: COLORS.stageSucceedBg,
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
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    alignItems: 'center',
  },

  // Progress dots
  dotsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dotActive: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },

  // Question card
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    width: '100%',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  questionLabel: {
    fontSize: FONTS.xs,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  hebrewQuestion: {
    fontSize: FONTS.xxl,
    fontWeight: '900',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: FONTS.xxl * 1.4,
  },
  amharicQuestion: {
    fontSize: FONTS.lg,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  phoneticQuestion: {
    fontSize: FONTS.md,
    fontStyle: 'italic',
    color: '#888',
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  replayBtn: {
    borderWidth: 2,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  replayText: {
    fontSize: FONTS.sm,
    fontWeight: '700',
  },

  // Hint
  hintText: {
    fontSize: FONTS.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginVertical: SPACING.sm,
    fontWeight: '600',
    minHeight: 28,
  },

  // Record button
  recordBtn: {
    width: 190,
    height: 190,
    borderRadius: 95,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.md,
    ...SHADOWS.button,
  },
  recordBtnDisabled: {
    opacity: 0.5,
  },
  recordBtnIcon: {
    fontSize: 56,
    marginBottom: 4,
  },
  recordBtnLabel: {
    fontSize: FONTS.md,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  // Score badge
  scoreBadge: {
    width: '100%',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginTop: SPACING.md,
    ...SHADOWS.card,
  },
  scorePct: {
    fontSize: FONTS.xxl,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreFeedbackHe: {
    fontSize: FONTS.lg,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: SPACING.xs,
    writingDirection: 'rtl',
  },
  scoreFeedbackAm: {
    fontSize: FONTS.md,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginTop: 2,
  },
  compareRow: {
    marginTop: SPACING.md,
    alignItems: 'center',
    width: '100%',
  },
  compareLabel: {
    fontSize: FONTS.xs,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
    marginTop: SPACING.xs,
  },
  compareUser: {
    fontSize: FONTS.md,
    color: '#FFEB3B',
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  compareCorrect: {
    fontSize: FONTS.md,
    color: '#FFFFFF',
    fontWeight: '800',
    writingDirection: 'rtl',
  },

  // Next
  nextBtn: {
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

  // Finish screen
  finishContent: {
    alignItems: 'center',
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  trophyEmoji: {
    fontSize: 96,
    marginVertical: SPACING.lg,
  },
  finalPct: {
    fontSize: FONTS.xxl,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  finalFeedbackHe: {
    fontSize: FONTS.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    writingDirection: 'rtl',
  },
  finalFeedbackAm: {
    fontSize: FONTS.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    borderLeftWidth: 4,
    paddingLeft: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    ...SHADOWS.card,
  },
  summaryHe: {
    fontSize: FONTS.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    flex: 1,
    writingDirection: 'rtl',
  },
  summaryPct: {
    fontSize: FONTS.md,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  doneButton: {
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    marginTop: SPACING.xl,
    ...SHADOWS.button,
  },
  doneText: {
    fontSize: FONTS.lg,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
