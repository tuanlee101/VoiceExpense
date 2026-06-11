import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, useAppTheme } from '../theme';

export default function CategoryChip({ category, isSelected, onPress }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.chip, isSelected && { backgroundColor: category.color + '20', borderColor: category.color }]}>
      <Ionicons name={category.icon} size={16} color={isSelected ? category.color : colors.onSurfaceVariant} />
      <Text style={[styles.label, isSelected && { color: category.color }]}>{category.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 6,
    marginRight: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
  },
});
