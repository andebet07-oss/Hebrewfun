/**
 * Theme: "עברית בצעדים" - Hebrew Step-by-Step
 * Designed for elderly users: large text, strong contrast, bold colors.
 */

export const COLORS = {
  // Category colors
  health:     '#D32F2F', // Red    – בריאות
  supermarket:'#E65100', // Orange – סופר
  bus:        '#1565C0', // Blue   – אוטובוס
  grandkids:  '#AD1457', // Pink   – נכדים
  emergency:  '#F9A825', // Yellow – חירום
  family:     '#2E7D32', // Green  – משפחה

  // UI palette
  background:  '#FAFAFA',
  surface:     '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary:'#555555',
  textLight:   '#FFFFFF',
  border:      '#E0E0E0',

  // Stage colors
  stageListenBg: '#E3F2FD',
  stageSayBg:    '#FCE4EC',
  stageSucceedBg:'#E8F5E9',

  // Status
  success:  '#388E3C',
  error:    '#D32F2F',
  warning:  '#F57C00',
  disabled: '#9E9E9E',

  // Button
  recordBtn:  '#D32F2F',
  playBtn:    '#1565C0',
  nextBtn:    '#2E7D32',
};

export const FONTS = {
  // Sizes optimized for elderly users
  xs:    16,
  sm:    20,
  md:    26,
  lg:    32,
  xl:    40,
  xxl:   52,
  emoji: 56,
};

export const SPACING = {
  xs:  6,
  sm:  12,
  md:  18,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const RADIUS = {
  sm:  8,
  md:  16,
  lg:  24,
  xl:  40,
  full: 999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  button: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
};
