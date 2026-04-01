import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }) {
  const toneStyle = badgeTones[tone];
  return (
    <View style={[styles.badge, toneStyle.container]}>
      <Text style={[styles.label, toneStyle.label]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  label: {
    fontWeight: '700',
    fontSize: 12,
  },
});

const badgeTones = {
  neutral: StyleSheet.create({ container: { backgroundColor: '#eef2f6' }, label: { color: colors.muted } }),
  primary: StyleSheet.create({ container: { backgroundColor: colors.primarySoft }, label: { color: colors.primary } }),
  success: StyleSheet.create({ container: { backgroundColor: '#e6f7ef' }, label: { color: colors.success } }),
  warning: StyleSheet.create({ container: { backgroundColor: '#fff6e5' }, label: { color: colors.warning } }),
  danger: StyleSheet.create({ container: { backgroundColor: '#fdecec' }, label: { color: colors.danger } }),
};
