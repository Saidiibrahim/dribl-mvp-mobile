import React from 'react';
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
import { supabase } from '@/lib/supabase';
import { useToggleFollow } from '@/hooks/useToggleFollow';
import { useSessionContext } from '@/providers/SessionProvider';
import type { Tables } from '@/types/supabase';

export default function OrganizationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const organizationId = Array.isArray(id) ? id[0] : id;
  const { activePerson } = useSessionContext();
  const toggleFollow = useToggleFollow(activePerson?.id);

  const organizationQuery = useQuery({
    queryKey: ['organization', organizationId, 'detail'],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data, error } = await supabase.from('organizations').select('*').eq('id', organizationId).maybeSingle();
      if (error) throw error;
      return data as Tables<'organizations'> | null;
    },
  });

  const organization = organizationQuery.data;

  const teamsQuery = useQuery({
    queryKey: ['organization-teams', organizationId],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data, error } = await supabase.from('teams').select('*').eq('club_org_id', organizationId).order('name');
      if (error) throw error;
      return (data ?? []) as Tables<'teams'>[];
    },
  });

  const competitionsQuery = useQuery({
    queryKey: ['organization-competitions', organizationId],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data, error } = await supabase.from('competitions').select('*').eq('managing_org_id', organizationId).order('name');
      if (error) throw error;
      return (data ?? []) as Tables<'competitions'>[];
    },
  });

  const followsQuery = useQuery({
    queryKey: ['follows', activePerson?.id, 'organization-detail'],
    enabled: Boolean(activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('follows')
        .select('*')
        .eq('person_id', activePerson!.id)
        .eq('target_type', 'organization')
        .eq('target_id', organizationId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const isFollowing = Boolean(followsQuery.data?.length);

  if (organizationQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading club or body profile…" />
      </Screen>
    );
  }

  if (!organization) {
    return (
      <Screen>
        <EmptyState title="Organization not found" body="The organization may be private or missing from the seeded football graph." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Organization</Caption>
        <Heading>{organization.name}</Heading>
        <Body>{organization.short_name ?? organization.org_type.replace('_', ' ')}</Body>
        <View style={styles.badgeRow}>
          <Badge label={organization.org_type} tone="primary" />
          <Badge label={organization.visibility} tone="neutral" />
          <Badge label={organization.status} tone="success" />
        </View>
      </ScreenSection>

      <Card>
        <Title>Follow this organization</Title>
        <Body>
          Organizations are modeled generically so clubs, associations, and referee branches can all be represented consistently in mobile and future web clients.
        </Body>
        <Button
          label={isFollowing ? 'Following organization' : 'Follow organization'}
          variant={isFollowing ? 'secondary' : 'primary'}
          loading={toggleFollow.isPending}
          onPress={() =>
            toggleFollow.mutate({
              targetType: 'organization',
              targetId: organizationId,
              isFollowing,
            })
          }
        />
      </Card>

      <ScreenSection>
        <Title>Teams</Title>
        {(teamsQuery.data ?? []).length ? (
          (teamsQuery.data ?? []).map((team) => (
            <PressableCard key={team.id} onPress={() => router.push(`/teams/${team.id}`)}>
              <Title>{team.name}</Title>
              <Caption>
                {team.age_group ?? 'Open age'}
                {team.gender ? ` · ${team.gender}` : ''}
              </Caption>
              <Badge label={team.status} tone="primary" />
            </PressableCard>
          ))
        ) : (
          <EmptyState title="No public teams visible" body="Teams appear here when they belong to this organization and are visible in the current role scope." />
        )}
      </ScreenSection>

      <ScreenSection>
        <Title>Managed competitions</Title>
        {(competitionsQuery.data ?? []).length ? (
          (competitionsQuery.data ?? []).map((competition) => (
            <PressableCard key={competition.id} onPress={() => router.push(`/competitions/${competition.id}`)}>
              <Title>{competition.name}</Title>
              <Caption>{competition.competition_type}</Caption>
              <Badge label={competition.status} tone="neutral" />
            </PressableCard>
          ))
        ) : (
          <EmptyState title="No managed competitions" body="This is expected for club organizations that participate in competitions rather than manage them." />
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
});
