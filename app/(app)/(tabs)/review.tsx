import React from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Body, Heading, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { PressableCard } from '@/components/ui/Card';
import { supabase } from '@/lib/supabase';
import { useEffectiveRole } from '@/hooks/useRole';
import type { Views } from '@/types/supabase';

export default function ReviewTab() {
  const effectiveRole = useEffectiveRole();
  const queueQuery = useQuery({
    queryKey: ['review-queue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_review_queue')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Views<'v_review_queue'>[];
    },
  });

  const canReview = effectiveRole === 'competition_admin' || effectiveRole === 'association_admin' || effectiveRole === 'referee_admin';

  return (
    <Screen>
      <ScreenSection>
        <Heading>Review queue</Heading>
        <Body>
          RefWatch conflicts, late amendments, and official review flags are surfaced here for the right admin contexts.
        </Body>
      </ScreenSection>

      {queueQuery.isLoading ? (
        <LoadingState label="Loading review queue…" />
      ) : queueQuery.data?.length ? (
        <ScreenSection>
          {queueQuery.data.map((flag) => (
            <PressableCard key={flag.review_flag_id} onPress={() => router.push(`/review/${flag.review_flag_id}`)}>
              <Badge label={flag.flag_type} tone="warning" />
              <Title>{flag.title}</Title>
              <Body>{flag.home_team_name} vs {flag.away_team_name}</Body>
              <Body>{flag.competition_name}</Body>
              {flag.detail ? <Body>{flag.detail}</Body> : null}
              <Badge label={flag.review_state} tone="neutral" />
            </PressableCard>
          ))}
        </ScreenSection>
      ) : canReview ? (
        <EmptyState title="Queue is clear" body="There are no open review flags in the seeded dataset beyond what has already been resolved." />
      ) : (
        <EmptyState title="No admin review access" body="This tab is still useful as a visible product boundary: supporter, player, manager, and referee contexts should not see the raw review ledger." />
      )}
    </Screen>
  );
}
