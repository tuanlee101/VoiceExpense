import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  Spacing,
  Radius,
  useAppTheme,
} from '../src/theme';
import {
  getCustomCategories,
  addCustomCategory,
  updateCustomCategory,
  deleteCustomCategory,
  ICON_OPTIONS,
  COLOR_OPTIONS,
} from '../src/data/categoryStorage';

const DEFAULT_CATEGORIES = [
  { id: 'an-uong', name: 'Ăn uống', icon: 'restaurant', color: '#F97316' },
  { id: 'di-lai', name: 'Di lại', icon: 'car', color: '#3B82F6' },
  { id: 'mua-sam', name: 'Mua sắm', icon: 'bag', color: '#A855F7' },
  { id: 'giai-tri', name: 'Giải trí', icon: 'tv', color: '#EC4899' },
  { id: 'hoa-don', name: 'Hóa đơn', icon: 'document-text', color: '#EF4444' },
  { id: 'suc-khoe', name: 'Sức khỏe', icon: 'heart', color: '#22C55E' },
  { id: 'giao-duc', name: 'Giáo dục', icon: 'book', color: '#6366F1' },
  { id: 'luong', name: 'Lương', icon: 'cash', color: '#22C55E' },
  { id: 'khac', name: 'Khác', icon: 'ellipsis-horizontal-circle', color: '#6B7280' },
];

