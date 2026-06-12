import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, CATEGORIES, formatCurrency, useAppTheme } from '../src/theme';
import { getTransactionById, updateTransaction } from '../src/data/storage';
import DatePickerField from '../src/components/DatePickerField';

export default function EditTransaction() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('khac');
  const [note, setNote] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItem();
  }, [id]);

  async function loadItem() {
    if (!id) return;
    const item = await getTransactionById(id);
    if (item) {
      setType(item.type);
      setAmount(String(item.amount));
      setCategory(item.category);
      setNote(item.note || '');
      if (item.timestamp) setSelectedDate(new Date(item.timestamp));
    }
    setLoading(false);
  }

  async function handleSave() {
    const val = parseFloat(amount.replace(/[.,\s]/g, '')) || 0;
    if (val <= 0) {
      Alert.alert('Lỗi', 'Số tiền không hợp lệ');
      return;
    }
    await updateTransaction(id, {
      amount: val,
      type,
      category,
      note: note.trim() || null,
      timestamp: selectedDate.toISOString(),
    });
    router.replace('/');
  }

  async function handleDelete() {
    Alert.alert('Xóa giao dịch', 'Bạn có chắc muốn xóa?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          const { deleteTransaction } = require('../src/data/storage');
          await deleteTransaction(id);
          // Pop back twice: edit screen + detail screen
          router.dismissAll();
          router.replace('/all-transactions');
        },
      },
    ]);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.center}><Text>Đang tải...</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Type Toggle */}
        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'expense' && styles.typeExpenseActive]}
            onPress={() => setType('expense')}
          >
            <Ionicons name="arrow-down" size={18} color={type === 'expense' ? colors.onPrimary : colors.error} />
            <Text style={[styles.typeText, type === 'expense' && { color: colors.onPrimary }]}>Chi tiêu</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'income' && styles.typeIncomeActive]}
            onPress={() => setType('income')}
          >
            <Ionicons name="arrow-up" size={18} color={type === 'income' ? colors.onPrimary : colors.secondary} />
            <Text style={[styles.typeText, type === 'income' && { color: colors.onPrimary }]}>Thu nhập</Text>
          </TouchableOpacity>
        </View>

        {/* Amount */}
        <View style={styles.group}>
          <Text style={styles.label}>Số tiền (₫)</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor={colors.outlineVariant}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />
        </View>

        {/* Category */}
        <View style={styles.group}>
          <Text style={styles.label}>Danh mục</Text>
          <View style={styles.catGrid}>
            {CATEGORIES.filter((c) => c.type === type || c.type === 'both').map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catItem, category === cat.id && { backgroundColor: cat.color + '20', borderColor: cat.color }]}
                onPress={() => setCategory(cat.id)}
              >
                <Ionicons name={cat.icon} size={20} color={category === cat.id ? cat.color : colors.onSurfaceVariant} />
                <Text style={[styles.catText, category === cat.id && { color: cat.color, fontWeight: '600' }]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Note */}
        <View style={styles.group}>
          <Text style={styles.label}>Ghi chú</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Nhập ghi chú..."
            placeholderTextColor={colors.outlineVariant}
            value={note}
            onChangeText={setNote}
            multiline
          />
        </View>

        <DatePickerField
          date={selectedDate}
          onDateChange={setSelectedDate}
          label="Ngày giao dịch"
        />

        {/* Actions */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Ionicons name="checkmark-circle" size={20} color={colors.onPrimary} />
          <Text style={styles.saveText}>Cập nhật</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={18} color={colors.error} />
          <Text style={styles.deleteText}>Xóa giao dịch này</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: Spacing.marginMobile, paddingBottom: 60 },

  typeRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  typeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: Spacing.md - 2, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.outlineVariant, backgroundColor: Colors.surfaceContainerLow,
  },
  typeExpenseActive: { backgroundColor: Colors.error, borderColor: Colors.error },
  typeIncomeActive: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  typeText: { fontSize: 14, fontWeight: '600', color: Colors.onSurfaceVariant },

  group: { marginBottom: Spacing.lg },
  label: { fontSize: 13, fontWeight: '600', color: Colors.onSurfaceVariant, marginBottom: Spacing.sm },
  amountInput: {
    borderWidth: 1, borderColor: Colors.outlineVariant, borderRadius: Radius.md, padding: Spacing.md,
    fontSize: 24, fontWeight: '700', color: Colors.onSurface, backgroundColor: Colors.surfaceContainerLow,
  },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  catItem: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: Spacing.md - 2, paddingVertical: Spacing.sm,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLow,
  },
  catText: { fontSize: 12, fontWeight: '500', color: Colors.onSurfaceVariant },

  noteInput: {
    borderWidth: 1, borderColor: Colors.outlineVariant, borderRadius: Radius.md,
    padding: Spacing.md, fontSize: 15, color: Colors.onSurface,
    backgroundColor: Colors.surfaceContainerLow, minHeight: 80, textAlignVertical: 'top',
  },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.primary, paddingVertical: Spacing.md, borderRadius: Radius.md,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 4, marginBottom: Spacing.md,
  },
  saveText: { fontSize: 16, fontWeight: '700', color: Colors.onPrimary },

  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: Spacing.md, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.error + '30', backgroundColor: Colors.errorContainer + '50',
  },
  deleteText: { fontSize: 14, fontWeight: '600', color: Colors.error },
});
