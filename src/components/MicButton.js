import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, useAppTheme } from '../theme';

export default function MicButton({ isRecording, onPress, disabled }) {
  const { colors } = useAppTheme();
  return (
    <TouchableOpacity
      style={[styles.fab, isRecording && styles.recording]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Ionicons
        name={isRecording ? 'mic' : 'mic-outline'}
        size={28}
        color={isRecording ? colors.onPrimary : colors.onPrimary}
      />
      {isRecording && <View style={styles.pulse} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recording: {
    backgroundColor: Colors.error,
    shadowColor: Colors.error,
  },
  pulse: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: Colors.onError,
    opacity: 0.4,
  },
});
