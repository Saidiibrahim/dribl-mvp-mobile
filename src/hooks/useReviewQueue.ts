import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useResolveReviewFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ flagId, resolvedByPersonId }: { flagId: string; resolvedByPersonId: string }) => {
      const { error } = await supabase
        .from('fixture_review_flags')
        .update({
          review_state: 'resolved',
          resolved_by_person_id: resolvedByPersonId,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', flagId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['review-queue'] });
    },
  });
}