export default function Categories() {
  const { colors } = useAppTheme();
  const [customCats, setCustomCats] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCat, setEditingCat] = useState(null); // null = adding, object = editing
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('ellipsis-horizontal-circle');
  const [editColor, setEditColor] = useState('#6B7280');
  const [editType, setEditType] = useState('expense');

  useEffect(() => {
    loadCustom();
  }, []);

  async function loadCustom() {
    setLoading(true);
    const cats = await getCustomCategories();
    setCustomCats(cats);
    setLoading(false);
  }

  function openAddModal() {
    setEditingCat(null);
    setEditName('');
    setEditIcon('ellipsis-horizontal-circle');
    setEditColor('#6B7280');
    setEditType('expense');
    setModalVisible(true);
  }

  function openEditModal(cat) {
    setEditingCat(cat);
    setEditName(cat.name);
    setEditIcon(cat.icon);
    setEditColor(cat.color);
    setEditType(cat.type || 'expense');
    setEditingCat(cat);
    setModalVisible(true);
  }

  function confirmDelete(cat) {
    Alert.alert(
      'Xóa danh mục',
      `Bạn có chắc muốn xóa danh mục "${cat.name}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            await deleteCustomCategory(cat.id);
            loadCustom();
          },
        },
      ]
    );
  }

  async function handleSave() {
    const trimmedName = editName.trim();
    if (!trimmedName) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên danh mục');
      return;
    }

    if (editingCat) {
      await updateCustomCategory(editingCat.id, {
        name: trimmedName,
        icon: editIcon,
        color: editColor,
        type: editType,
      });
    } else {
      await addCustomCategory({
        name: trimmedName,
        icon: editIcon,
        color: editColor,
        type: editType,
      });
    }

    setModalVisible(false);
    setEditingCat(null);
    loadCustom();
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Default Categories Section */}
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
          Danh mục mặc định
        </Text>
        <Text style={[styles.sectionHint, { color: colors.onSurfaceVariant }]}>
          Các danh mục có sẵn, không thể chỉnh sửa
        </Text>
        <View style={styles.cardList}>
          {DEFAULT_CATEGORIES.map((cat) => (
            <View
              key={cat.id}
              style={[
                styles.catItem,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.cardBorder,
                  opacity: 0.65,
                },
              ]}
            >
              <View style={[styles.catIconWrap, { backgroundColor: cat.color + '20' }]}>
                <Ionicons name={cat.icon} size={20} color={cat.color} />
              </View>
              <Text style={[styles.catName, { color: colors.onSurface }]}>{cat.name}</Text>
              <Ionicons name="lock-closed" size={16} color={colors.onSurfaceVariant} style={styles.lockIcon} />
            </View>
          ))}
        </View>

        {/* Custom Categories Section */}
        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
            Danh mục tùy chỉnh
          </Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={openAddModal}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color={colors.onPrimary} />
            <Text style={[styles.addBtnText, { color: colors.onPrimary }]}>Thêm</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <Text style={[styles.loadingText, { color: colors.onSurfaceVariant }]}>Đang tải...</Text>
        ) : customCats.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.cardBorder }]}>
            <Ionicons name="folder-open-outline" size={36} color={colors.onSurfaceVariant} />
            <Text style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>
              Chưa có danh mục tùy chỉnh
            </Text>
            <Text style={[styles.emptyHint, { color: colors.outline }]}>
              Nhấn "Thêm" để tạo danh mục mới
            </Text>
          </View>
        ) : (
          <View style={styles.cardList}>
            {customCats.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.catItem,
                  {
                    backgroundColor: colors.cardBackground,
                    borderColor: colors.cardBorder,
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => openEditModal(cat)}
                onLongPress={() => confirmDelete(cat)}
              >
                <View style={[styles.catIconWrap, { backgroundColor: cat.color + '20' }]}>
                  <Ionicons name={cat.icon} size={20} color={cat.color} />
                </View>
                <Text style={[styles.catName, { color: colors.onSurface }]}>{cat.name}</Text>
                <View style={styles.catActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary + '15' }]}
                    onPress={() => openEditModal(cat)}
                  >
                    <Ionicons name="pencil" size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.error + '15' }]}
                    onPress={() => confirmDelete(cat)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Modal */}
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
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
                {editingCat ? 'Chỉnh sửa danh mục' : 'Thêm danh mục'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            {/* Name Input */}
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>Tên danh mục</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  color: colors.onSurface,
                  borderColor: colors.outlineVariant,
                },
              ]}
              placeholder="Nhập tên danh mục"
              placeholderTextColor={colors.outline}
              value={editName}
              onChangeText={setEditName}
              autoFocus
            />

            {/* Icon Picker */}
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>Biểu tượng</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>
              <View style={styles.pickerRow}>
                {ICON_OPTIONS.map((iconName) => (
                  <TouchableOpacity
                    key={iconName}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor:
                          editIcon === iconName ? editColor + '20' : colors.surfaceContainerHighest,
                        borderColor:
                          editIcon === iconName ? editColor : 'transparent',
                      },
                    ]}
                    onPress={() => setEditIcon(iconName)}
                  >
                    <Ionicons
                      name={iconName}
                      size={22}
                      color={editIcon === iconName ? editColor : colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Type Picker */}
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>Loại danh mục</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeOption, editType === 'expense' && { backgroundColor: colors.error + '20', borderColor: colors.error }]}
                onPress={() => setEditType('expense')}
              >
                <Ionicons name="arrow-down" size={16} color={editType === 'expense' ? colors.error : colors.onSurfaceVariant} />
                <Text style={[styles.typeOptionText, { color: editType === 'expense' ? colors.error : colors.onSurfaceVariant }]}>Chi tiêu</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeOption, editType === 'income' && { backgroundColor: colors.secondary + '20', borderColor: colors.secondary }]}
                onPress={() => setEditType('income')}
              >
                <Ionicons name="arrow-up" size={16} color={editType === 'income' ? colors.secondary : colors.onSurfaceVariant} />
                <Text style={[styles.typeOptionText, { color: editType === 'income' ? colors.secondary : colors.onSurfaceVariant }]}>Thu nhập</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeOption, editType === 'both' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}
                onPress={() => setEditType('both')}
              >
                <Ionicons name="sync-outline" size={16} color={editType === 'both' ? colors.primary : colors.onSurfaceVariant} />
                <Text style={[styles.typeOptionText, { color: editType === 'both' ? colors.primary : colors.onSurfaceVariant }]}>Cả hai</Text>
              </TouchableOpacity>
            </View>

            {/* Color Picker */}
            <Text style={[styles.modalLabel, { color: colors.onSurfaceVariant }]}>Màu sắc</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>
              <View style={styles.pickerRow}>
                {COLOR_OPTIONS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.colorOption,
                      { backgroundColor: c },
                      editColor === c && styles.colorOptionSelected,
                    ]}
                    onPress={() => setEditColor(c)}
                  >
                    {editColor === c && (
                      <Ionicons name="checkmark" size={16} color="#ffffff" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Preview */}
            <View style={styles.previewRow}>
              <Text style={[styles.previewLabel, { color: colors.onSurfaceVariant }]}>Xem trước:</Text>
              <View style={[styles.previewChip, { backgroundColor: editColor + '20', borderColor: editColor }]}>
                <Ionicons name={editIcon} size={16} color={editColor} />
                <Text style={[styles.previewText, { color: editColor }]}>
                  {editName.trim() || 'Tên danh mục'}
                </Text>
              </View>
            </View>

            {/* Modal Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceContainerHighest }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.modalBtnText, { color: colors.onSurfaceVariant }]}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: colors.primary }]}
                onPress={handleSave}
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
  // Sections
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: Spacing.md,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 24,
    fontSize: 14,
    fontWeight: '500',
  },
  // Card List
  cardList: {
    gap: Spacing.sm,
  },
  catItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  catIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  lockIcon: {
    marginLeft: 4,
  },
  catActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Add Button
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Empty State
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptyHint: {
    fontSize: 13,
    fontWeight: '400',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl + 16,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.xs,
    marginTop: Spacing.md,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: 15,
  },
  pickerScroll: {
    marginBottom: 0,
  },
  pickerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    flexWrap: 'nowrap',
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  typeOptionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  previewLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  previewText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  modalBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: Radius.md,
  },
  modalBtnPrimary: {},
  modalBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
