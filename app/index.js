import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Colors, Spacing, Radius, Typography, CATEGORIES, formatCurrency, useAppTheme
} from '../src/theme';
import { getSummary } from '../src/data/storage';
import { applyRecurringTransactions } from '../src/data/recurringStorage';
import { initAccounts, getActiveAccountId, getAccounts, setActiveAccountId } from '../src/data/accountStorage';
import ThemeCard from '../src/components/ThemeCard';
import SummaryPair from '../src/components/SummaryPair';
import TransactionRow from '../src/components/TransactionRow';
import EmptyState from '../src/components/EmptyState';
import MicButton from '../src/components/MicButton';

export default function Dashboard() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const router = useRouter();
  const [summary, setSummary] = useState(null);
  const [activeAccount, setActiveAccount] = useState(null);
  const [allAccounts, setAllAccounts] = useState([]);
  const [accountBalances, setAccountBalances] = useState({});
  const [accMonthlySpending, setAccMonthlySpending] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef(null);
  const CARD_WIDTH = Dimensions.get('window').width - 2 * Spacing.marginMobile;
  const CARD_MARGIN = Spacing.sm;

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    await initAccounts();
    await applyRecurringTransactions();
    const data = await getSummary();
    setSummary(data);

    const accs = await getAccounts();
    setAllAccounts(accs);

    // Calculate balance for each account
    const { getAllTransactions } = await import('../src/data/storage');
    const txns = await getAllTransactions();
    const balances = {};
    const accMonthlySpending = {};
    const thisMonth = new Date().toISOString().slice(0, 7);
    for (const acc of accs) {
      const accTxns = txns.filter((t) => (t.accountId || 'main') === acc.id);
      const income = accTxns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = accTxns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      balances[acc.id] = (acc.initialBalance || 0) + income - expense;
      // This month's spending for this account
      accMonthlySpending[acc.id] = accTxns
        .filter((t) => t.type === 'expense' && t.timestamp.startsWith(thisMonth))
        .reduce((s, t) => s + t.amount, 0);
    }
    setAccountBalances(balances);
    setAccMonthlySpending(accMonthlySpending);

    const activeId = await getActiveAccountId();
    const idx = accs.findIndex((a) => a.id === activeId);
    setActiveIndex(idx >= 0 ? idx : 0);
    setActiveAccount(accs[idx >= 0 ? idx : 0]);
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  function onMicPress() {
    router.push('/add-transaction');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* TopAppBar */}
      <View style={styles.topBar}>
        <View style={styles.greetingRow}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.greetingSub}>Trời đang nắng, 28°C</Text>
            <Text style={styles.greeting}>
              Chào buổi chiều,{' '}
              <Text style={styles.greetingName}>Lee Tún</Text>
            </Text>
            <Text style={styles.summaryLine}>
              Hôm nay bạn đã chi{' '}
              <Text style={styles.summaryHighlight}>
                {summary ? formatCurrency(summary.todayTotal) : '---'}
              </Text>
              , với{' '}
              <Text style={styles.summaryHighlight}>{summary?.todayCount || 0}</Text> giao dịch.
            </Text>
          </View>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => router.push('/accounts')}
          >
            <Ionicons
              name="wallet-outline"
              size={22}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.notifBtn} onPress={toggleTheme}>
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={22}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Account Carousel */}
        <ScrollView
          horizontal
          pagingEnabled={false}
          snapToInterval={CARD_WIDTH + CARD_MARGIN}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselContent}
          ref={scrollRef}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / (CARD_WIDTH + CARD_MARGIN));
            if (idx !== activeIndex && allAccounts[idx]) {
              setActiveIndex(idx);
              setActiveAccount(allAccounts[idx]);
              setActiveAccountId(allAccounts[idx].id);
            }
          }}
        >
          {allAccounts.map((acc, i) => {
            const balance = accountBalances[acc.id] || 0;
            const thisMonthExpense = accMonthlySpending[acc.id] || 0;
            const limit = Math.max(Math.round(balance * 0.3), 2000000);
            const remaining = Math.max(limit - thisMonthExpense, 0);

            return (
              <TouchableOpacity
                key={acc.id}
                activeOpacity={0.95}
                onPress={() => {
                  // Scroll to this account
                  scrollRef.current?.scrollTo({ x: i * (CARD_WIDTH + CARD_MARGIN), animated: true });
                  setActiveIndex(i);
                  setActiveAccount(acc);
                  setActiveAccountId(acc.id);
                }}
                style={[styles.balanceCard, { width: CARD_WIDTH, marginRight: i < allAccounts.length - 1 ? CARD_MARGIN : 0 }]}
              >
                <View style={styles.balanceDecor}>
                  <View style={styles.circle1} />
                  <View style={styles.circle2} />
                </View>
                <View style={styles.balanceContent}>
                  <View style={styles.balanceHeader}>
                    <Text style={styles.balanceLabel}>Số dư {acc.name}</Text>
                    <Ionicons name={acc.icon} size={20} color={acc.color} />
                  </View>
                  <Text style={styles.balanceAmount}>
                    {formatCurrency(balance)}
                  </Text>
                  <View style={styles.balanceRow}>
                    <View style={styles.balanceMetric}>
                      <Text style={styles.metricLabel}>Đã chi</Text>
                      <Text style={styles.metricValue}>
                        {formatCurrency(thisMonthExpense)}
                      </Text>
                    </View>
                    <View style={styles.balanceMetric}>
                      <Text style={styles.metricLabel}>Hạn mức</Text>
                      <Text style={styles.metricValue}>
                        {formatCurrency(limit)}
                      </Text>
                    </View>
                    <View style={styles.balanceMetric}>
                      <Text style={styles.metricLabel}>Còn lại</Text>
                      <Text style={[styles.metricValue, { color: remaining > 0 ? '#4edea3' : '#ffb95f' }]}>
                        {formatCurrency(remaining)}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Page Dots */}
        {allAccounts.length > 1 && (
          <View style={styles.dotsRow}>
            {allAccounts.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === activeIndex ? Colors.primary : Colors.outlineVariant },
                ]}
              />
            ))}
          </View>
        )}

        {/* Income/Expense Summary */}
        <ThemeCard style={styles.summaryCard}>
          <SummaryPair
            income={summary?.totalIncome || 0}
            expense={summary?.totalExpense || 0}
          />
        </ThemeCard>

        {/* Quick Utilities */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tiện ích</Text>
        </View>
        <View style={styles.utilityGrid}>
          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/monthly-report')}
            activeOpacity={0.7}
          >
            <View style={[styles.utilityIcon, { backgroundColor: colors.primary + '12' }]}>
              <Ionicons name="bar-chart" size={24} color={colors.primary} />
            </View>
            <Text style={styles.utilityName}>Báo cáo tháng</Text>
            <Text style={styles.utilityDesc}>Phân tích thu chi</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/all-transactions')}
            activeOpacity={0.7}
          >
            <View style={[styles.utilityIcon, { backgroundColor: colors.error + '12' }]}>
              <Ionicons name="list-outline" size={24} color={colors.error} />
            </View>
            <Text style={styles.utilityName}>Giao dịch</Text>
            <Text style={styles.utilityDesc}>Xem & lọc giao dịch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/budgets')}
            activeOpacity={0.7}
          >
            <View style={[styles.utilityIcon, { backgroundColor: colors.secondary + '12' }]}>
              <Ionicons name="wallet-outline" size={24} color={colors.secondary} />
            </View>
            <Text style={styles.utilityName}>Ngân sách</Text>
            <Text style={styles.utilityDesc}>Quản lý hạn mức</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/categories')}
            activeOpacity={0.7}
          >
            <View style={[styles.utilityIcon, { backgroundColor: colors.tertiary + '12' }]}>
              <Ionicons name="folder-outline" size={24} color={colors.tertiary} />
            </View>
            <Text style={styles.utilityName}>Danh mục</Text>
            <Text style={styles.utilityDesc}>Quản lý phân loại</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Giao dịch gần đây</Text>
          {summary?.totalTransactions > 5 && (
            <TouchableOpacity onPress={() => router.push('/all-transactions')}>
              <Text style={styles.seeAll}>Xem tất cả</Text>
            </TouchableOpacity>
          )}
        </View>
        <ThemeCard padding={Spacing.sm}>
          {summary?.recentTransactions && summary.recentTransactions.length > 0 ? (
            summary.recentTransactions.map((item, i) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => router.push(`/transaction/${item.id}`)}
              >
                <TransactionRow item={item} />
                {i < summary.recentTransactions.length - 1 && (
                  <View style={styles.separator} />
                )}
              </TouchableOpacity>
            ))
          ) : (
            <EmptyState
              icon="receipt-outline"
              message="Chưa có giao dịch nào"
            />
          )}
        </ThemeCard>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Floating Mic Button */}
      <View style={styles.fabContainer}>
        <MicButton onPress={onMicPress} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.marginMobile,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant + '50',
  },
  greetingSub: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
    opacity: 0.7,
    marginBottom: 1,
  },
  greeting: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
  greetingName: {
    fontWeight: '700',
    color: Colors.primary,
  },
  summaryLine: {
    fontSize: 12,
    fontWeight: '400',
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  summaryHighlight: {
    fontWeight: '700',
    color: Colors.primary,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.marginMobile,
    paddingTop: Spacing.md,
  },
  // Balance Card
  balanceCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  balanceDecor: {
    position: 'absolute',
    top: -40,
    right: -40,
    opacity: 0.1,
  },
  circle1: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 40,
    borderColor: Colors.white,
  },
  circle2: {
    display: 'none',
  },
  balanceContent: {
    position: 'relative',
    zIndex: 1,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.white,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    letterSpacing: -0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  balanceMetric: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.white,
  },
  // Carousel
  carouselContent: {
    paddingLeft: 0,
    marginBottom: Spacing.sm,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: Spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  // Summary Card
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  // Utility Grid
  utilityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  utilityItem: {
    width: '47%',
    backgroundColor: Colors.cardBackground,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadowBlue,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  utilityIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  utilityName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.onSurface,
    marginBottom: 2,
  },
  utilityDesc: {
    fontSize: 12,
    fontWeight: '400',
    color: Colors.onSurfaceVariant,
  },
  // Transaction list
  separator: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
    marginLeft: 66,
  },
  bottomSpacer: {
    height: 100,
  },
  // Top Actions row
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  // FAB
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
  },
});
