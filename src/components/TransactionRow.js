import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, useAppTheme } from '../theme';
import { formatCurrency } from '../theme';

export default function TransactionRow({ item, onPress }) {
  const { colors } = useAppTheme();
  const isExpense = item.type === 'expense';
  const category = getCategoryInfo(item.category);
  const amountColor = isExpense ? colors.error : colors.secondary;
  const prefix = isExpense ? '-' : '+';

  return (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: category.color + '15' }]}>
        <Ionicons name={category.icon} size={22} color={category.color} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {item.note || category.name}
        </Text>
        <Text style={styles.category}>{category.name}</Text>
      </View>
      <View style={styles.amountWrap}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {prefix}{formatCurrency(item.amount)}
        </Text>
      </View>
    </View>
  );
}

function getCategoryInfo(catId) {
  const CATS = {
    'an-uong': { name: 'Ăn uống', icon: 'restaurant', color: '#F97316' },
    'di-lai': { name: 'Di lại', icon: 'car', color: '#3B82F6' },
    'mua-sam': { name: 'Mua sắm', icon: 'bag', color: '#A855F7' },
    'giai-tri': { name: 'Giải trí', icon: 'tv', color: '#EC4899' },
    'hoa-don': { name: 'Hóa đơn', icon: 'document-text', color: '#EF4444' },
    'suc-khoe': { name: 'Sức khỏe', icon: 'heart', color: '#22C55E' },
    'giao-duc': { name: 'Giáo dục', icon: 'book', color: '#6366F1' },
    'luong': { name: 'Lương', icon: 'cash', color: '#22C55E' },
  };
  return CATS[catId] || { name: 'Khác', icon: 'ellipsis-horizontal-circle', color: '#6B7280' };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  info: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.onSurface,
    marginBottom: 2,
  },
  category: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
  },
  amountWrap: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
});
