import React, { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export default function TeamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const teamId = Array.isArray(id) ? id[0] : id;
  const { user, activePerson, preferences, activeRoleContext, refreshAccount } = useSessionContext();
  const queryClient = useQueryClient();
  const toggleFollow = useToggleFollow(activePerson?.id);

  const teamQuery = useQuery({
    queryKey: ['team', teamId],
    enabled: Boolean(teamId),
    queryFn: async () => {
      const { data, error } = await supabase.from('teams').select('*').eq('id', teamId).maybeSingle();
      if (error) throw error;
      return data as Tables<'teams'> | null;
    },
  });

  const team = teamQuery.data;

  const clubQuery = useQuery({
    queryKey: ['organization', team?.club_org_id],
    enabled: Boolean(team?.club_org_id),
    queryFn: async () => {
      const { data, error } = await supabase.from('organizations').select('*').eq('id', team!.club_org_id).maybeSingle();
      if (error) throw error;
      return data as Tables<'organizations'> | null;
    },
  });

  const competitionQuery = useQuery({
    queryKey: ['competition', team?.competition_id],
    enabled: Boolean(team?.competition_id),
    queryFn: async () => {
      const { data, error } = await supabase.from('competitions').select('*').eq('id', team!.competition_id!).maybeSingle();
      if (error) throw error;
      return data as Tables<'competitions'> | null;
    },
  });

  const fixturesQuery = useQuery({
    queryKey: ['team-fixtures', teamId],
    enabled: Boolean(teamId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_public_fixtures')
        .select('*')
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .order('kickoff_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Views<'v_public_fixtures'>[];
    },
  });

  const rosterQuery = useQuery({
    queryKey: ['team-roster', teamId, 'detail'],
    enabled: Boolean(teamId),
    queryFn: async () => {
      const { data, error } = await supabase.from('v_team_roster').select('*').eq('team_id', teamId).order('team_role');
      if (error) throw error;
      return (data ?? []) as Views<'v_team_roster'>[];
    },
  });

  const standingsQuery = useQuery({
    queryKey: ['competition-standings', team?.competition_id],
    enabled: Boolean(team?.competition_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_competition_standings')
        .select('*')
        .eq('competition_id', team!.competition_id!)
        .order('standing_position', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Views<'v_competition_standings'>[];
    },
  });

  const followsQuery = useQuery({
    queryKey: ['follows', activePerson?.id, 'team-detail'],
    enabled: Boolean(activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('follows')
        .select('*')
        .eq('person_id', activePerson!.id)
        .eq('target_type', 'team')
        .eq('target_id', teamId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const focusMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Missing account context.');
      const { error } = await supabase.from('account_preferences').upsert(
        {
          auth_user_id: user.id,
          active_person_id: activePerson?.id ?? preferences?.active_person_id ?? null,
          active_role_assignment_id: preferences?.active_role_assignment_id ?? activeRoleContext?.role_assignment_id ?? null,
          active_team_id: teamId,
          onboarding_complete: preferences?.onboarding_complete ?? true,
        },
        { onConflict: 'auth_user_id' },
      );
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        refreshAccount(),
        queryClient.invalidateQueries({ queryKey: ['public-fixtures'] }),
      ]);
    },
  });

  const standingRow = useMemo(
    () => (standingsQuery.data ?? []).find((row) => row.team_id === teamId) ?? null,
    [standingsQuery.data, teamId],
  );
  const isFollowing = Boolean(followsQuery.data?.length);
  const isFocused = preferences?.active_team_id === teamId;
  const upcomingFixtures = useMemo(
    () => (fixturesQuery.data ?? []).filter((fixture) => new Date(fixture.kickoff_at).getTime() >= Date.now()),
    [fixturesQuery.data],
  );

  if (teamQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading team context…" />
      </Screen>
    );
  }

  if (!team) {
    return (
      <Screen>
        <EmptyState title="Team not found" body="This team is either private or missing from the local seed data." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Team profile</Caption>
        <Heading>{team.name}</Heading>
        <Body>
          {clubQuery.data?.name ?? 'Club'}
          {competitionQuery.data?.name ? ` · ${competitionQuery.data.name}` : ''}
        </Body>
        <View style={styles.badgeRow}>
          <Badge label={team.status} tone="primary" />
          {team.age_group ? <Badge label={team.age_group} tone="neutral" /> : null}
          {team.gender ? <Badge label={team.gender} tone="neutral" /> : null}
        </View>
      </ScreenSection>

      <Card>
        <Title>Role-aware actions</Title>
        <Body>
          Teams are not tenants in this architecture. They are shared football resources that can be followed publicly and focused privately inside a user account context.
        </Body>
        <View style={styles.actionRow}>
          <Button
            label={isFollowing ? 'Following' : 'Follow team'}
            variant={isFollowing ? 'secondary' : 'primary'}
            loading={toggleFollow.isPending}
            onPress={() =>
              toggleFollow.mutate({
                targetType: 'team',
                targetId: teamId,
                isFollowing,
              })
            }
          />
          <Button
            label={isFocused ? 'Focused team' : 'Focus team'}
            variant={isFocused ? 'secondary' : 'ghost'}
            loading={focusMutation.isPending}
            onPress={() => focusMutation.mutate()}
          />
        </View>
        {competitionQuery.data ? (
          <Button label="Open competition" variant="ghost" onPress={() => router.push(`/competitions/${competitionQuery.data!.id}`)} />
        ) : null}
      </Card>

      {standingRow ? (
        <Card>
          <Title>Ladder snapshot</Title>
          <View style={styles.standingRow}>
            <Badge label={`#${standingRow.standing_position}`} tone="success" />
            <Body>{standingRow.points} pts</Body>
            <Caption>
              P {standingRow.played} · W {standingRow.wins} · D {standingRow.draws} · L {standingRow.losses} · GD {standingRow.goal_difference}
            </Caption>
          </View>
        </Card>
      ) : null}

      <ScreenSection>
        <Title>{upcomingFixtures.length ? 'Upcoming fixtures' : 'Fixtures'}</Title>
        {(fixturesQuery.data ?? []).length ? (
          (fixturesQuery.data ?? []).map((fixture) => <FixtureListCard key={fixture.id} fixture={fixture} />)
        ) : (
          <EmptyState title="No fixtures visible" body="Published fixtures for this team will appear here once they are visible through the public fixture view." />
        )}
      </ScreenSection>

      <ScreenSection>
        <Title>Registered roster</Title>
        {(rosterQuery.data ?? []).length ? (
          (rosterQuery.data ?? []).map((member) => (
            <PressableCard key={member.team_membership_id}>
              <View style={styles.rosterRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Title>{member.display_name}</Title>
                  <Caption>
                    {member.team_role}
                    {member.squad_number ? ` · #${member.squad_number}` : ''}
                  </Caption>
                </View>
                <View style={styles.badgeRow}>
                  <Badge label={member.registration_status} tone="neutral" />
                  <Badge label={member.status} tone="primary" />
                </View>
              </View>
            </PressableCard>
          ))
        ) : (
          <EmptyState title="Roster hidden or empty" body="Only teams within your view scope expose roster data through the team roster view." />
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
  actionRow: {
    gap: 10,
  },
  standingRow: {
    gap: 8,
  },
  rosterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
});
