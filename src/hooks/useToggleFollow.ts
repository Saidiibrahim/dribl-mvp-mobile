import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useToggleFollow(personId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      targetType,
      targetId,
      isFollowing,
    }: {
      targetType: 'organization' | 'competition' | 'team' | 'fixture';
      targetId: string;
      isFollowing: boolean;
    }) => {
      if (!personId) throw new Error('No active person.');

      if (isFollowing) {
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('person_id', personId)
          .eq('target_type', targetType)
          .eq('target_id', targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('follows').insert({
          person_id: personId,
          target_type: targetType,
          target_id: targetId,
        });
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['followable-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['public-fixtures'] }),
        queryClient.invalidateQueries({ queryKey: ['follows'] }),
      ]);
    },
  });
}
