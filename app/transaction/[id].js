import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, CATEGORIES, formatCurrency, formatDate, useAppTheme } from '../../src/theme';
import { getTransactionById, deleteTransaction } from '../../src/data/storage';
import { getAccounts } from '../../src/data/accountStorage';

export default function TransactionDetail() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [item, setItem] = useState(null);
  const [accountName, setAccountName] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadItem();
    }, [id])
  );

  async function loadItem() {
    if (!id) return;
    const data = await getTransactionById(id);
    setItem(data);
    // Look up account name
    const accs = await getAccounts();
    const acc = accs.find((a) => a.id === (data?.accountId || 'main'));
    setAccountName(acc?.name || 'Tiền mặt');
  }

  function confirmDelete() {
    Alert.alert('Xóa giao dịch', 'Bạn có chắc muốn xóa giao dịch này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive',
        onPress: async () => {
          await deleteTransaction(id);
          router.replace('/');
        },
      },
    ]);
  }

  function goEdit() {
    router.push(`/edit-transaction?id=${id}`);
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isExpense = item.type === 'expense';
  const category = CATEGORIES.find((c) => c.id === item.category) || CATEGORIES[CATEGORIES.length - 1];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Amount Hero */}
        <View style={styles.heroSection}>
          <View style={[styles.heroIcon, { backgroundColor: category.color + '15' }]}>
            <Ionicons name={category.icon} size={40} color={category.color} />
          </View>
          <Text style={styles.heroAmount}>
            {isExpense ? '- ' : '+ '}
            {formatCurrency(item.amount)}
          </Text>
          <Text style={styles.heroLabel}>
            {isExpense ? 'Chi tiêu' : 'Thu nhập'} · {category.name}
          </Text>
        </View>

        {/* Detail Card */}
        <View style={styles.detailCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Danh mục</Text>
            <View style={styles.categoryBadge}>
              <Ionicons name={category.icon} size={18} color={category.color} />
              <Text style={[styles.categoryText, { color: category.color }]}>{category.name}</Text>
            </View>
          </View>
          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Loại</Text>
            <View style={styles.typeBadge}>
              <Ionicons name={isExpense ? 'arrow-down' : 'arrow-up'} size={14}
                color={isExpense ? colors.error : colors.secondary} />
              <Text style={[styles.typeText, { color: isExpense ? colors.error : colors.secondary }]}>
                {isExpense ? 'Chi tiêu' : 'Thu nhập'}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Thời gian</Text>
            <Text style={styles.detailValue}>{formatDate(item.timestamp)}</Text>
          </View>

          {item.note && (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ghi chú</Text>
                <Text style={[styles.detailValue, { flex: 1, textAlign: 'right' }]} numberOfLines={3}>
                  {item.note}
                </Text>
              </View>
            </>
          )}

          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Mã giao dịch</Text>
            <Text style={[styles.detailValue, { fontSize: 11, color: colors.outline }]}>{item.id}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.editBtn} onPress={goEdit}>
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Text style={styles.editBtnText}>Chỉnh sửa</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
            <Ionicons name="trash-outline" size={18} color={colors.error} />
            <Text style={styles.deleteText}>Xóa</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.marginMobile },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 14, color: Colors.onSurfaceVariant },

  heroSection: { alignItems: 'center', marginBottom: Spacing.lg, paddingVertical: Spacing.xl },
  heroIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  heroAmount: { fontSize: 32, fontWeight: '700', color: Colors.onSurface, marginBottom: Spacing.xs },
  heroLabel: { fontSize: 14, fontWeight: '500', color: Colors.onSurfaceVariant },

  detailCard: {
    backgroundColor: Colors.cardBackground, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cardBorder, padding: Spacing.lg,
    marginBottom: Spacing.lg,
    shadowColor: Colors.shadowBlue, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 4, elevation: 3,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md },
  detailLabel: { fontSize: 14, fontWeight: '500', color: Colors.onSurfaceVariant },
  detailValue: { fontSize: 14, fontWeight: '600', color: Colors.onSurface },
  divider: { height: 1, backgroundColor: Colors.outlineVariant },
  categoryBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: Spacing.sm + 4, paddingVertical: Spacing.xs, borderRadius: Radius.full,
  },
  categoryText: { fontSize: 13, fontWeight: '600' },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  typeText: { fontSize: 14, fontWeight: '600' },

  actionRow: { flexDirection: 'row', gap: Spacing.md },
  editBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: Spacing.md, borderRadius: Radius.md,
    backgroundColor: Colors.primary + '12', borderWidth: 1, borderColor: Colors.primary + '30',
  },
  editBtnText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  deleteBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: Spacing.md, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.error + '30', backgroundColor: Colors.errorContainer + '50',
  },
  deleteText: { fontSize: 14, fontWeight: '600', color: Colors.error },
});
