import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Typography, useAppTheme } from '../theme';
import { formatCurrency } from '../theme';

export default function SummaryPair({ income, expense }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.box, { borderRightWidth: 1, borderRightColor: colors.outlineVariant }]}>
        <View style={styles.iconRow}>
          <Ionicons name="trending-up" size={20} color={colors.secondary} />
          <Text style={styles.label}>Thu nhập</Text>
        </View>
        <Text style={[styles.amount, { color: colors.secondary }]}>
          {formatCurrency(income)}
        </Text>
      </View>
      <View style={styles.box}>
        <View style={styles.iconRow}>
          <Ionicons name="trending-down" size={20} color={colors.error} />
          <Text style={styles.label}>Chi tiêu</Text>
        </View>
        <Text style={[styles.amount, { color: colors.error }]}>
          {formatCurrency(expense)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  box: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
  },
  amount: {
    fontSize: 18,
    fontWeight: '700',
  },
});
