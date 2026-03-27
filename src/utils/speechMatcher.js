/**
 * speechMatcher.js
 *
 * Compares a user's spoken Hebrew phrase (via STT) with the expected answer.
 * Used in the "Succeed" (מבחן) stage to score the quiz.
 *
 * Matching strategy:
 *  1. Exact match after normalisation → 100% score
 *  2. Levenshtein similarity above threshold → partial credit
 *  3. Below threshold → incorrect
 *
 * Hebrew-specific normalisation:
 *  - Strip final-form letters (ך ם ן ף ץ → כ מ נ פ צ)
 *  - Remove niqqud (vowel diacritics U+05B0–U+05C7)
 *  - Collapse whitespace
 *  - Lowercase (Hebrew has no case, but handles mixed input)
 */

// ─── Constants ────────────────────────────────────────────────────────────────

const PASS_THRESHOLD   = 0.70; // ≥ 70% similarity → pass
const GREAT_THRESHOLD  = 0.90; // ≥ 90% similarity → "Great!"

// Map Hebrew final forms to their base equivalents
const FINAL_FORM_MAP = {
  'ך': 'כ',
  'ם': 'מ',
  'ן': 'נ',
  'ף': 'פ',
  'ץ': 'צ',
};

// Niqqud (diacritics) Unicode range
const NIQQUD_REGEX = /[\u05B0-\u05C7]/g;

// ─── Normalisation ────────────────────────────────────────────────────────────

/**
 * Normalises a Hebrew string for comparison.
 * @param {string} text
 * @returns {string}
 */
function normaliseHebrew(text) {
  if (!text) return '';

  let result = text
    .trim()
    .replace(NIQQUD_REGEX, '')              // Remove vowel marks
    .replace(/\s+/g, ' ');                  // Collapse spaces

  // Replace final-form letters
  result = result
    .split('')
    .map((ch) => FINAL_FORM_MAP[ch] ?? ch)
    .join('');

  // Remove punctuation (?,!,.,-)
  result = result.replace(/[?!.,\-–״׳]/g, '').trim();

  return result;
}

// ─── Levenshtein Distance ─────────────────────────────────────────────────────

/**
 * Computes edit distance between two strings.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/**
 * Returns a similarity ratio in [0, 1] between two strings.
 * 1.0 = identical, 0.0 = completely different.
 */
function similarity(a, b) {
  if (a === b) return 1.0;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1.0;
  return 1 - levenshtein(a, b) / maxLen;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * @typedef {Object} SpeechMatchResult
 * @property {boolean} passed       – Whether the user passed (≥ PASS_THRESHOLD)
 * @property {boolean} isGreat      – Whether the score was "great" (≥ GREAT_THRESHOLD)
 * @property {number}  score        – Similarity ratio [0, 1]
 * @property {number}  scorePercent – score × 100, rounded to integer
 * @property {string}  feedback_he  – Feedback message in Hebrew
 * @property {string}  feedback_am  – Feedback message in Amharic
 * @property {string}  userSaid     – Normalised user input
 * @property {string}  expected     – Normalised expected phrase
 */

/**
 * Calculates how well the user's spoken phrase matches the expected Hebrew phrase.
 *
 * @param {string} spokenText    – Transcription from STT (Whisper output)
 * @param {string} correctPhrase – The correct Hebrew phrase from lesson data
 * @returns {SpeechMatchResult}
 *
 * @example
 *   const result = calculateSpeechMatch('אני אוהב אותך', 'אני אוהב אותך');
 *   // { passed: true, isGreat: true, score: 1.0, scorePercent: 100, ... }
 */
export function calculateSpeechMatch(spokenText, correctPhrase) {
  const userNorm     = normaliseHebrew(spokenText);
  const correctNorm  = normaliseHebrew(correctPhrase);
  const score        = similarity(userNorm, correctNorm);
  const scorePercent = Math.round(score * 100);
  const passed       = score >= PASS_THRESHOLD;
  const isGreat      = score >= GREAT_THRESHOLD;

  console.log(
    `[SpeechMatcher] "${userNorm}" vs "${correctNorm}" → ${scorePercent}% (${passed ? 'PASS' : 'FAIL'})`
  );

  return {
    passed,
    isGreat,
    score,
    scorePercent,
    userSaid: userNorm,
    expected: correctNorm,
    feedback_he: _getFeedbackHebrew(passed, isGreat, scorePercent),
    feedback_am: _getFeedbackAmharic(passed, isGreat, scorePercent),
  };
}

/**
 * Evaluates the full quiz for a lesson (multiple phrases).
 * Returns an aggregate result.
 *
 * @param {Array<{spokenText: string, correctPhrase: string}>} pairs
 * @returns {{ passed: boolean, averageScore: number, details: SpeechMatchResult[] }}
 */
export function evaluateLessonQuiz(pairs) {
  const details = pairs.map(({ spokenText, correctPhrase }) =>
    calculateSpeechMatch(spokenText, correctPhrase)
  );
  const averageScore =
    details.reduce((sum, r) => sum + r.score, 0) / (details.length || 1);
  const passed = averageScore >= PASS_THRESHOLD;

  return { passed, averageScore, details };
}

// ─── Feedback strings ─────────────────────────────────────────────────────────

function _getFeedbackHebrew(passed, isGreat, pct) {
  if (isGreat) return '🎉 מעולה! הגייה מושלמת!';
  if (passed)  return `👍 כל הכבוד! ${pct}% נכון`;
  return `💪 נסה שוב! קיבלת ${pct}%`;
}

function _getFeedbackAmharic(passed, isGreat, pct) {
  if (isGreat) return '🎉 እጅግ ጥሩ! ድምጽዎ ፍጹም ነው!';
  if (passed)  return `👍 እናንተ ጥሩ ናችሁ! ${pct}% ትክክል`;
  return `💪 እንደገና ይሞክሩ! ${pct}% አግኝቷል`;
}
