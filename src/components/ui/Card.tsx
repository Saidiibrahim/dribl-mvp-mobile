import React from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type ViewProps } from 'react-native';
import { colors } from '@/constants/theme';

export function Card({ children, style, ...props }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}

export function PressableCard({ children, style, ...props }: PressableProps) {
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed, style]} {...props}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  pressed: {
    opacity: 0.9,
  },
});
