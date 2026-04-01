import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Body, Caption, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { formatRole } from '@/lib/format';
import type { Views } from '@/types/supabase';

export function RolePicker({
  items,
  activeId,
  onSelect,
}: {
  items: Views<'v_my_role_contexts'>[];
  activeId: string | null | undefined;
  onSelect: (item: Views<'v_my_role_contexts'>) => void;
}) {
  if (!items.length) return null;

  return (
    <View style={styles.wrapper}>
      {items.map((item) => (
        <Pressable key={item.role_assignment_id} onPress={() => onSelect(item)}>
          <Card style={item.role_assignment_id === activeId ? styles.activeCard : undefined}>
            <View style={styles.row}>
              <View style={styles.copy}>
                <Title>{formatRole(item.role)}</Title>
                <Body>{item.organization_name}</Body>
                {item.team_name ? <Caption>{item.team_name}</Caption> : null}
              </View>
              {item.role_assignment_id === activeId ? <Badge label="Active" tone="primary" /> : null}
            </View>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  activeCard: {
    borderWidth: 1.5,
  },
});
