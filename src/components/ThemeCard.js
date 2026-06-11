import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing, shadowStyle, useAppTheme } from '../theme';

export default function ThemeCard({
  children,
  padding = Spacing.lg,
  cornerRadius = Radius.lg,
  shadowLevel = 1,
  style,
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { padding, borderRadius: cornerRadius },
        shadowStyle(colors, shadowLevel),
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
});
