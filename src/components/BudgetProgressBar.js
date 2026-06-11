import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius, useAppTheme } from '../theme';

export default function BudgetProgressBar({ current, max, label, dangerAt = 0.8 }) {
  const { colors } = useAppTheme();
  const ratio = max > 0 ? Math.min(current / max, 1) : 0;
  const isDanger = ratio >= dangerAt;

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: isDanger ? colors.tertiary : colors.secondary,
            },
          ]}
        />
      </View>
      <Text style={[styles.text, isDanger && { color: colors.tertiary }]}>
        {Math.round(ratio * 100)}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
    marginRight: Spacing.xs,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerHighest,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondary,
    minWidth: 32,
    textAlign: 'right',
  },
});
