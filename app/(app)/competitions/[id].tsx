import React, { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, PressableCard } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { FixtureListCard } from '@/components/FixtureListCard';
import { supabase } from '@/lib/supabase';
import { useToggleFollow } from '@/hooks/useToggleFollow';
import { useSessionContext } from '@/providers/SessionProvider';
import type { Tables, Views } from '@/types/supabase';

export default function CompetitionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const competitionId = Array.isArray(id) ? id[0] : id;
  const { activePerson } = useSessionContext();
  const toggleFollow = useToggleFollow(activePerson?.id);

  const competitionQuery = useQuery({
    queryKey: ['competition', competitionId, 'detail'],
    enabled: Boolean(competitionId),
    queryFn: async () => {
      const { data, error } = await supabase.from('competitions').select('*').eq('id', competitionId).maybeSingle();
      if (error) throw error;
      return data as Tables<'competitions'> | null;
    },
  });

  const competition = competitionQuery.data;

  const managingOrgQuery = useQuery({
    queryKey: ['organization', competition?.managing_org_id, 'competition-detail'],
    enabled: Boolean(competition?.managing_org_id),
    queryFn: async () => {
      const { data, error } = await supabase.from('organizations').select('*').eq('id', competition!.managing_org_id).maybeSingle();
      if (error) throw error;
      return data as Tables<'organizations'> | null;
    },
  });

  const standingsQuery = useQuery({
    queryKey: ['competition-standings', competitionId, 'detail'],
    enabled: Boolean(competitionId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_competition_standings')
        .select('*')
        .eq('competition_id', competitionId)
        .order('standing_position', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Views<'v_competition_standings'>[];
    },
  });

  const fixturesQuery = useQuery({
    queryKey: ['competition-fixtures', competitionId],
    enabled: Boolean(competitionId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_public_fixtures')
        .select('*')
        .eq('competition_id', competitionId)
        .order('kickoff_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Views<'v_public_fixtures'>[];
    },
  });

  const followsQuery = useQuery({
    queryKey: ['follows', activePerson?.id, 'competition-detail'],
    enabled: Boolean(activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('follows')
        .select('*')
        .eq('person_id', activePerson!.id)
        .eq('target_type', 'competition')
        .eq('target_id', competitionId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const upcomingCount = useMemo(
    () => (fixturesQuery.data ?? []).filter((fixture) => new Date(fixture.kickoff_at).getTime() >= Date.now()).length,
    [fixturesQuery.data],
  );
  const isFollowing = Boolean(followsQuery.data?.length);

  if (competitionQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading competition…" />
      </Screen>
    );
  }

  if (!competition) {
    return (
      <Screen>
        <EmptyState title="Competition not found" body="The competition may be private, or it may not be part of the seeded dataset." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Competition</Caption>
        <Heading>{competition.name}</Heading>
        <Body>{managingOrgQuery.data?.name ?? 'Football body managed competition'}</Body>
        <View style={styles.badgeRow}>
          <Badge label={competition.competition_type} tone="primary" />
          <Badge label={competition.status} tone="neutral" />
          <Badge label={`${upcomingCount} upcoming`} tone="success" />
        </View>
      </ScreenSection>

      <Card>
        <Title>Supporter and operations surface</Title>
        <Body>
          This screen reuses the same public fixtures and standings views that a future web/admin client can consume, while team-sheet and review operations remain separately scoped.
        </Body>
        <Button
          label={isFollowing ? 'Following competition' : 'Follow competition'}
          variant={isFollowing ? 'secondary' : 'primary'}
          loading={toggleFollow.isPending}
          onPress={() =>
            toggleFollow.mutate({
              targetType: 'competition',
              targetId: competitionId,
              isFollowing,
            })
          }
        />
      </Card>

      <ScreenSection>
        <Title>Ladder</Title>
        {(standingsQuery.data ?? []).length ? (
          (standingsQuery.data ?? []).map((row) => (
            <PressableCard key={`${row.competition_id}-${row.team_id}`} onPress={() => router.push(`/teams/${row.team_id}`)}>
              <View style={styles.tableRow}>
                <View style={styles.positionCol}>
                  <Badge label={`#${row.standing_position}`} tone="primary" />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Title>{row.team_name}</Title>
                  <Caption>
                    P {row.played} · W {row.wins} · D {row.draws} · L {row.losses}
                  </Caption>
                </View>
                <View style={styles.pointsCol}>
                  <Title>{row.points}</Title>
                  <Caption>pts</Caption>
                </View>
              </View>
            </PressableCard>
          ))
        ) : (
          <EmptyState title="No official standings yet" body="Standings are derived once official results exist for completed or locked fixtures." />
        )}
      </ScreenSection>

      <ScreenSection>
        <Title>Fixtures and results</Title>
        {(fixturesQuery.data ?? []).length ? (
          (fixturesQuery.data ?? []).map((fixture) => <FixtureListCard key={fixture.id} fixture={fixture} />)
        ) : (
          <EmptyState title="No fixtures published" body="Published fixtures for this competition will appear here once they are visible through the public fixture view." />
        )}
      </ScreenSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  positionCol: {
    width: 52,
  },
  pointsCol: {
    alignItems: 'flex-end',
  },
});
