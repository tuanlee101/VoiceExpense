import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  Colors,
  Spacing,
  Radius,
  CATEGORIES,
  getCategory,
  formatCurrency,
  useAppTheme,
} from '../src/theme';
import { getBudgets, getBudgetSummary, setBudget } from '../src/data/budgetStorage';

const MONTHS = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

export default function Budgets() {
  const { colors } = useAppTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [editAmount, setEditAmount] = useState('');

  useEffect(() => {
    loadData();
  }, [year, month]);

  async function loadData() {
    setLoading(true);
    const b = await getBudgets(year, month);
    setBudgets(b);
    const s = await getBudgetSummary(year, month);
    setSummary(s);
    setLoading(false);
  }

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  function openEditBudget(categoryId) {
    const existing = budgets.find((b) => b.category === categoryId);
    setEditCategory(categoryId);
    setEditAmount(existing ? String(existing.amount) : '');
    setModalVisible(true);
  }

  async function handleSaveBudget() {
    if (!editCategory) return;
    const amount = parseInt(editAmount.replace(/[^0-9]/g, ''), 10) || 0;
    await setBudget(editCategory, amount, year, month);
    setModalVisible(false);
    setEditCategory(null);
    setEditAmount('');
    loadData();
  }

  function getBudgetForCategory(catId) {
    return summary.find((s) => s.category === catId);
  }

  function getBudgetAmount(catId) {
    const b = budgets.find((b) => b.category === catId);
    return b ? b.amount : 0;
  }

  const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = summary.reduce((sum, s) => sum + s.spent, 0);

  const hasBudgets = budgets.length > 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Month Navigator */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={prevMonth} style={[styles.navBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.monthTitle, { color: colors.onSurface }]}>
            {MONTHS[month - 1]} {year}
          </Text>
          <TouchableOpacity onPress={nextMonth} style={[styles.navBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Ionicons name="chevron-forward" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
          <Text style={[styles.summaryTitle, { color: colors.onSurface }]}>Tổng quan ngân sách</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}>Ngân sách</Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>
                {hasBudgets ? formatCurrency(totalBudget) : '---'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}>Đã chi</Text>
              <Text style={[styles.summaryValue, { color: colors.error }]}>
                {hasBudgets ? formatCurrency(totalSpent) : '---'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}>Còn lại</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: totalBudget - totalSpent >= 0 ? colors.secondary : colors.error },
                ]}
              >
                {hasBudgets ? formatCurrency(totalBudget - totalSpent) : '---'}
              </Text>
            </View>
          </View>
          {hasBudgets && (
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceContainerHighest }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0}%`,
                    backgroundColor:
                      totalBudget > 0 && totalSpent / totalBudget >= 0.8
                        ? colors.tertiary
                        : colors.secondary,
                  },
                ]}
              />
            </View>
          )}
        </View>

        {loading ? (
          <Text style={[styles.loadingText, { color: colors.onSurfaceVariant }]}>Đang tải...</Text>
        ) : (
          <>
            {/* Category Budgets */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
                Ngân sách theo danh mục
              </Text>
            </View>

            {CATEGORIES.filter((c) => c.type === 'expense' || c.type === 'both').map((cat) => {
              const b = getBudgetForCategory(cat.id);
              const hasLimit = getBudgetAmount(cat.id) > 0;
              const isOverBudget = b && b.percent >= 1;
              const isWarning = b && b.percent >= 0.8 && b.percent < 1;

              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
                  onPress={() => openEditBudget(cat.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.catHeader}>
                    <View style={[styles.catIcon, { backgroundColor: cat.color + '20' }]}>
                      <Ionicons name={cat.icon} size={18} color={cat.color} />
                    </View>
                    <Text style={[styles.catName, { color: colors.onSurface }]}>{cat.name}</Text>
                    {isOverBudget && (
                      <View style={[styles.badge, { backgroundColor: colors.error + '20' }]}>
                        <Text style={[styles.badgeText, { color: colors.error }]}>Quá hạn</Text>
                      </View>
                    )}
                    {isWarning && (
                      <View style={[styles.badge, { backgroundColor: colors.tertiary + '20' }]}>
                        <Text style={[styles.badgeText, { color: colors.tertiary }]}>Sắp hết</Text>
                      </View>
                    )}
                  </View>

                  {hasLimit ? (
                    <>
                      <View style={styles.catAmountRow}>
                        <Text style={[styles.catLimit, { color: colors.onSurfaceVariant }]}>
                          Giới hạn: {formatCurrency(b.limit)}
                        </Text>
                        <Text
                          style={[
                            styles.catSpent,
                            { color: isOverBudget ? colors.error : isWarning ? colors.tertiary : colors.onSurfaceVariant },
                          ]}
                        >
                          Đã chi: {formatCurrency(b.spent)}
                        </Text>
                      </View>
                      <View style={[styles.progressTrack, { backgroundColor: colors.surfaceContainerHighest }]}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${b.percent * 100}%`,
                              backgroundColor: isOverBudget
                                ? colors.error
                                : isWarning
                                ? colors.tertiary
                                : colors.secondary,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.catDetailRow}>
                        <Text
                          style={[
                            styles.catRemaining,
                            { color: b.remaining >= 0 ? colors.secondary : colors.error },
                          ]}
                        >
                          {b.remaining >= 0 ? `Còn ${formatCurrency(b.remaining)}` : `Quá ${formatCurrency(Math.abs(b.remaining))}`}
                        </Text>
                        <Text style={[styles.catPercent, { color: colors.onSurfaceVariant }]}>
                          {Math.round(b.percent * 100)}%
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.noBudgetRow}>
                      <Text style={[styles.noBudgetText, { color: colors.onSurfaceVariant }]}>
                        Chưa có ngân sách
                      </Text>
                      <TouchableOpacity
                        style={[styles.setBudgetBtn, { backgroundColor: colors.primary + '15' }]}
                        onPress={() => openEditBudget(cat.id)}
                      >
                        <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                        <Text style={[styles.setBudgetText, { color: colors.primary }]}>Đặt ngân sách</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Edit Budget Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
                {editCategory ? getCategory(editCategory).name : ''}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>
              Nhập giới hạn ngân sách (VNĐ)
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  color: colors.onSurface,
                  borderColor: colors.outlineVariant,
                },
              ]}
              placeholder="0"
              placeholderTextColor={colors.outline}
              value={editAmount}
              onChangeText={setEditAmount}
              keyboardType="numeric"
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceContainerHighest }]}
                onPress={() => {
                  // Set to 0 to remove budget
                  setEditAmount('0');
                }}
              >
                <Text style={[styles.modalBtnText, { color: colors.error }]}>Xóa ngân sách</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: colors.primary }]}
                onPress={handleSaveBudget}
              >
                <Text style={[styles.modalBtnText, { color: colors.onPrimary }]}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.marginMobile,
    paddingBottom: 40,
  },
  // Month Nav
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '700',
    minWidth: 150,
    textAlign: 'center',
  },
  // Summary Card
  summaryCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
    fontWeight: '500',
  },
  // Section Header
  sectionHeader: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  // Category Card
  catCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  catIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  catAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  catLimit: {
    fontSize: 12,
    fontWeight: '500',
  },
  catSpent: {
    fontSize: 12,
    fontWeight: '600',
  },
  catDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  catRemaining: {
    fontSize: 13,
    fontWeight: '600',
  },
  catPercent: {
    fontSize: 13,
    fontWeight: '600',
  },
  noBudgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noBudgetText: {
    fontSize: 13,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  setBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  setBudgetText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    width: '100%',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.sm,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnPrimary: {},
  modalBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
