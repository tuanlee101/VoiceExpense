import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, useAppTheme } from '../theme';

export default function EmptyState({ icon = 'receipt-outline', message = 'Chưa có giao dịch nào' }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={colors.outlineVariant} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl * 2,
    gap: Spacing.md,
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
});
