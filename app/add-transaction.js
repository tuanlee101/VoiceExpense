import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, CATEGORIES, formatCurrency, useAppTheme } from '../src/theme';
import { addTransaction } from '../src/data/storage';
import DatePickerField from '../src/components/DatePickerField';
import voiceService from '../src/services/voiceService';
import { parseTransaction } from '../src/services/transactionParser';

export default function AddTransaction() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [step, setStep] = useState('listening'); // 'listening' | 'result' | 'manual'
  const [recognizedText, setRecognizedText] = useState('');
  const [parsed, setParsed] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('main');
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    (async () => {
      const { getActiveAccountId, getAccounts } = await import('../src/data/accountStorage');
      const id = await getActiveAccountId();
      setSelectedAccount(id);
      const accs = await getAccounts();
      setAccounts(accs);
    })();
    startVoiceInput();
    return () => {
      voiceService.destroy();
    };
  }, []);

  async function startVoiceInput() {
    setError('');
    const granted = await voiceService.requestPermissions();
    if (!granted) {
      setError('Cần quyền microphone để nhập giọng nói');
      setStep('manual');
      return;
    }

    const available = await voiceService.init();
    if (!available) {
      setError('Nhận dạng giọng nói không khả dụng trên thiết bị này');
      setStep('manual');
      return;
    }

    setIsRecording(true);
    try {
      await voiceService.startStreaming(
        'vi-VN',
        (text) => {
          // Got a result
          setIsRecording(false);
          setRecognizedText(text);
          const result = parseTransaction(text);
          setParsed(result);
          setStep('result');
        },
        (err) => {
          setIsRecording(false);
          setError('Lỗi nhận dạng: ' + err);
          setStep('manual');
        }
      );
    } catch {
      setIsRecording(false);
      setError('Không thể bắt đầu ghi âm');
      setStep('manual');
    }
  }

  async function stopAndGoManual() {
    await voiceService.stopListening();
    setIsRecording(false);
    setStep('manual');
  }

  function retryVoice() {
    startVoiceInput();
  }

  function onUseThis() {
    setStep('manual');
  }

  async function handleSave() {
    if (!parsed || parsed.amount <= 0) {
      Alert.alert('Lỗi', 'Số tiền không hợp lệ. Vui lòng nhập lại.');
      return;
    }

    await addTransaction({
      amount: parsed.amount,
      type: parsed.type,
      category: parsed.category,
      note: parsed.note,
      timestamp: selectedDate.toISOString(),
      accountId: selectedAccount,
    });

    // Force navigate to root to trigger fresh data load
    router.replace('/');
  }

  async function handleSaveManual() {
    const amount = parseFloat(manualAmount.replace(/[.,\s]/g, '')) || 0;
    if (amount <= 0) {
      Alert.alert('Lỗi', 'Số tiền không hợp lệ');
      return;
    }

    await addTransaction({
      amount,
      type: manualType,
      category: manualCategory,
      note: manualNote,
      timestamp: manualDate.toISOString(),
      accountId: selectedAccount,
    });

    router.replace('/');
  }

  // Manual mode state
  const [manualAmount, setManualAmount] = useState('');
  const [manualType, setManualType] = useState('expense');
  const [manualCategory, setManualCategory] = useState('khac');
  const [manualNote, setManualNote] = useState('');
  const [manualDate, setManualDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  if (step === 'listening') {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.listeningContainer}>
          <View style={styles.pulseOuter}>
            <View style={styles.pulseMiddle} />
            <View style={styles.micCircle}>
              <Ionicons name="mic" size={48} color={colors.onPrimary} />
            </View>
          </View>
          <Text style={styles.listeningTitle}>Đang lắng nghe...</Text>
          <Text style={styles.listeningExample}>
            "Vừa chi 50k mua cà phê sáng"
          </Text>
          <TouchableOpacity style={styles.cancelBtn} onPress={stopAndGoManual}>
            <Text style={styles.cancelText}>Hủy</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'result' && parsed) {
    const category = CATEGORIES.find((c) => c.id === parsed.category) || CATEGORIES[CATEGORIES.length - 1];

    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.resultHeader}>
            <View style={[styles.resultIcon, { backgroundColor: colors.secondary + '15' }]}>
              <Ionicons
                name="checkmark-circle"
                size={48}
                color={colors.secondary}
              />
            </View>
            <Text style={styles.resultTitle}>Đã nhận diện</Text>
            <Text style={styles.recognizedText}>"{recognizedText}"</Text>
          </View>

          {/* Parsed Result Card */}
          <View style={styles.resultCard}>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Số tiền</Text>
              <Text style={styles.resultValue}>
                {parsed.type === 'expense' ? '- ' : '+ '}
                <Text style={{ color: parsed.type === 'expense' ? colors.error : colors.secondary }}>
                  {formatCurrency(parsed.amount)}
                </Text>
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Loại</Text>
              <Text style={styles.resultValue}>
                {parsed.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Danh mục</Text>
              <View style={styles.categoryBadge}>
                <Ionicons name={category.icon} size={16} color={category.color} />
                <Text style={[styles.categoryText, { color: category.color }]}>
                  {category.name}
                </Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Ghi chú</Text>
              <Text style={[styles.resultValue, { flex: 1, textAlign: 'right' }]} numberOfLines={2}>
                {parsed.note}
              </Text>
            </View>
          </View>

          {/* Date Picker */}
          <View style={styles.inputGroup}>
            <DatePickerField
              date={selectedDate}
              onDateChange={setSelectedDate}
              label="Ngày giao dịch"
            />
          </View>

          {/* Account Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Tài khoản</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.accRow}>
                {accounts.map((acc) => {
                  const isSelected = selectedAccount === acc.id;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      style={[
                        styles.accChip,
                        { borderColor: isSelected ? acc.color : colors.outlineVariant },
                        isSelected && { backgroundColor: acc.color + '20' },
                      ]}
                      onPress={() => setSelectedAccount(acc.id)}
                    >
                      <Ionicons name={acc.icon} size={16} color={isSelected ? acc.color : colors.onSurfaceVariant} />
                      <Text style={[styles.accChipText, { color: isSelected ? acc.color : colors.onSurfaceVariant }]}>
                        {acc.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.retryBtn} onPress={retryVoice}>
              <Ionicons name="mic-outline" size={20} color={colors.primary} />
              <Text style={styles.retryText}>Nói lại</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editBtn} onPress={onUseThis}>
              <Ionicons name="create-outline" size={20} color={colors.onSurfaceVariant} />
              <Text style={styles.editText}>Chỉnh sửa</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark" size={20} color={colors.onPrimary} />
            <Text style={styles.saveText}>Lưu giao dịch</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Manual input mode
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.manualHeader}>
          <Text style={styles.manualTitle}>
            {step === 'manual' ? 'Nhập thủ công' : 'Chỉnh sửa'}
          </Text>
        </View>

        {/* Type Toggle */}
        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[styles.typeBtn, manualType === 'expense' && styles.typeExpenseActive]}
            onPress={() => setManualType('expense')}
          >
            <Ionicons
              name="arrow-down"
              size={18}
              color={manualType === 'expense' ? colors.onPrimary : colors.error}
            />
            <Text style={[styles.typeText, manualType === 'expense' && { color: colors.onPrimary }]}>
              Chi tiêu
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, manualType === 'income' && styles.typeIncomeActive]}
            onPress={() => setManualType('income')}
          >
            <Ionicons
              name="arrow-up"
              size={18}
              color={manualType === 'income' ? colors.onPrimary : colors.secondary}
            />
            <Text style={[styles.typeText, manualType === 'income' && { color: colors.onPrimary }]}>
              Thu nhập
            </Text>
          </TouchableOpacity>
        </View>

        {/* Amount Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Số tiền (₫)</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor={colors.outlineVariant}
            keyboardType="numeric"
            value={manualAmount}
            onChangeText={setManualAmount}
          />
        </View>

        {/* Category Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Danh mục</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.filter((c) => c.type === manualType || c.type === 'both').map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryItem,
                  manualCategory === cat.id && { backgroundColor: cat.color + '20', borderColor: cat.color },
                ]}
                onPress={() => setManualCategory(cat.id)}
              >
                <Ionicons name={cat.icon} size={20} color={manualCategory === cat.id ? cat.color : colors.onSurfaceVariant} />
                <Text
                  style={[
                    styles.categoryItemText,
                    manualCategory === cat.id && { color: cat.color, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Note Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Ghi chú</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Nhập ghi chú..."
            placeholderTextColor={colors.outlineVariant}
            value={manualNote}
            onChangeText={setManualNote}
            multiline
          />
        </View>

        {/* Date Picker */}
        <View style={styles.inputGroup}>
          <DatePickerField
            date={manualDate}
            onDateChange={setManualDate}
            label="Ngày giao dịch"
          />
        </View>

        {/* Account Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Tài khoản</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.accRow}>
              {accounts.map((acc) => {
                const isSelected = selectedAccount === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    style={[
                      styles.accChip,
                      { borderColor: isSelected ? acc.color : colors.outlineVariant },
                      isSelected && { backgroundColor: acc.color + '20' },
                    ]}
                    onPress={() => setSelectedAccount(acc.id)}
                  >
                    <Ionicons name={acc.icon} size={16} color={isSelected ? acc.color : colors.onSurfaceVariant} />
                    <Text style={[styles.accChipText, { color: isSelected ? acc.color : colors.onSurfaceVariant }]}>
                      {acc.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveManual}>
          <Ionicons name="checkmark" size={20} color={colors.onPrimary} />
          <Text style={styles.saveText}>Lưu giao dịch</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.marginMobile,
    paddingBottom: Spacing.xl * 2,
  },
  // Listening State
  listeningContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.marginMobile,
  },
  pulseOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  pulseMiddle: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.primary + '30',
    opacity: 0.5,
  },
  micCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  listeningTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.onSurface,
    marginBottom: Spacing.sm,
  },
  listeningExample: {
    fontSize: 14,
    fontStyle: 'italic',
    color: Colors.onSurfaceVariant,
    opacity: 0.8,
    textAlign: 'center',
  },
  cancelBtn: {
    marginTop: Spacing.xl + Spacing.md,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md - 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
  },
  // Result State
  resultHeader: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  resultIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onSurface,
    marginBottom: Spacing.sm,
  },
  recognizedText: {
    fontSize: 14,
    fontStyle: 'italic',
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  resultCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    shadowColor: Colors.shadowBlue,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 4,
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
  },
  resultValue: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md - 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary + '10',
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md - 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  editText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
  },
  // Save Button (shared)
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
  // Manual Input
  manualHeader: {
    marginBottom: Spacing.lg,
  },
  manualTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md - 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLow,
  },
  typeExpenseActive: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  typeIncomeActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
    marginBottom: Spacing.sm,
  },
  accRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  accChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  accChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  amountInput: {
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: 24,
    fontWeight: '700',
    color: Colors.onSurface,
    backgroundColor: Colors.surfaceContainerLow,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md - 2,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLow,
  },
  categoryItemText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onSurfaceVariant,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: 15,
    color: Colors.onSurface,
    backgroundColor: Colors.surfaceContainerLow,
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
