import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type MatchSheetSelection = {
  personId: string;
  displayName: string;
  teamMembershipId: string;
  entryType: 'player' | 'coach' | 'manager' | 'official';
  roleLabel: string;
  jerseyNumber?: number | null;
  lineupStatus: 'starting' | 'bench' | 'withdrawn';
  isCaptain?: boolean;
  isGoalkeeper?: boolean;
};

export function useSaveMatchSheet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fixtureId,
      teamId,
      existingSheetId,
      submittedByPersonId,
      selections,
    }: {
      fixtureId: string;
      teamId: string;
      existingSheetId?: string | null;
      submittedByPersonId: string;
      selections: MatchSheetSelection[];
    }) => {
      let matchSheetId = existingSheetId ?? null;

      if (!matchSheetId) {
        const { data, error } = await supabase
          .from('match_sheets')
          .insert({
            fixture_id: fixtureId,
            team_id: teamId,
            status: 'submitted',
            submitted_at: new Date().toISOString(),
            submitted_by_person_id: submittedByPersonId,
            source_system: 'app',
          })
          .select('id')
          .single();

        if (error) throw error;
        matchSheetId = data.id;
      } else {
        const { error } = await supabase
          .from('match_sheets')
          .update({
            status: 'submitted',
            submitted_at: new Date().toISOString(),
            submitted_by_person_id: submittedByPersonId,
          })
          .eq('id', matchSheetId);

        if (error) throw error;

        const deleteResult = await supabase
          .from('match_sheet_entries')
          .delete()
          .eq('match_sheet_id', matchSheetId);
        if (deleteResult.error) throw deleteResult.error;
      }

      if (!matchSheetId) {
        throw new Error('Unable to resolve match sheet id.');
      }

      if (selections.length) {
        const { error } = await supabase.from('match_sheet_entries').insert(
          selections.map((selection) => ({
            match_sheet_id: matchSheetId,
            team_id: teamId,
            entry_type: selection.entryType,
            team_membership_id: selection.teamMembershipId,
            person_id: selection.personId,
            display_name: selection.displayName,
            role_label: selection.roleLabel,
            jersey_number: selection.jerseyNumber ?? null,
            lineup_status: selection.lineupStatus,
            is_captain: selection.isCaptain ?? false,
            is_goalkeeper: selection.isGoalkeeper ?? false,
            created_by_person_id: submittedByPersonId,
          })),
        );
        if (error) throw error;
      }
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['fixture-match-centre', variables.fixtureId] }),
        queryClient.invalidateQueries({ queryKey: ['match-sheet', variables.fixtureId, variables.teamId] }),
      ]);
    },
  });
}
