import React, { useMemo } from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { FixtureListCard } from '@/components/FixtureListCard';
import { RolePicker } from '@/components/RolePicker';
import { formatDateTime, formatRole } from '@/lib/format';
import { roleHomeCopy } from '@/lib/roles';
import { supabase } from '@/lib/supabase';
import { useEffectiveRole } from '@/hooks/useRole';
import { useSessionContext } from '@/providers/SessionProvider';
import type { Views } from '@/types/supabase';

export default function HomeTab() {
  const { activePerson, activeRoleContext, preferences, roleContexts, setActiveRoleContext, user } = useSessionContext();
  const effectiveRole = useEffectiveRole();
  const homeCopy = roleHomeCopy[effectiveRole];

  const fixturesQuery = useQuery({
    queryKey: ['public-fixtures', 'home', preferences?.active_team_id],
    queryFn: async () => {
      let query = supabase.from('v_public_fixtures').select('*').order('kickoff_at', { ascending: true }).limit(8);

      if (preferences?.active_team_id) {
        query = query.or(`home_team_id.eq.${preferences.active_team_id},away_team_id.eq.${preferences.active_team_id}`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Views<'v_public_fixtures'>[];
    },
  });

  const assignmentsQuery = useQuery({
    queryKey: ['my-referee-assignments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_my_referee_assignments')
        .select('*')
        .order('kickoff_at', { ascending: true })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as Views<'v_my_referee_assignments'>[];
    },
  });

  const reviewQuery = useQuery({
    queryKey: ['review-queue', 'home'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_review_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(4);
      if (error) throw error;
      return (data ?? []) as Views<'v_review_queue'>[];
    },
  });

  const notificationsQuery = useQuery({
    queryKey: ['notification-queue', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_queue')
        .select('*')
        .eq('recipient_auth_user_id', user!.id)
        .order('queued_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });

  const focusedFixtures = useMemo(() => {
    const rows = fixturesQuery.data ?? [];
    if (preferences?.active_team_id) return rows;
    const followed = rows.filter((fixture) => fixture.is_followed_by_me);
    return followed.length ? followed : rows;
  }, [fixturesQuery.data, preferences?.active_team_id]);

  const loading = fixturesQuery.isLoading || assignmentsQuery.isLoading || reviewQuery.isLoading;

  if (loading && !fixturesQuery.data) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Building your dashboard…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Active context</Caption>
        <Heading>{activePerson?.display_name ?? 'Welcome back'}</Heading>
        <Body>{homeCopy.subtitle}</Body>
        <View style={styles.headerRow}>
          <Badge label={formatRole(effectiveRole)} tone="primary" />
          {activeRoleContext?.organization_name ? <Badge label={activeRoleContext.organization_name} tone="neutral" /> : null}
          {activeRoleContext?.team_name ? <Badge label={activeRoleContext.team_name} tone="success" /> : null}
        </View>
      </ScreenSection>

      <Card>
        <Title>{homeCopy.title}</Title>
        <Caption>
          RLS still uses your real memberships and assignments underneath, even if you switch the active dashboard context.
        </Caption>
        <View style={styles.actionRow}>
          <Button label="Browse matches" variant="secondary" onPress={() => router.push('/matches')} />
          <Button label="Profile & roles" variant="ghost" onPress={() => router.push('/profile')} />
        </View>
      </Card>

      {roleContexts.length ? (
        <Card>
          <Title>Switch role context</Title>
          <RolePicker
            items={roleContexts}
            activeId={activeRoleContext?.role_assignment_id}
            onSelect={(item) => void setActiveRoleContext(item)}
          />
        </Card>
      ) : null}

      <ScreenSection>
        <Title>{preferences?.active_team_id ? 'Team fixtures' : 'Followed or upcoming fixtures'}</Title>
        {focusedFixtures.length ? (
          focusedFixtures.map((fixture) => <FixtureListCard key={fixture.id} fixture={fixture} />)
        ) : (
          <EmptyState title="No fixtures yet" body="Once you follow a team or activate a team role, the dashboard will prioritise the right match-day context here." />
        )}
      </ScreenSection>

      {(effectiveRole === 'referee' || assignmentsQuery.data?.length) ? (
        <ScreenSection>
          <Title>Referee assignments</Title>
          {(assignmentsQuery.data ?? []).length ? (
            assignmentsQuery.data!.map((assignment) => (
              <Card key={assignment.appointment_id}>
                <View style={styles.assignmentRow}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Title>{assignment.home_team_name} vs {assignment.away_team_name}</Title>
                    <Caption>{assignment.competition_name}</Caption>
                    <Body>{formatDateTime(assignment.kickoff_at)}</Body>
                    {assignment.venue_name ? <Caption>{assignment.venue_name}</Caption> : null}
                  </View>
                  <View style={styles.metaColumn}>
                    <Badge label={assignment.status} tone="primary" />
                    <Badge label={assignment.payment_status} tone="neutral" />
                  </View>
                </View>
                <Button label="Open fixture" variant="secondary" onPress={() => router.push(`/fixtures/${assignment.fixture_id}`)} />
              </Card>
            ))
          ) : (
            <EmptyState title="No referee appointments" body="Assigned fixtures will appear here once an appointment exists for your linked referee profile." />
          )}
        </ScreenSection>
      ) : null}

      {(effectiveRole === 'competition_admin' || effectiveRole === 'association_admin' || reviewQuery.data?.length) ? (
        <ScreenSection>
          <Title>Review queue</Title>
          {(reviewQuery.data ?? []).length ? (
            reviewQuery.data!.map((flag) => (
              <Card key={flag.review_flag_id}>
                <View style={styles.assignmentRow}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Title>{flag.title}</Title>
                    <Caption>{flag.competition_name}</Caption>
                    <Body>{flag.home_team_name} vs {flag.away_team_name}</Body>
                    {flag.detail ? <Caption>{flag.detail}</Caption> : null}
                  </View>
                  <Badge label={flag.review_state} tone="warning" />
                </View>
                <Button label="Open review" variant="secondary" onPress={() => router.push(`/review/${flag.review_flag_id}`)} />
              </Card>
            ))
          ) : (
            <EmptyState title="Nothing to review" body="Conflicts from RefWatch or manual amendments will surface here when they need admin intervention." />
          )}
        </ScreenSection>
      ) : null}

      <ScreenSection>
        <Title>Recent notifications</Title>
        {(notificationsQuery.data ?? []).length ? (
          notificationsQuery.data!.map((notification) => (
            <Card key={notification.id}>
              <Caption>{notification.topic}</Caption>
              <Title>{notification.title}</Title>
              <Body>{notification.body}</Body>
              <Caption>{formatDateTime(notification.queued_at)}</Caption>
            </Card>
          ))
        ) : (
          <EmptyState title="No notifications yet" body="Official result publications, review flags, and assignment nudges will queue here in the MVP." />
        )}
      </ScreenSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionRow: {
    gap: 10,
  },
  assignmentRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  metaColumn: {
    alignItems: 'flex-end',
    gap: 8,
  },
});
