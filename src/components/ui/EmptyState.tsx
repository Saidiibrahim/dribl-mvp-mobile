import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Body, Caption, Title } from '@/components/ui/Text';

export function EmptyState({ title, body, footer }: { title: string; body: string; footer?: React.ReactNode }) {
  return (
    <Card>
      <View style={styles.content}>
        <Title>{title}</Title>
        <Body>{body}</Body>
        {footer ? <Caption>{footer}</Caption> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 8,
  },
});
