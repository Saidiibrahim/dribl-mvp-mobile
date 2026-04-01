import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { supabase } from '@/lib/supabase';
import { useSessionContext } from '@/providers/SessionProvider';
import { useSaveMatchSheet } from '@/hooks/useMatchSheet';
import type { Tables, Views } from '@/types/supabase';

type LocalSelection = {
  teamMembershipId: string;
  personId: string;
  displayName: string;
  entryType: 'player' | 'coach' | 'manager' | 'official';
  roleLabel: string;
  jerseyNumber: number | null;
  lineupStatus: 'starting' | 'bench' | 'withdrawn';
  isCaptain: boolean;
  isGoalkeeper: boolean;
};

export default function MatchSheetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fixtureId = Array.isArray(id) ? id[0] : id;
  const { activePerson, preferences } = useSessionContext();
  const saveMatchSheet = useSaveMatchSheet();
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, LocalSelection>>({});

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

  const match = matchQuery.data;

  useEffect(() => {
    if (!match || selectedTeamId) return;

    const manageable = [
      match.can_manage_home_sheet ? match.home_team_id : null,
      match.can_manage_away_sheet ? match.away_team_id : null,
    ].filter(Boolean) as string[];

    if (preferences?.active_team_id && manageable.includes(preferences.active_team_id)) {
      setSelectedTeamId(preferences.active_team_id);
    } else {
      setSelectedTeamId(manageable[0] ?? null);
    }
  }, [match, preferences?.active_team_id, selectedTeamId]);

  const rosterQuery = useQuery({
    queryKey: ['team-roster', selectedTeamId],
    enabled: Boolean(selectedTeamId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_team_roster')
        .select('*')
        .eq('team_id', selectedTeamId!);
      if (error) throw error;
      return (data ?? []) as Views<'v_team_roster'>[];
    },
  });

  const matchSheetQuery = useQuery({
    queryKey: ['match-sheet', fixtureId, selectedTeamId],
    enabled: Boolean(fixtureId && selectedTeamId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('match_sheets')
        .select('*')
        .eq('fixture_id', fixtureId)
        .eq('team_id', selectedTeamId!)
        .maybeSingle();
      if (error) throw error;
      return data as Tables<'match_sheets'> | null;
    },
  });

  const entriesQuery = useQuery({
    queryKey: ['match-sheet-entries', matchSheetQuery.data?.id],
    enabled: Boolean(matchSheetQuery.data?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('match_sheet_entries')
        .select('*')
        .eq('match_sheet_id', matchSheetQuery.data!.id);
      if (error) throw error;
      return (data ?? []) as Tables<'match_sheet_entries'>[];
    },
  });

  useEffect(() => {
    const roster = rosterQuery.data ?? [];
    if (!roster.length) return;

    const existing = new Map((entriesQuery.data ?? []).map((entry) => [entry.team_membership_id, entry]));
    const nextSelections: Record<string, LocalSelection> = {};

    roster.forEach((member) => {
      const existingEntry = existing.get(member.team_membership_id);
      const entryType = member.team_role === 'player' ? 'player' : member.team_role === 'coach' ? 'coach' : member.team_role === 'manager' ? 'manager' : 'official';
      nextSelections[member.team_membership_id] = {
        teamMembershipId: member.team_membership_id,
        personId: member.person_id,
        displayName: member.display_name,
        entryType,
        roleLabel: member.team_role,
        jerseyNumber: member.squad_number,
        lineupStatus: (existingEntry?.lineup_status as LocalSelection['lineupStatus']) ?? (member.team_role === 'player' ? 'withdrawn' : 'bench'),
        isCaptain: existingEntry?.is_captain ?? false,
        isGoalkeeper: existingEntry?.is_goalkeeper ?? false,
      };
    });

    setSelections(nextSelections);
  }, [entriesQuery.data, rosterQuery.data]);

  const orderedSelections = useMemo(() => Object.values(selections).sort((a, b) => {
    const aStatus = a.lineupStatus === 'starting' ? 0 : a.lineupStatus === 'bench' ? 1 : 2;
    const bStatus = b.lineupStatus === 'starting' ? 0 : b.lineupStatus === 'bench' ? 1 : 2;
    return aStatus - bStatus || (a.jerseyNumber ?? 999) - (b.jerseyNumber ?? 999) || a.displayName.localeCompare(b.displayName);
  }), [selections]);

  const selectedTeamName = useMemo(() => {
    if (!match || !selectedTeamId) return null;
    if (selectedTeamId === match.home_team_id) return match.home_team_name;
    if (selectedTeamId === match.away_team_id) return match.away_team_name;
    return null;
  }, [match, selectedTeamId]);

  if (matchQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading match sheet…" />
      </Screen>
    );
  }

  if (!match || (!match.can_manage_home_sheet && !match.can_manage_away_sheet)) {
    return (
      <Screen>
        <EmptyState title="No match-sheet access" body="This fixture is visible to you, but the current role context cannot manage either team sheet." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Match sheet workflow</Caption>
        <Heading>{match.home_team_name} vs {match.away_team_name}</Heading>
        <Body>Draft, submit, and revise the team sheet for the authorised side. Guest and borrowed-player architecture exists in the schema but is intentionally lightweight in this MVP UI.</Body>
      </ScreenSection>

      <Card>
        <Title>Select team context</Title>
        <View style={styles.teamRow}>
          {match.can_manage_home_sheet ? (
            <Button
              label={match.home_team_name}
              variant={selectedTeamId === match.home_team_id ? 'secondary' : 'ghost'}
              onPress={() => setSelectedTeamId(match.home_team_id)}
            />
          ) : null}
          {match.can_manage_away_sheet ? (
            <Button
              label={match.away_team_name}
              variant={selectedTeamId === match.away_team_id ? 'secondary' : 'ghost'}
              onPress={() => setSelectedTeamId(match.away_team_id)}
            />
          ) : null}
        </View>
        {matchSheetQuery.data?.status ? <Badge label={`Current status: ${matchSheetQuery.data.status}`} tone="primary" /> : null}
      </Card>

      {rosterQuery.isLoading ? (
        <LoadingState label="Loading eligible roster…" />
      ) : orderedSelections.length ? (
        <ScreenSection>
          <Title>{selectedTeamName}</Title>
          {orderedSelections.map((selection) => (
            <Card key={selection.teamMembershipId}>
              <View style={styles.playerRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Title>{selection.displayName}</Title>
                  <Caption>{selection.roleLabel} {selection.jerseyNumber ? `· #${selection.jerseyNumber}` : ''}</Caption>
                </View>
                {selection.isCaptain ? <Badge label="Captain" tone="success" /> : null}
              </View>
              <View style={styles.statusRow}>
                {(['starting', 'bench', 'withdrawn'] as const).map((status) => (
                  <Pressable
                    key={status}
                    onPress={() =>
                      setSelections((current) => ({
                        ...current,
                        [selection.teamMembershipId]: {
                          ...current[selection.teamMembershipId],
                          lineupStatus: status,
                          isCaptain: status === 'withdrawn' ? false : current[selection.teamMembershipId].isCaptain,
                        },
                      }))
                    }
                  >
                    <Badge label={status} tone={selection.lineupStatus === status ? 'primary' : 'neutral'} />
                  </Pressable>
                ))}
              </View>
              {selection.entryType === 'player' ? (
                <View style={styles.toggleRow}>
                  <Button
                    label={selection.isCaptain ? 'Captain' : 'Make captain'}
                    variant={selection.isCaptain ? 'secondary' : 'ghost'}
                    onPress={() =>
                      setSelections((current) => {
                        const next = { ...current };
                        Object.keys(next).forEach((key) => {
                          if (next[key].entryType === 'player') {
                            next[key] = { ...next[key], isCaptain: key === selection.teamMembershipId ? !selection.isCaptain : false };
                          }
                        });
                        return next;
                      })
                    }
                  />
                  <Button
                    label={selection.isGoalkeeper ? 'Goalkeeper' : 'Mark GK'}
                    variant={selection.isGoalkeeper ? 'secondary' : 'ghost'}
                    onPress={() =>
                      setSelections((current) => ({
                        ...current,
                        [selection.teamMembershipId]: {
                          ...current[selection.teamMembershipId],
                          isGoalkeeper: !selection.isGoalkeeper,
                        },
                      }))
                    }
                  />
                </View>
              ) : null}
            </Card>
          ))}
        </ScreenSection>
      ) : (
        <EmptyState title="No roster visible" body="Either no eligible roster exists yet, or your role context cannot see the underlying team membership rows." />
      )}

      <Card>
        <Title>Submit team sheet</Title>
        <Body>Submitting here replaces the current MVP match-sheet entries for this team with the selected lineup state.</Body>
        <Button
          label="Save and submit"
          loading={saveMatchSheet.isPending}
          onPress={() =>
            activePerson &&
            selectedTeamId &&
            saveMatchSheet.mutate({
              fixtureId,
              teamId: selectedTeamId,
              existingSheetId: matchSheetQuery.data?.id,
              submittedByPersonId: activePerson.id,
              selections: Object.values(selections)
                .filter((selection) => selection.lineupStatus !== 'withdrawn')
                .map((selection) => ({
                  teamMembershipId: selection.teamMembershipId,
                  personId: selection.personId,
                  displayName: selection.displayName,
                  entryType: selection.entryType,
                  roleLabel: selection.roleLabel,
                  jerseyNumber: selection.jerseyNumber,
                  lineupStatus: selection.lineupStatus,
                  isCaptain: selection.isCaptain,
                  isGoalkeeper: selection.isGoalkeeper,
                })),
            })
          }
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  teamRow: {
    gap: 8,
  },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  toggleRow: {
    gap: 8,
  },
});
