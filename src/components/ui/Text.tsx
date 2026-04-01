import React from 'react';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';
import { colors } from '@/constants/theme';

export function Heading({ style, ...props }: TextProps) {
  return <RNText style={[styles.heading, style]} {...props} />;
}

export function Title({ style, ...props }: TextProps) {
  return <RNText style={[styles.title, style]} {...props} />;
}

export function Body({ style, ...props }: TextProps) {
  return <RNText style={[styles.body, style]} {...props} />;
}

export function Caption({ style, ...props }: TextProps) {
  return <RNText style={[styles.caption, style]} {...props} />;
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
});
