import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Heading, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { FixtureListCard } from '@/components/FixtureListCard';
import { supabase } from '@/lib/supabase';
import type { Views } from '@/types/supabase';

type Filter = 'all' | 'upcoming' | 'completed';

export default function MatchesTab() {
  const [filter, setFilter] = useState<Filter>('all');

  const fixturesQuery = useQuery({
    queryKey: ['public-fixtures', 'matches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_public_fixtures')
        .select('*')
        .order('kickoff_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Views<'v_public_fixtures'>[];
    },
  });

  const filtered = useMemo(() => {
    const now = Date.now();
    const rows = fixturesQuery.data ?? [];

    if (filter === 'upcoming') {
      return rows.filter((fixture) => new Date(fixture.kickoff_at).getTime() >= now);
    }

    if (filter === 'completed') {
      return rows.filter((fixture) => new Date(fixture.kickoff_at).getTime() < now || fixture.result_status);
    }

    return rows;
  }, [filter, fixturesQuery.data]);

  return (
    <Screen>
      <ScreenSection>
        <Heading>Matches</Heading>
      </ScreenSection>

      <View style={styles.filterRow}>
        {(['all', 'upcoming', 'completed'] as Filter[]).map((value) => (
          <Pressable key={value} onPress={() => setFilter(value)}>
            <Badge label={value} tone={filter === value ? 'primary' : 'neutral'} />
          </Pressable>
        ))}
      </View>

      {fixturesQuery.isLoading ? (
        <LoadingState label="Loading fixtures…" />
      ) : filtered.length ? (
        <ScreenSection>
          <Title>{filter === 'all' ? 'All visible fixtures' : `${filter[0].toUpperCase()}${filter.slice(1)} fixtures`}</Title>
          {filtered.map((fixture) => (
            <FixtureListCard key={fixture.id} fixture={fixture} />
          ))}
        </ScreenSection>
      ) : (
        <EmptyState title="No fixtures in this filter" body="Try switching the filter or follow a team from the Discover tab." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
});
