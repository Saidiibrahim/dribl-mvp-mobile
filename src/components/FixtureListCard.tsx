import React from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PressableCard } from '@/components/ui/Card';
import { Body, Caption, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/format';
import type { Views } from '@/types/supabase';

export function FixtureListCard({ fixture }: { fixture: Views<'v_public_fixtures'> }) {
  return (
    <PressableCard onPress={() => router.push(`/fixtures/${fixture.id}`)}>
      <View style={styles.topRow}>
        <View style={styles.copy}>
          <Caption>{fixture.competition_name}</Caption>
          <Title>{fixture.home_team_name}</Title>
          <Body>vs {fixture.away_team_name}</Body>
          <Caption>{fixture.round_label} · {formatDateTime(fixture.kickoff_at)}</Caption>
          {fixture.venue_name ? <Caption>{fixture.venue_name}</Caption> : null}
        </View>
        <View style={styles.meta}>
          <Badge label={fixture.lifecycle_status.replace('_', ' ')} tone="primary" />
          {fixture.home_score != null && fixture.away_score != null ? (
            <Badge label={`${fixture.home_score}-${fixture.away_score}`} tone="success" />
          ) : null}
          {fixture.is_followed_by_me ? <Badge label="Following" tone="neutral" /> : null}
        </View>
      </View>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  meta: {
    gap: 6,
    alignItems: 'flex-end',
  },
});
