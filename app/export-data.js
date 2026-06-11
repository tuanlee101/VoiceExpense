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
  Platform,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Radius, formatCurrency, formatDate, useAppTheme } from '../src/theme';
import { getAllTransactions, addTransaction } from '../src/data/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_EXPORT_KEY = '@voiceexpense/last_export';

export default function ExportData() {
  const { colors } = useAppTheme();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [importModal, setImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [lastExport, setLastExport] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const items = await getAllTransactions();
    setTransactions(items);
    const last = await AsyncStorage.getItem(LAST_EXPORT_KEY);
    setLastExport(last);
    setLoading(false);
  }

  const count = transactions.length;
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  async function shareText(text, title) {
    try {
      await Share.share({ message: text, title });
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể chia sẻ. ' + err.message);
    }
  }

  // --- Export JSON ---
  async function handleExportJSON() {
    setExporting(true);
    try {
      if (count === 0) {
        Alert.alert('Thông báo', 'Chưa có giao dịch nào để xuất.');
        return;
      }
      const jsonStr = JSON.stringify(transactions, null, 2);
      await shareText(jsonStr, 'Xuất dữ liệu JSON');
      const now = new Date().toISOString();
      await AsyncStorage.setItem(LAST_EXPORT_KEY, now);
      setLastExport(now);
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể xuất JSON. ' + err.message);
    } finally {
      setExporting(false);
    }
  }

  // --- Export CSV ---
  async function handleExportCSV() {
    setExporting(true);
    try {
      if (count === 0) {
        Alert.alert('Thông báo', 'Chưa có giao dịch nào để xuất.');
        return;
      }
      const header = 'ID, Ngày, Loại, Danh mục, Số tiền, Ghi chú';
      const rows = transactions.map((t) => {
        const d = new Date(t.timestamp);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        const date = `${day}/${month}/${year}`;
        const type = t.type === 'income' ? 'Thu nhập' : 'Chi tiêu';
        const amount = String(t.amount);
        const note = (t.note || '').replace(/,/g, ';');
        return `${t.id}, ${date}, ${type}, ${t.category}, ${amount}, ${note}`;
      });
      const csv = [header, ...rows].join('\n');
      await shareText(csv, 'Xuất dữ liệu CSV');
      const now = new Date().toISOString();
      await AsyncStorage.setItem(LAST_EXPORT_KEY, now);
      setLastExport(now);
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể xuất CSV. ' + err.message);
    } finally {
      setExporting(false);
    }
  }

  // --- Import JSON ---
  async function handleImportJSON() {
    setImportModal(false);
    if (!importText.trim()) {
      Alert.alert('Lỗi', 'Vui lòng dán dữ liệu JSON hợp lệ.');
      return;
    }
    try {
      const parsed = JSON.parse(importText.trim());
      if (!Array.isArray(parsed)) {
        Alert.alert('Lỗi', 'Dữ liệu JSON phải là một mảng các giao dịch.');
        return;
      }
      if (parsed.length === 0) {
        Alert.alert('Lỗi', 'Mảng JSON rỗng.');
        return;
      }
      // Validate each item has required fields
      for (const item of parsed) {
        if (!item.amount || !item.type) {
          Alert.alert('Lỗi', 'Mỗi giao dịch cần có amount và type.');
          return;
        }
      }
      // Import them
      for (const item of parsed) {
        await addTransaction({
          amount: item.amount,
          type: item.type,
          category: item.category || 'khac',
          note: item.note || item.label || `Nhập từ JSON`,
        });
      }
      Alert.alert('Thành công', `Đã nhập ${parsed.length} giao dịch từ JSON.`);
      setImportText('');
      await loadData();
    } catch (err) {
      Alert.alert('Lỗi nhập JSON', 'Dữ liệu JSON không hợp lệ. ' + err.message);
    }
  }

  // --- Clear all data ---
  function handleClearData() {
    Alert.alert(
      'Xóa toàn bộ dữ liệu',
      'Bạn có chắc chắn muốn xóa tất cả giao dịch? Hành động này không thể hoàn tác.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa tất cả',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              setTransactions([]);
              setLastExport(null);
              Alert.alert('Đã xóa', 'Toàn bộ dữ liệu đã được xóa.');
              await loadData();
            } catch (err) {
              Alert.alert('Lỗi', 'Không thể xóa dữ liệu. ' + err.message);
            }
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Stats Card */}
        <View style={[styles.statsCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Thống kê dữ liệu</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.primary }]}>{count}</Text>
              <Text style={[styles.statLabel, { color: colors.onSurfaceVariant }]}>Giao dịch</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.secondary }]}>{formatCurrency(totalIncome, false)}</Text>
              <Text style={[styles.statLabel, { color: colors.onSurfaceVariant }]}>Thu nhập</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.error }]}>{formatCurrency(totalExpense, false)}</Text>
              <Text style={[styles.statLabel, { color: colors.onSurfaceVariant }]}>Chi tiêu</Text>
            </View>
          </View>
          {lastExport && (
            <Text style={[styles.lastExport, { color: colors.onSurfaceVariant }]}>
              Lần xuất cuối: {formatDate(lastExport)}
            </Text>
          )}
        </View>

        {/* Export JSON */}
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
          onPress={handleExportJSON}
          disabled={exporting}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="code-slash-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={[styles.actionTitle, { color: colors.onSurface }]}>Xuất JSON</Text>
            <Text style={[styles.actionDesc, { color: colors.onSurfaceVariant }]}>
              Xuất dữ liệu dưới dạng JSON để nhập lại sau
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceVariant} />
        </TouchableOpacity>

        {/* Export CSV */}
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
          onPress={handleExportCSV}
          disabled={exporting}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.secondary + '18' }]}>
            <Ionicons name="grid-outline" size={22} color={colors.secondary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={[styles.actionTitle, { color: colors.onSurface }]}>Xuất CSV</Text>
            <Text style={[styles.actionDesc, { color: colors.onSurfaceVariant }]}>
              Xuất dữ liệu dưới dạng CSV (Excel, Google Sheets)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceVariant} />
        </TouchableOpacity>

        {/* Import JSON */}
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
          onPress={() => setImportModal(true)}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.tertiary + '18' }]}>
            <Ionicons name="cloud-download-outline" size={22} color={colors.tertiary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={[styles.actionTitle, { color: colors.onSurface }]}>Nhập JSON</Text>
            <Text style={[styles.actionDesc, { color: colors.onSurfaceVariant }]}>
              Nhập dữ liệu từ file JSON đã xuất trước đó
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceVariant} />
        </TouchableOpacity>

        {/* Danger Zone */}
        <Text style={[styles.dangerSectionTitle, { color: colors.error }]}>Vùng nguy hiểm</Text>

        {/* Clear all data */}
        <TouchableOpacity
          style={[styles.dangerCard, { backgroundColor: colors.error + '10', borderColor: colors.error + '30' }]}
          onPress={handleClearData}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.error + '20' }]}>
            <Ionicons name="trash-outline" size={22} color={colors.error} />
          </View>
          <View style={styles.actionContent}>
            <Text style={[styles.actionTitle, { color: colors.error }]}>Xóa toàn bộ dữ liệu</Text>
            <Text style={[styles.actionDesc, { color: colors.onSurfaceVariant }]}>
              Xóa tất cả giao dịch và thiết lập lại ứng dụng
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.error} />
        </TouchableOpacity>
      </ScrollView>

      {/* Import JSON Modal */}
      <Modal
        visible={importModal}
        transparent
        animationType="fade"
        onRequestClose={() => setImportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Nhập dữ liệu JSON</Text>
              <TouchableOpacity onPress={() => setImportModal(false)}>
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>
              Dán nội dung JSON vào ô bên dưới:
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
              placeholder='[{"amount": 15000000, "type": "income", "category": "luong", "note": "Lương"}]'
              placeholderTextColor={colors.outline}
              value={importText}
              onChangeText={setImportText}
              multiline
              autoFocus
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceContainerHighest }]}
                onPress={() => setImportModal(false)}
              >
                <Text style={[styles.modalBtnText, { color: colors.onSurfaceVariant }]}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: colors.primary }]}
                onPress={handleImportJSON}
              >
                <Text style={[styles.modalBtnTextPrimary, { color: colors.onPrimary }]}>Nhập</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  // Stats Card
  statsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  lastExport: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: Spacing.md,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  // Action Card
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  // Danger Zone
  dangerSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.marginMobile,
  },
  modalContent: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '400',
    marginBottom: Spacing.sm,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: 13,
    minHeight: 160,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: Spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  modalBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 4,
    borderRadius: Radius.md,
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalBtnPrimary: {},
  modalBtnTextPrimary: {
    fontSize: 14,
    fontWeight: '600',
  },
});
