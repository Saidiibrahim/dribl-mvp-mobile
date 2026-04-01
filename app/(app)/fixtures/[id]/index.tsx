import React, { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { LoadingState } from '@/components/ui/LoadingState';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { supabase } from '@/lib/supabase';
import { formatDateTime, formatRole } from '@/lib/format';
import { useSessionContext } from '@/providers/SessionProvider';
import { useEffectiveRole } from '@/hooks/useRole';
import { useUpsertAvailability } from '@/hooks/useAvailability';
import { useSubmitResultSummary } from '@/hooks/useResultSubmission';
import type { Tables, Views } from '@/types/supabase';

export default function FixtureDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fixtureId = Array.isArray(id) ? id[0] : id;
  const { activePerson, preferences } = useSessionContext();
  const queryClient = useQueryClient();
  const effectiveRole = useEffectiveRole();
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportBody, setReportBody] = useState('');

  const matchQuery = useQuery({
    queryKey: ['fixture-match-centre', fixtureId],
    enabled: Boolean(fixtureId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_fixture_match_centre')
        .select('*')
        .eq('fixture_id', fixtureId)
        .maybeSingle();
      if (error) throw error;
      return data as Views<'v_fixture_match_centre'> | null;
    },
  });

  const membershipQuery = useQuery({
    queryKey: ['active-person-memberships', activePerson?.id],
    enabled: Boolean(activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_memberships')
        .select('*')
        .eq('person_id', activePerson!.id)
        .eq('status', 'active');
      if (error) throw error;
      return (data ?? []) as Tables<'team_memberships'>[];
    },
  });

  const appointmentQuery = useQuery({
    queryKey: ['fixture-appointments-direct', fixtureId],
    enabled: Boolean(fixtureId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fixture_official_appointments')
        .select('*')
        .eq('fixture_id', fixtureId);
      if (error) throw error;
      return (data ?? []) as Tables<'fixture_official_appointments'>[];
    },
  });

  const availabilityQuery = useQuery({
    queryKey: ['player-availability', fixtureId, activePerson?.id],
    enabled: Boolean(fixtureId && activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('player_availability')
        .select('*')
        .eq('fixture_id', fixtureId)
        .eq('person_id', activePerson!.id)
        .maybeSingle();
      if (error) throw error;
      return data as Tables<'player_availability'> | null;
    },
  });

  const reportsQuery = useQuery({
    queryKey: ['match-reports', fixtureId],
    enabled: Boolean(fixtureId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('match_reports')
        .select('*')
        .eq('fixture_id', fixtureId)
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return (data ?? []) as Tables<'match_reports'>[];
    },
  });

  const availabilityMutation = useUpsertAvailability();
  const submitResult = useSubmitResultSummary();
  const reportMutation = useMutation({
    mutationFn: async () => {
      if (!fixtureId || !activePerson) throw new Error('Missing fixture context.');
      const { error } = await supabase.from('match_reports').insert({
        fixture_id: fixtureId,
        report_type: effectiveRole === 'referee' ? 'match' : 'dispute',
        status: 'submitted',
        visibility: 'restricted',
        title: reportTitle,
        body: reportBody,
        submitted_by_person_id: activePerson.id,
        source_system: 'app',
        submitted_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setReportTitle('');
      setReportBody('');
      await queryClient.invalidateQueries({ queryKey: ['match-reports', fixtureId] });
    },
  });

  const match = matchQuery.data;

  const involvedTeamId = useMemo(() => {
    if (!match || !activePerson) return null;
    if (preferences?.active_team_id && [match.home_team_id, match.away_team_id].includes(preferences.active_team_id)) {
      return preferences.active_team_id;
    }
    const membership = (membershipQuery.data ?? []).find((row) => [match.home_team_id, match.away_team_id].includes(row.team_id));
    return membership?.team_id ?? null;
  }, [activePerson, match, membershipQuery.data, preferences?.active_team_id]);

  const lineupHome = ((match?.home_lineup as unknown as Record<string, unknown>[]) ?? []).filter(Boolean);
  const lineupAway = ((match?.away_lineup as unknown as Record<string, unknown>[]) ?? []).filter(Boolean);
  const events = ((match?.events as unknown as Record<string, unknown>[]) ?? []).filter(Boolean);
  const appointments = ((match?.appointments as unknown as Record<string, unknown>[]) ?? []).filter(Boolean);

  if (matchQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading match centre…" />
      </Screen>
    );
  }

  if (!match) {
    return (
      <Screen>
        <EmptyState title="Fixture not found" body="The fixture may be private, outside your role scope, or missing from the seed data." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>{match.competition_name}</Caption>
        <Heading>{match.home_team_name}</Heading>
        <Heading style={{ fontSize: 22 }}>vs {match.away_team_name}</Heading>
        <Body>{match.round_label} · {formatDateTime(match.kickoff_at)}</Body>
        {match.venue_name ? <Caption>{match.venue_name}</Caption> : null}
        <View style={styles.badges}>
          <Badge label={match.lifecycle_status.replace('_', ' ')} tone="primary" />
          {match.result_status ? <Badge label={match.result_status} tone="success" /> : null}
          {match.result_review_state ? <Badge label={match.result_review_state} tone="warning" /> : null}
        </View>
      </ScreenSection>

      <Card>
        <Title>Official score</Title>
        <View style={styles.scoreRow}>
          <View style={styles.scoreBox}>
            <Title>{match.home_team_name}</Title>
            <Heading>{match.home_score ?? '—'}</Heading>
          </View>
          <View style={styles.scoreBox}>
            <Title>{match.away_team_name}</Title>
            <Heading>{match.away_score ?? '—'}</Heading>
          </View>
        </View>
      </Card>

      {(match.can_manage_home_sheet || match.can_manage_away_sheet) ? (
        <Card>
          <Title>Team official actions</Title>
          <Body>Prepare or revise the digital match sheet for the team context you control.</Body>
          <Button label="Open match sheet" variant="secondary" onPress={() => router.push(`/fixtures/${fixtureId}/sheet`)} />
        </Card>
      ) : null}

      {involvedTeamId ? (
        <Card>
          <Title>Your availability</Title>
          <Body>
            {availabilityQuery.data?.status
              ? `Current response: ${availabilityQuery.data.status}`
              : 'No response recorded yet for this fixture.'}
          </Body>
          <View style={styles.actionWrap}>
            {(['available', 'unavailable', 'late', 'injured'] as const).map((status) => (
              <Button
                key={status}
                label={status}
                variant={availabilityQuery.data?.status === status ? 'secondary' : 'ghost'}
                onPress={() =>
                  activePerson &&
                  availabilityMutation.mutate({
                    id: availabilityQuery.data?.id,
                    fixtureId,
                    teamId: involvedTeamId,
                    personId: activePerson.id,
                    status,
                  })
                }
              />
            ))}
          </View>
        </Card>
      ) : null}

      {match.can_submit_result ? (
        <Card>
          <Title>Official result submission</Title>
          <Body>This route stays in the mobile app for fallback/admin workflows even though full live referee control belongs in RefWatch.</Body>
          <View style={styles.scoreInputRow}>
            <Input label={match.home_team_name} value={homeScore} onChangeText={setHomeScore} keyboardType="numeric" />
            <Input label={match.away_team_name} value={awayScore} onChangeText={setAwayScore} keyboardType="numeric" />
          </View>
          <Button
            label="Publish official result"
            loading={submitResult.isPending}
            onPress={() =>
              activePerson &&
              submitResult.mutate({
                fixtureId,
                submittedByPersonId: activePerson.id,
                homeScore: Number(homeScore || 0),
                awayScore: Number(awayScore || 0),
              })
            }
          />
        </Card>
      ) : null}

      <ScreenSection>
        <Title>Lineups</Title>
        <Card>
          <Title>{match.home_team_name}</Title>
          {lineupHome.length ? lineupHome.map((entry) => (
            <View key={String(entry.id)} style={styles.lineItem}>
              <Body>{String(entry.display_name)}</Body>
              <Caption>{String(entry.lineup_status)} {entry.jersey_number ? `#${entry.jersey_number}` : ''}</Caption>
            </View>
          )) : <Caption>No published lineup yet.</Caption>}
        </Card>
        <Card>
          <Title>{match.away_team_name}</Title>
          {lineupAway.length ? lineupAway.map((entry) => (
            <View key={String(entry.id)} style={styles.lineItem}>
              <Body>{String(entry.display_name)}</Body>
              <Caption>{String(entry.lineup_status)} {entry.jersey_number ? `#${entry.jersey_number}` : ''}</Caption>
            </View>
          )) : <Caption>No published lineup yet.</Caption>}
        </Card>
      </ScreenSection>

      <ScreenSection>
        <Title>Officials</Title>
        {appointments.length ? appointments.map((appointment) => (
          <Card key={String(appointment.id)}>
            <Title>{String(appointment.display_name)}</Title>
            <Body>{formatRole(String(appointment.official_role))}</Body>
            <Badge label={String(appointment.status)} tone="primary" />
          </Card>
        )) : <EmptyState title="No appointments visible" body="Appointments become visible here when the fixture has official allocations or fallback records." />}
      </ScreenSection>

      <ScreenSection>
        <Title>Match events</Title>
        {events.length ? events.map((event) => (
          <Card key={String(event.id)}>
            <View style={styles.rowBetween}>
              <Title>{String(event.event_type).replace('_', ' ')}</Title>
              <Badge label={event.match_minute ? `${event.match_minute}'` : String(event.period_key)} tone="neutral" />
            </View>
            <Caption>{formatDateTime(String(event.occurred_at))}</Caption>
          </Card>
        )) : <EmptyState title="No event log yet" body="Event-level detail is optional in the fallback app workflow, but first-class in the RefWatch ingestion path." />}
      </ScreenSection>

      <Card>
        <Title>{effectiveRole === 'referee' ? 'Referee report' : 'Match report or dispute'}</Title>
        <Input label="Title" value={reportTitle} onChangeText={setReportTitle} placeholder="General match report" />
        <Input
          label="Body"
          value={reportBody}
          onChangeText={setReportBody}
          placeholder="Enter the official notes or dispute context"
          multiline
          style={{ minHeight: 110, textAlignVertical: 'top', paddingTop: 14 }}
        />
        <Button label="Submit report" loading={reportMutation.isPending} onPress={() => reportMutation.mutate()} />
      </Card>

      <ScreenSection>
        <Title>Recent reports</Title>
        {(reportsQuery.data ?? []).length ? (
          reportsQuery.data!.map((report) => (
            <Card key={report.id}>
              <Badge label={report.report_type} tone="warning" />
              <Title>{report.title}</Title>
              <Body>{report.body}</Body>
              <Caption>{report.status} · {report.submitted_at ? formatDateTime(report.submitted_at) : 'Draft'}</Caption>
            </Card>
          ))
        ) : (
          <EmptyState title="No reports yet" body="Referee-originated reports and club-side disputes will appear here when they are submitted." />
        )}
      </ScreenSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  scoreRow: {
    flexDirection: 'row',
    gap: 12,
  },
  scoreBox: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#f7f9fc',
    gap: 8,
  },
  actionWrap: {
    gap: 8,
  },
  scoreInputRow: {
    gap: 8,
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    alignItems: 'center',
  },
});
