import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, CATEGORIES, formatCurrency, formatDate, useAppTheme } from '../src/theme';
import { getMonthlySummary } from '../src/data/storage';
import PieChart, { PieChartLegend } from '../src/components/PieChart';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_HEIGHT = 140;
const MONTHS = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

export default function MonthlyReport() {
  const { colors } = useAppTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);

  useEffect(() => {
    loadData();
  }, [year, month]);

  async function loadData() {
    const result = await getMonthlySummary(year, month);
    setData(result);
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

  const maxDailyAmount = useMemo(() => {
    if (!data?.dailyTotals?.length) return 1;
    return Math.max(...data.dailyTotals.map((d) => d.amount), 1);
  }, [data]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Month Navigator */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {MONTHS[month - 1]} {year}
          </Text>
          <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {!data ? (
          <Text style={styles.loading}>Đang tải...</Text>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryRow}>
              <View style={[styles.summaryBox, { borderLeftColor: colors.secondary }]}>
                <Text style={styles.summaryLabel}>Thu nhập</Text>
                <Text style={[styles.summaryAmount, { color: colors.secondary }]}>
                  {formatCurrency(data.totalIncome)}
                </Text>
              </View>
              <View style={[styles.summaryBox, { borderLeftColor: colors.error }]}>
                <Text style={styles.summaryLabel}>Chi tiêu</Text>
                <Text style={[styles.summaryAmount, { color: colors.error }]}>
                  {formatCurrency(data.totalExpense)}
                </Text>
              </View>
            </View>

            <View style={[styles.summaryBox, styles.balanceBox, { borderLeftColor: colors.primary }]}>
              <Text style={styles.summaryLabel}>Số dư</Text>
              <Text style={[styles.summaryAmount, { color: data.balance >= 0 ? colors.secondary : colors.error }]}>
                {formatCurrency(data.balance)}
              </Text>
              <Text style={styles.transactionCount}>
                {data.transactionCount} giao dịch trong tháng
              </Text>
            </View>

            {/* Daily Spending Chart */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Chi tiêu theo ngày</Text>
              {data.dailyTotals.length === 0 ? (
                <Text style={styles.emptyText}>Chưa có dữ liệu chi tiêu trong tháng này</Text>
              ) : (
                <View style={styles.chartContainer}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.chartInner}>
                      <View style={styles.barChart}>
                        {data.dailyTotals.map((d, i) => {
                          const ratio = d.amount / maxDailyAmount;
                          const day = d.date.slice(8, 10);
                          const barH = Math.max(ratio * CHART_HEIGHT, 4);
                          return (
                            <View key={i} style={styles.barCol}>
                              <View style={[styles.bar, { height: barH }]} />
                              <Text style={styles.barLabel}>{parseInt(day)}</Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Category Breakdown — Pie Chart */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Phân bổ theo danh mục</Text>
              {data.categoryBreakdown.length === 0 ? (
                <Text style={styles.emptyText}>Chưa có chi tiêu trong tháng này</Text>
              ) : (
                <View style={styles.pieContainer}>
                  <View style={styles.pieChartWrap}>
                    <PieChart
                      segments={data.categoryBreakdown.map((cat) => {
                        const catInfo = CATEGORIES.find((c) => c.id === cat.category) || CATEGORIES[CATEGORIES.length - 1];
                        return { value: cat.amount, color: catInfo.color, label: catInfo.name };
                      })}
                      size={160}
                      innerRadius={50}
                    />
                  </View>
                  <View style={styles.pieLegend}>
                    <PieChartLegend
                      segments={data.categoryBreakdown.map((cat) => {
                        const catInfo = CATEGORIES.find((c) => c.id === cat.category) || CATEGORIES[CATEGORIES.length - 1];
                        return { value: cat.amount, color: catInfo.color, label: catInfo.name };
                      })}
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Average per day */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Thống kê nhanh</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                  <Text style={styles.statValue}>{data.transactionCount}</Text>
                  <Text style={styles.statLabel}>Giao dịch</Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="trending-down" size={20} color={colors.error} />
                  <Text style={styles.statValue}>
                    {data.dailyTotals.length > 0
                      ? formatCurrency(Math.round(data.totalExpense / data.dailyTotals.length))
                      : '0 ₫'}
                  </Text>
                  <Text style={styles.statLabel}>TB/ngày</Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="layers-outline" size={20} color={colors.tertiary} />
                  <Text style={styles.statValue}>
                    {data.categoryBreakdown.length}
                  </Text>
                  <Text style={styles.statLabel}>Danh mục</Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="flag-outline" size={20} color={colors.tertiary} />
                  <Text style={styles.statValue}>
                    {data.categoryBreakdown[0]
                      ? CATEGORIES.find((c) => c.id === data.categoryBreakdown[0].category)?.name?.split(' ')[0] || 'N/A'
                      : 'N/A'}
                  </Text>
                  <Text style={styles.statLabel}>Khoản chi lớn nhất</Text>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.marginMobile, paddingBottom: 40 },

  // Month Nav
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.md, marginBottom: Spacing.lg,
  },
  navBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
  },
  monthTitle: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, minWidth: 150, textAlign: 'center' },

  loading: { textAlign: 'center', color: Colors.onSurfaceVariant, marginTop: 40 },

  // Summary
  summaryRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  summaryBox: {
    flex: 1, backgroundColor: Colors.cardBackground, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.cardBorder, borderLeftWidth: 4,
    padding: Spacing.md,
    shadowColor: Colors.shadowBlue, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 2,
  },
  balanceBox: { marginBottom: Spacing.lg },
  summaryLabel: { fontSize: 12, fontWeight: '500', color: Colors.onSurfaceVariant, marginBottom: 4 },
  summaryAmount: { fontSize: 22, fontWeight: '700' },
  transactionCount: { fontSize: 11, color: Colors.outline, marginTop: 4 },

  // Section
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: Colors.onSurface, marginBottom: Spacing.md },
  emptyText: { fontSize: 13, fontWeight: '500', color: Colors.onSurfaceVariant, fontStyle: 'italic' },

  // Chart
  chartContainer: {
    backgroundColor: Colors.cardBackground, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cardBorder, padding: Spacing.md,
  },
  chartInner: { minWidth: SCREEN_WIDTH - 80, paddingLeft: Spacing.xs },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: CHART_HEIGHT + 24, gap: 3 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  bar: {
    width: '100%', maxWidth: 20, borderRadius: 4,
    backgroundColor: Colors.primary + '80', minHeight: 4,
  },
  barLabel: { fontSize: 10, fontWeight: '500', color: Colors.onSurfaceVariant, marginTop: 4 },

  // Pie Chart
  pieContainer: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  pieChartWrap: {
    alignItems: 'center',
  },
  pieLegend: {
    flex: 1,
  },

  // Stats grid
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
  },
  statCard: {
    width: '48%', backgroundColor: Colors.cardBackground, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.cardBorder, padding: Spacing.md,
    alignItems: 'center', gap: 6,
  },
  statValue: { fontSize: 16, fontWeight: '700', color: Colors.onSurface },
  statLabel: { fontSize: 11, fontWeight: '500', color: Colors.onSurfaceVariant, textAlign: 'center' },
});
