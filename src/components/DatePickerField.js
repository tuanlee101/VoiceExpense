import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors, Spacing, Radius, useAppTheme } from '../theme';

export default function DatePickerField({ date, onDateChange, label }) {
  const { colors } = useAppTheme();
  const [show, setShow] = useState(false);

  const handleChange = (event, selectedDate) => {
    setShow(Platform.OS === 'ios'); // iOS keeps the picker open
    if (selectedDate) {
      onDateChange(selectedDate);
    }
  };

  const formatDate = (d) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  return (
    <View style={styles.container}>
      {label && <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>{label}</Text>}
      <TouchableOpacity
        style={[styles.dateButton, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}
        onPress={() => setShow(true)}
      >
        <Text style={[styles.dateText, { color: colors.onSurface }]}>
          {formatDate(date)}
        </Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={date}
          mode="datetime"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      )}
      {Platform.OS === 'ios' && show && (
        <TouchableOpacity
          style={[styles.doneBtn, { backgroundColor: colors.primary + '15' }]}
          onPress={() => setShow(false)}
        >
          <Text style={[styles.doneText, { color: colors.primary }]}>Xong</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '500',
  },
  doneBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
  },
  doneText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
