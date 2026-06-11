import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, CATEGORIES, formatCurrency, useAppTheme } from '../src/theme';
import { getAllTransactions, deleteTransaction } from '../src/data/storage';
import TransactionRow from '../src/components/TransactionRow';
import EmptyState from '../src/components/EmptyState';

export default function AllTransactions() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterType, setFilterType] = useState(null); // 'expense' | 'income' | null
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'highest' | 'lowest'

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const data = await getAllTransactions();
    setTransactions(data);
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  function confirmDelete(id) {
    Alert.alert('Xóa giao dịch', 'Bạn có chắc muốn xóa?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive',
        onPress: async () => {
          await deleteTransaction(id);
          await loadData();
        },
      },
    ]);
  }

  const filtered = useMemo(() => {
    let result = [...transactions];

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((t) => {
        const cat = CATEGORIES.find((c) => c.id === t.category);
        return (
          (t.note && t.note.toLowerCase().includes(q)) ||
          (cat && cat.name.toLowerCase().includes(q)) ||
          String(t.amount).includes(q)
        );
      });
    }

    // Category filter
    if (filterCategory) {
      result = result.filter((t) => t.category === filterCategory);
    }

    // Type filter
    if (filterType) {
      result = result.filter((t) => t.type === filterType);
    }

    // Sort
    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        break;
      case 'highest':
        result.sort((a, b) => b.amount - a.amount);
        break;
      case 'lowest':
        result.sort((a, b) => a.amount - b.amount);
        break;
    }

    return result;
  }, [transactions, searchQuery, filterCategory, filterType, sortBy]);

  const hasActiveFilter = filterCategory || filterType;

  function clearFilters() {
    setFilterCategory(null);
    setFilterType(null);
    setSortBy('newest');
  }

  function renderItem({ item }) {
    return (
      <TouchableOpacity
        onPress={() => router.push(`/transaction/${item.id}`)}
        onLongPress={() => confirmDelete(item.id)}
        activeOpacity={0.7}
      >
        <TransactionRow item={item} />
        <View style={styles.separator} />
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm giao dịch..."
            placeholderTextColor={colors.outline}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, hasActiveFilter && { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}
          onPress={() => setShowFilter(true)}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={hasActiveFilter ? colors.primary : colors.onSurfaceVariant}
          />
        </TouchableOpacity>
      </View>

      {/* Active Filter Chips */}
      {hasActiveFilter && (
        <View style={styles.chipRow}>
          {filterType && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{filterType === 'expense' ? 'Chi tiêu' : 'Thu nhập'}</Text>
              <TouchableOpacity onPress={() => setFilterType(null)}>
                <Ionicons name="close" size={14} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          )}
          {filterCategory && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {CATEGORIES.find((c) => c.id === filterCategory)?.name || filterCategory}
              </Text>
              <TouchableOpacity onPress={() => setFilterCategory(null)}>
                <Ionicons name="close" size={14} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity onPress={clearFilters}>
            <Text style={styles.clearText}>Xóa tất cả</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Results count */}
      <View style={styles.resultCount}>
        <Text style={styles.countText}>
          {filtered.length} giao dịch
          {(searchQuery || hasActiveFilter) && (
            <Text style={styles.countSuffix}> đã lọc</Text>
          )}
        </Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <EmptyState
            icon={searchQuery || hasActiveFilter ? 'search-outline' : 'receipt-outline'}
            message={
              searchQuery || hasActiveFilter
                ? 'Không tìm thấy giao dịch phù hợp'
                : 'Chưa có giao dịch nào'
            }
          />
        }
      />

      {/* Filter Modal */}
      <Modal visible={showFilter} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bộ lọc</Text>
              <TouchableOpacity onPress={() => setShowFilter(false)}>
                <Ionicons name="close" size={24} color={colors.onSurface} />
              </TouchableOpacity>
            </View>

            {/* Type Filter */}
            <Text style={styles.filterSectionTitle}>Loại giao dịch</Text>
            <View style={styles.filterRow}>
              {[
                { key: null, label: 'Tất cả' },
                { key: 'expense', label: 'Chi tiêu' },
                { key: 'income', label: 'Thu nhập' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.filterOption, filterType === opt.key && styles.filterOptionActive]}
                  onPress={() => setFilterType(opt.key)}
                >
                  <Text style={[styles.filterOptionText, filterType === opt.key && { color: colors.onPrimary }]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Category Filter */}
            <Text style={styles.filterSectionTitle}>Danh mục</Text>
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.filterOption, !filterCategory && styles.filterOptionActive]}
                onPress={() => setFilterCategory(null)}
              >
                <Text style={[styles.filterOptionText, !filterCategory && { color: colors.onPrimary }]}>
                  Tất cả
                </Text>
              </TouchableOpacity>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.filterOption, filterCategory === cat.id && { backgroundColor: cat.color, borderColor: cat.color }]}
                  onPress={() => setFilterCategory(cat.id === filterCategory ? null : cat.id)}
                >
                  <Ionicons name={cat.icon} size={14} color={filterCategory === cat.id ? colors.white : cat.color} />
                  <Text style={[styles.filterOptionText, filterCategory === cat.id && { color: colors.white }]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Sort */}
            <Text style={styles.filterSectionTitle}>Sắp xếp</Text>
            <View style={styles.filterRow}>
              {[
                { key: 'newest', label: 'Mới nhất' },
                { key: 'oldest', label: 'Cũ nhất' },
                { key: 'highest', label: 'Cao nhất' },
                { key: 'lowest', label: 'Thấp nhất' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.filterOption, sortBy === opt.key && styles.filterOptionActive]}
                  onPress={() => setSortBy(opt.key)}
                >
                  <Text style={[styles.filterOptionText, sortBy === opt.key && { color: colors.onPrimary }]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.doneBtn} onPress={() => setShowFilter(false)}>
              <Text style={styles.doneText}>Xong</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  // Search
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.marginMobile, paddingVertical: Spacing.sm,
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surfaceContainerLow, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.outlineVariant,
    paddingHorizontal: Spacing.md, height: 40,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.onSurface, padding: 0 },
  filterBtn: {
    width: 40, height: 40, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.outlineVariant, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
  },

  // Chips
  chipRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.marginMobile, paddingBottom: Spacing.sm,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.surfaceContainer, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  chipText: { fontSize: 12, fontWeight: '500', color: Colors.onSurfaceVariant },
  clearText: { fontSize: 12, fontWeight: '600', color: Colors.primary },

  // Results count
  resultCount: { paddingHorizontal: Spacing.marginMobile, paddingBottom: Spacing.sm },
  countText: { fontSize: 12, fontWeight: '500', color: Colors.onSurfaceVariant },
  countSuffix: { fontStyle: 'italic', opacity: 0.7 },

  // List
  listContent: {
    marginHorizontal: Spacing.marginMobile,
    backgroundColor: Colors.cardBackground,
    borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cardBorder,
    shadowColor: Colors.shadowBlue, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  separator: { height: 1, backgroundColor: Colors.outlineVariant, marginLeft: 66 },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
    padding: Spacing.lg, paddingBottom: Spacing.xl + 20,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.onSurface },
  filterSectionTitle: {
    fontSize: 13, fontWeight: '600', color: Colors.onSurfaceVariant,
    marginBottom: Spacing.sm, marginTop: Spacing.md,
  },
  filterRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
  },
  filterOption: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLow,
  },
  filterOptionActive: {
    backgroundColor: Colors.primary, borderColor: Colors.primary,
  },
  filterOptionText: {
    fontSize: 13, fontWeight: '500', color: Colors.onSurfaceVariant,
  },
  doneBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: Spacing.md, alignItems: 'center', marginTop: Spacing.lg,
  },
  doneText: { fontSize: 16, fontWeight: '700', color: Colors.onPrimary },
});
