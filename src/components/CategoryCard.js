/**
 * CategoryCard – Large, colorful card for the Home dashboard.
 * Designed for elderly users: big emoji, bold Hebrew, smaller Amharic.
 */

import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { FONTS, SPACING, RADIUS, SHADOWS } from '../theme';

export default function CategoryCard({ category, onPress, completed = 0, total = 0 }) {
  const { he, am, phonetic, icon, color } = category;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: color }, SHADOWS.card]}
      onPress={onPress}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`${he}, ${am}`}
    >
      {/* Emoji icon */}
      <Text style={styles.icon}>{icon}</Text>

      {/* Hebrew title – primary */}
      <Text style={styles.heText} numberOfLines={1}>{he}</Text>

      {/* Amharic title */}
      <Text style={styles.amText} numberOfLines={1}>{am}</Text>

      {/* Phonetic */}
      <Text style={styles.phoneticText} numberOfLines={1}>{phonetic}</Text>

      {/* Progress bar */}
      {total > 0 && (
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
          <Text style={styles.progressLabel}>{progressPercent}%</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: SPACING.sm,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.sm,
    minHeight: 160,
  },
  icon: {
    fontSize: FONTS.emoji,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  heText: {
    fontSize: FONTS.lg,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 2,
  },
  amText: {
    fontSize: FONTS.sm,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
    marginBottom: 2,
  },
  phoneticText: {
    fontSize: FONTS.xs,
    color: 'rgba(255,255,255,0.75)',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  progressContainer: {
    marginTop: SPACING.sm,
    width: '80%',
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: RADIUS.full,
  },
  progressLabel: {
    position: 'absolute',
    right: 0,
    top: -18,
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '700',
  },
});
