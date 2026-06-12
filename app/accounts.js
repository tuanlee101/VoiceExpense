import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, formatCurrency, useAppTheme } from '../src/theme';
import {
  getAccounts, addAccount, updateAccount, deleteAccount,
  getActiveAccountId, setActiveAccountId, getAccountBalance,
  ACCOUNT_ICONS, ACCOUNT_COLORS,
} from '../src/data/accountStorage';
import { getAllTransactions } from '../src/data/storage';

export default function Accounts() {
  const { colors } = useAppTheme();
  const [accounts, setAccounts] = useState([]);
  const [activeId, setActiveId] = useState('main');
  const [transactions, setTransactions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('wallet');
  const [formColor, setFormColor] = useState('#004ac6');
  const [formBalance, setFormBalance] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const accs = await getAccounts();
    const active = await getActiveAccountId();
    const txns = await getAllTransactions();
    setAccounts(accs);
    setActiveId(active);
    setTransactions(txns);
  }

  function openAdd() {
    setEditId(null);
    setFormName('');
    setFormIcon('wallet');
    setFormColor('#004ac6');
    setFormBalance('');
    setShowModal(true);
  }

  function openEdit(acc) {
    setEditId(acc.id);
    setFormName(acc.name);
    setFormIcon(acc.icon || 'wallet');
    setFormColor(acc.color || '#6B7280');
    setFormBalance(String(acc.initialBalance || 0));
    setShowModal(true);
  }

  async function handleSave() {
    if (!formName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên tài khoản');
      return;
    }
    if (editId) {
      await updateAccount(editId, {
        name: formName.trim(),
        icon: formIcon,
        color: formColor,
        initialBalance: Math.round(Number(formBalance) || 0),
      });
    } else {
      await addAccount({
        name: formName.trim(),
        icon: formIcon,
        color: formColor,
        initialBalance: formBalance,
      });
    }
    setShowModal(false);
    await load();
  }

  async function handleDelete(id, name) {
    Alert.alert('Xoá tài khoản', `Xoá "${name}"? Giao dịch cũ sẽ giữ nguyên.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xoá', style: 'destructive',
        onPress: async () => {
          await deleteAccount(id);
          await load();
        },
      },
    ]);
  }

  async function switchAccount(id) {
    await setActiveAccountId(id);
    setActiveId(id);
  }

  async function calcBalance(acc) {
    return await getAccountBalance(acc.id, transactions);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {accounts.map((acc) => {
          const isActive = acc.id === activeId;
          const balance = transactions.length > 0
            ? (acc.id === 'main'
                ? transactions.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
                : transactions
                    .filter((t) => (t.accountId || 'main') === acc.id)
                    .reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0))
            : 0;
          const total = (acc.initialBalance || 0) + balance;

          return (
            <TouchableOpacity
              key={acc.id}
              style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: isActive ? acc.color : colors.cardBorder, borderLeftWidth: 4, borderLeftColor: acc.color }]}
              onPress={() => switchAccount(acc.id)}
              onLongPress={() => acc.id !== 'main' ? openEdit(acc) : null}
              activeOpacity={0.7}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconWrap, { backgroundColor: acc.color + '20' }]}>
                  <Ionicons name={acc.icon} size={24} color={acc.color} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardName, { color: colors.onSurface }]}>{acc.name}</Text>
                  <Text style={[styles.cardBalance, { color: total >= 0 ? colors.secondary : colors.error }]}>
                    {formatCurrency(Math.abs(total))}
                    {total < 0 ? ' (nợ)' : ''}
                  </Text>
                </View>
                <View style={styles.cardActions}>
                  {isActive && (
                    <View style={[styles.activeBadge, { backgroundColor: acc.color }]}>
                      <Text style={styles.activeText}>Đang dùng</Text>
                    </View>
                  )}
                  {acc.id !== 'main' && (
                    <TouchableOpacity onPress={() => handleDelete(acc.id, acc.name)} style={styles.deleteBtn}>
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              <Text style={[styles.meta, { color: colors.onSurfaceVariant }]}>
                Số dư gốc: {formatCurrency(acc.initialBalance || 0)}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]} onPress={openAdd}>
          <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
          <Text style={[styles.addText, { color: colors.primary }]}>Thêm tài khoản mới</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              {editId ? 'Sửa tài khoản' : 'Thêm tài khoản'}
            </Text>

            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Tên tài khoản</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant, color: colors.onSurface }]}
              placeholder="VD: Tiết kiệm, Visa..."
              placeholderTextColor={colors.outline}
              value={formName}
              onChangeText={setFormName}
            />

            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Số dư ban đầu (₫)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant, color: colors.onSurface }]}
              placeholder="0"
              placeholderTextColor={colors.outline}
              keyboardType="numeric"
              value={formBalance}
              onChangeText={setFormBalance}
            />

            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Biểu tượng</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>
              <View style={styles.pickerRow}>
                {ACCOUNT_ICONS.map((icon) => (
                  <TouchableOpacity
                    key={icon}
                    style={[styles.iconOption, formIcon === icon && { backgroundColor: formColor + '30', borderColor: formColor }]}
                    onPress={() => setFormIcon(icon)}
                  >
                    <Ionicons name={icon} size={22} color={formIcon === icon ? formColor : colors.onSurfaceVariant} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Màu sắc</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>
              <View style={styles.pickerRow}>
                {ACCOUNT_COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.colorOption, { backgroundColor: c }, formColor === c && styles.colorSelected]}
                    onPress={() => setFormColor(c)}
                  />
                ))}
              </View>
            </ScrollView>

            {/* Preview */}
            <View style={[styles.preview, { backgroundColor: formColor + '15', borderColor: formColor + '30' }]}>
              <Ionicons name={formIcon} size={20} color={formColor} />
              <Text style={[styles.previewText, { color: formColor }]}>
                {formName.trim() || 'Tên tài khoản'}
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={[styles.modalBtnText, { color: colors.onSurfaceVariant }]}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                <Text style={[styles.modalBtnText, { color: colors.onPrimary }]}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  card: {
    borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 12,
    shadowColor: '#2563eb', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 2,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  cardBalance: { fontSize: 20, fontWeight: '700' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999 },
  activeText: { fontSize: 11, fontWeight: '600', color: '#fff' },
  deleteBtn: { padding: 6 },
  meta: { fontSize: 11, marginTop: 6 },

  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 14, borderRadius: 12, borderWidth: 1, marginTop: 4,
  },
  addText: { fontSize: 15, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
  pickerScroll: { marginBottom: 4 },
  pickerRow: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  iconOption: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  colorOption: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  colorSelected: { borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginTop: 16, marginBottom: 20 },
  previewText: { fontSize: 15, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: 'transparent' },
  modalBtnText: { fontSize: 15, fontWeight: '700' },
});
