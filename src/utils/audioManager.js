/**
 * audioManager.js
 *
 * Manages TTS (Text-to-Speech) and audio playback for "עברית בצעדים".
 *
 * ─── INTEGRATION POINTS ───────────────────────────────────────────────────────
 *
 *  TTS Provider (choose one):
 *    Option A: Google Cloud Text-to-Speech
 *      Endpoint: POST https://texttospeech.googleapis.com/v1/text:synthesize
 *      Requires: GOOGLE_CLOUD_API_KEY in environment
 *
 *    Option B: ElevenLabs (better Hebrew voice quality)
 *      Endpoint: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
 *      Requires: ELEVENLABS_API_KEY in environment
 *      Recommended Hebrew voice: "Rachel" or custom Hebrew voice
 *
 *  STT Provider:
 *    OpenAI Whisper
 *      Endpoint: POST https://api.openai.com/v1/audio/transcriptions
 *      Requires: OPENAI_API_KEY in environment
 *      Use model: "whisper-1", language: "he" (Hebrew)
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';

// ─── Audio Session Setup ─────────────────────────────────────────────────────

let _sessionConfigured = false;

async function ensureAudioSession() {
  if (_sessionConfigured) return;
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
    _sessionConfigured = true;
  } catch (err) {
    console.warn('[AudioManager] Failed to configure audio session:', err);
  }
}

// ─── TTS: Text-to-Speech ─────────────────────────────────────────────────────

/**
 * Speaks a Hebrew phrase aloud.
 *
 * CURRENT: Uses expo-speech (device TTS – quality varies).
 * PRODUCTION: Replace with Google Cloud TTS or ElevenLabs for natural Hebrew.
 *
 * @param {string} hebrewText   – The Hebrew phrase to speak
 * @param {object} [options]    – Optional overrides
 * @returns {Promise<void>}
 */
export async function speakHebrew(hebrewText, options = {}) {
  // ── PLACEHOLDER: Real TTS integration ────────────────────────────────────
  // To connect Google Cloud TTS:
  //
  //   const response = await fetch(
  //     `https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_API_KEY}`,
  //     {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({
  //         input: { text: hebrewText },
  //         voice: { languageCode: 'he-IL', name: 'he-IL-Wavenet-A', ssmlGender: 'FEMALE' },
  //         audioConfig: { audioEncoding: 'MP3', speakingRate: 0.85, pitch: 0.0 },
  //       }),
  //     }
  //   );
  //   const { audioContent } = await response.json(); // base64 MP3
  //   const sound = new Audio.Sound();
  //   await sound.loadAsync({ uri: `data:audio/mp3;base64,${audioContent}` });
  //   await sound.playAsync();
  // ─────────────────────────────────────────────────────────────────────────

  await ensureAudioSession();

  // Fallback: device TTS
  return new Promise((resolve, reject) => {
    Speech.speak(hebrewText, {
      language: 'he-IL',
      rate: options.rate ?? 0.8,      // Slow for elderly learners
      pitch: options.pitch ?? 1.0,
      onDone: resolve,
      onError: (err) => {
        console.warn('[TTS] Speech error:', err);
        resolve(); // Don't crash on TTS failure
      },
    });
  });
}

/**
 * Speaks an Amharic instruction phrase (lesson intro).
 *
 * @param {string} amharicText  – e.g. "ከታች ያለውን የድምጽ ቁልፍ ይጫኑ"
 * @returns {Promise<void>}
 */
export async function speakAmharicInstruction(amharicText) {
  // ── PLACEHOLDER: Amharic TTS via ElevenLabs ────────────────────────────
  // ElevenLabs does not natively support Amharic yet.
  // For now, this reads a pre-recorded MP3 file from assets.
  //
  //   const sound = new Audio.Sound();
  //   await sound.loadAsync(require(`../../assets/audio/am_instructions/${audioKey}.mp3`));
  //   await sound.playAsync();
  // ─────────────────────────────────────────────────────────────────────────

  console.log('[TTS-AM] Would speak Amharic instruction:', amharicText);
  // Attempt with device TTS (Amharic support varies by device)
  return new Promise((resolve) => {
    Speech.speak(amharicText, {
      language: 'am',
      rate: 0.9,
      onDone: resolve,
      onError: () => {
        console.warn('[TTS-AM] Amharic TTS not supported on this device.');
        resolve();
      },
    });
  });
}

