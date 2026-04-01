import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useSubmitResultSummary() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fixtureId,
      submittedByPersonId,
      homeScore,
      awayScore,
    }: {
      fixtureId: string;
      submittedByPersonId: string;
      homeScore: number;
      awayScore: number;
    }) => {
      const now = new Date().toISOString();

      const result = await supabase.from('fixture_result_summaries').upsert(
        {
          fixture_id: fixtureId,
          home_score: homeScore,
          away_score: awayScore,
          status: 'official',
          review_state: 'not_required',
          submitted_by_person_id: submittedByPersonId,
          source_system: 'app',
          decided_at: now,
          published_at: now,
        },
        { onConflict: 'fixture_id' },
      );

      if (result.error) throw result.error;

      const fixtureUpdate = await supabase
        .from('fixtures')
        .update({ lifecycle_status: 'official' })
        .eq('id', fixtureId);
      if (fixtureUpdate.error) throw fixtureUpdate.error;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['fixture-match-centre', variables.fixtureId] }),
        queryClient.invalidateQueries({ queryKey: ['public-fixtures'] }),
        queryClient.invalidateQueries({ queryKey: ['competition-standings'] }),
      ]);
    },
  });
}
