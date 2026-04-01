import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useUpsertAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      fixtureId,
      teamId,
      personId,
      status,
      note,
    }: {
      id?: string | null;
      fixtureId: string;
      teamId: string;
      personId: string;
      status: 'unknown' | 'available' | 'unavailable' | 'late' | 'injured';
      note?: string | null;
    }) => {
      const payload = {
        id: id ?? undefined,
        fixture_id: fixtureId,
        team_id: teamId,
        person_id: personId,
        status,
        note: note ?? null,
        responded_by_person_id: personId,
        responded_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('player_availability').upsert(payload, { onConflict: 'fixture_id,team_id,person_id' });
      if (error) throw error;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['fixture-match-centre', variables.fixtureId] }),
        queryClient.invalidateQueries({ queryKey: ['player-availability', variables.fixtureId, variables.personId] }),
      ]);
    },
  });
}