/**
 * Stops any currently playing TTS.
 */
export function stopSpeaking() {
  Speech.stop();
}

// ─── Recording: Speech-to-Text ───────────────────────────────────────────────

let _activeRecording = null;

/**
 * Requests microphone permissions.
 * @returns {Promise<boolean>} true if granted
 */
export async function requestMicrophonePermission() {
  const { status } = await Audio.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Starts recording audio from the microphone.
 * @returns {Promise<Audio.Recording>}
 */
export async function startRecording() {
  const hasPermission = await requestMicrophonePermission();
  if (!hasPermission) {
    throw new Error('Microphone permission denied.');
  }

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  _activeRecording = recording;
  console.log('[REC] Recording started');
  return recording;
}

/**
 * Stops the active recording and returns the local file URI.
 * @returns {Promise<string|null>} file URI
 */
export async function stopRecording() {
  if (!_activeRecording) return null;

  await _activeRecording.stopAndUnloadAsync();
  await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

  const uri = _activeRecording.getURI();
  console.log('[REC] Recorded file URI:', uri);
  _activeRecording = null;
  return uri;
}

/**
 * Sends an audio file to OpenAI Whisper for transcription.
 *
 * CURRENT: Returns a simulated response after 1.5s for UI development.
 * PRODUCTION: Uncomment the real API call below.
 *
 * @param {string} fileUri         – Local URI from stopRecording()
 * @param {string} [expectedHebrew] – Used by placeholder to simulate a result
 * @returns {Promise<string>}       – Transcribed Hebrew text
 */
export async function transcribeAudio(fileUri, expectedHebrew = '') {
  // ── PLACEHOLDER: Simulated STT (remove for production) ───────────────────
  console.log('[STT] Simulating Whisper transcription for URI:', fileUri);
  await new Promise((r) => setTimeout(r, 1500)); // Simulate network latency

  // Randomly succeed 80% of the time during development
  const simulateSuccess = Math.random() < 0.8;
  const simulatedResult = simulateSuccess
    ? expectedHebrew                                   // correct answer
    : _mutateString(expectedHebrew);                  // slightly wrong answer
  console.log('[STT-SIM] Result:', simulatedResult);
  return simulatedResult;
  // ─────────────────────────────────────────────────────────────────────────

  // ── PRODUCTION: Real OpenAI Whisper call ──────────────────────────────────
  // const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  //
  // const formData = new FormData();
  // formData.append('file', {
  //   uri: fileUri,
  //   name: 'recording.m4a',
  //   type: 'audio/m4a',
  // });
  // formData.append('model', 'whisper-1');
  // formData.append('language', 'he');          // Force Hebrew recognition
  // formData.append('response_format', 'text');
  //
  // const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
  //   method: 'POST',
  //   headers: {
  //     Authorization: `Bearer ${OPENAI_API_KEY}`,
  //     // 'Content-Type' is set automatically for FormData
  //   },
  //   body: formData,
  // });
  //
  // if (!response.ok) {
  //   const error = await response.text();
  //   throw new Error(`Whisper API error: ${error}`);
  // }
  //
  // return (await response.text()).trim();
  // ─────────────────────────────────────────────────────────────────────────
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Mutates a Hebrew string slightly to simulate a wrong transcription.
 * Used only in placeholder mode.
 */
function _mutateString(str) {
  if (!str || str.length < 2) return str + 'ה';
  const idx = Math.floor(Math.random() * str.length);
  const chars = str.split('');
  chars.splice(idx, 1); // Remove one character
  return chars.join('');
}
