/**
 * AppContext – global state for "עברית בצעדים"
 *
 * Tracks:
 *  - progress per category/lesson/stage
 *  - current audio playback state
 *  - STT recording state
 *  - user settings (font size, Amharic instructions on/off)
 */

import React, { createContext, useContext, useReducer, useCallback } from 'react';
import lessonsData from '../data/lessons.json';

// ─── Initial State ────────────────────────────────────────────────────────────

const initialProgress = lessonsData.categories.reduce((acc, cat) => {
  acc[cat.id] = {
    completedLessons: [],
    // stages: 'listen' | 'say' | 'succeed' | 'done'
    lessonStages: cat.lessons.reduce((la, l) => {
      la[l.id] = 'listen';
      return la;
    }, {}),
    score: 0,
  };
  return acc;
}, {});

const INITIAL_STATE = {
  categories: lessonsData.categories,

  // User progress object keyed by categoryId
  progress: initialProgress,

  // Currently active category/lesson
  activeCategory: null,
  activeLesson: null,

  // Audio playback
  audioState: {
    isPlaying: false,
    currentKey: null,
  },

  // Recording / STT
  recordingState: {
    isRecording: false,
    lastTranscription: null,
    isProcessing: false,
  },

  // Quiz result for the Succeed stage
  quizResult: null,

  // Settings
  settings: {
    amharicInstructionsEnabled: true,
    textScale: 1.0, // 1.0 = normal, 1.2 = larger
  },
};

// ─── Reducer ─────────────────────────────────────────────────────────────────

function appReducer(state, action) {
  switch (action.type) {

    case 'SET_ACTIVE_LESSON':
      return {
        ...state,
        activeCategory: action.categoryId,
        activeLesson: action.lessonId,
        quizResult: null,
        recordingState: { isRecording: false, lastTranscription: null, isProcessing: false },
      };

    case 'CLEAR_ACTIVE_LESSON':
      return { ...state, activeCategory: null, activeLesson: null, quizResult: null };

    case 'ADVANCE_STAGE': {
      const { categoryId, lessonId, newStage } = action;
      return {
        ...state,
        progress: {
          ...state.progress,
          [categoryId]: {
            ...state.progress[categoryId],
            lessonStages: {
              ...state.progress[categoryId].lessonStages,
              [lessonId]: newStage,
            },
          },
        },
      };
    }

    case 'COMPLETE_LESSON': {
      const { categoryId, lessonId } = action;
      const existing = state.progress[categoryId].completedLessons;
      if (existing.includes(lessonId)) return state;
      return {
        ...state,
        progress: {
          ...state.progress,
          [categoryId]: {
            ...state.progress[categoryId],
            completedLessons: [...existing, lessonId],
            score: state.progress[categoryId].score + 10,
          },
        },
      };
    }

    case 'RESET_LESSON': {
      const { categoryId, lessonId } = action;
      return {
        ...state,
        quizResult: null,
        progress: {
          ...state.progress,
          [categoryId]: {
            ...state.progress[categoryId],
            lessonStages: {
              ...state.progress[categoryId].lessonStages,
              [lessonId]: 'listen',
            },
          },
        },
      };
    }

    case 'SET_AUDIO_PLAYING':
      return { ...state, audioState: { isPlaying: action.isPlaying, currentKey: action.key } };

    case 'SET_RECORDING':
      return {
        ...state,
        recordingState: {
          ...state.recordingState,
          isRecording: action.isRecording,
          isProcessing: false,
          lastTranscription: action.isRecording ? null : state.recordingState.lastTranscription,
        },
      };

    case 'SET_PROCESSING_STT':
      return {
        ...state,
        recordingState: { ...state.recordingState, isProcessing: action.isProcessing, isRecording: false },
      };

    case 'SET_TRANSCRIPTION':
      return {
        ...state,
        recordingState: { ...state.recordingState, lastTranscription: action.text, isProcessing: false },
      };

    case 'SET_QUIZ_RESULT':
      return { ...state, quizResult: action.result };

    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.updates } };

    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, INITIAL_STATE);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const getCategoryById = useCallback(
    (id) => state.categories.find((c) => c.id === id),
    [state.categories]
  );

  const getLessonById = useCallback(
    (categoryId, lessonId) => {
      const cat = getCategoryById(categoryId);
      return cat?.lessons.find((l) => l.id === lessonId) ?? null;
    },
    [getCategoryById]
  );

  const getCurrentStage = useCallback(
    (categoryId, lessonId) =>
      state.progress[categoryId]?.lessonStages[lessonId] ?? 'listen',
    [state.progress]
  );

  const isLessonCompleted = useCallback(
    (categoryId, lessonId) =>
      state.progress[categoryId]?.completedLessons.includes(lessonId) ?? false,
    [state.progress]
  );

  const getCategoryScore = useCallback(
    (categoryId) => state.progress[categoryId]?.score ?? 0,
    [state.progress]
  );

  // ── Action creators ──────────────────────────────────────────────────────

  const startLesson = useCallback(
    (categoryId, lessonId) =>
      dispatch({ type: 'SET_ACTIVE_LESSON', categoryId, lessonId }),
    []
  );

  const closeLesson = useCallback(() => dispatch({ type: 'CLEAR_ACTIVE_LESSON' }), []);

  const advanceToStage = useCallback(
    (categoryId, lessonId, newStage) =>
      dispatch({ type: 'ADVANCE_STAGE', categoryId, lessonId, newStage }),
    []
  );

  const completeLesson = useCallback(
    (categoryId, lessonId) =>
      dispatch({ type: 'COMPLETE_LESSON', categoryId, lessonId }),
    []
  );

  const resetLesson = useCallback(
    (categoryId, lessonId) =>
      dispatch({ type: 'RESET_LESSON', categoryId, lessonId }),
    []
  );

  const setAudioPlaying = useCallback(
    (isPlaying, key = null) => dispatch({ type: 'SET_AUDIO_PLAYING', isPlaying, key }),
    []
  );

  const setRecording = useCallback(
    (isRecording) => dispatch({ type: 'SET_RECORDING', isRecording }),
    []
  );

  const setProcessingSTT = useCallback(
    (isProcessing) => dispatch({ type: 'SET_PROCESSING_STT', isProcessing }),
    []
  );

  const setTranscription = useCallback(
    (text) => dispatch({ type: 'SET_TRANSCRIPTION', text }),
    []
  );

  const setQuizResult = useCallback(
    (result) => dispatch({ type: 'SET_QUIZ_RESULT', result }),
    []
  );

  const updateSettings = useCallback(
    (updates) => dispatch({ type: 'UPDATE_SETTINGS', updates }),
    []
  );

  const value = {
    // State
    ...state,

    // Selectors
    getCategoryById,
    getLessonById,
    getCurrentStage,
    isLessonCompleted,
    getCategoryScore,

    // Actions
    startLesson,
    closeLesson,
    advanceToStage,
    completeLesson,
    resetLesson,
    setAudioPlaying,
    setRecording,
    setProcessingSTT,
    setTranscription,
    setQuizResult,
    updateSettings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside <AppProvider>');
  return ctx;
}
