import React, { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { formatDateTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useSessionContext } from '@/providers/SessionProvider';
import type { Tables, Views } from '@/types/supabase';

function prettyJson(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function ReviewFlagDetailScreen() {
  const { flagId } = useLocalSearchParams<{ flagId: string }>();
  const reviewFlagId = Array.isArray(flagId) ? flagId[0] : flagId;
  const { activePerson } = useSessionContext();
  const queryClient = useQueryClient();

  const flagQuery = useQuery({
    queryKey: ['review-queue', reviewFlagId, 'detail'],
    enabled: Boolean(reviewFlagId),
    queryFn: async () => {
      const { data, error } = await supabase.from('v_review_queue').select('*').eq('review_flag_id', reviewFlagId).maybeSingle();
      if (error) throw error;
      return data as Views<'v_review_queue'> | null;
    },
  });

  const rawFlagQuery = useQuery({
    queryKey: ['fixture-review-flag', reviewFlagId],
    enabled: Boolean(reviewFlagId),
    queryFn: async () => {
      const { data, error } = await supabase.from('fixture_review_flags').select('*').eq('id', reviewFlagId).maybeSingle();
      if (error) throw error;
      return data as Tables<'fixture_review_flags'> | null;
    },
  });

  const submissionQuery = useQuery({
    queryKey: ['external-match-submission', rawFlagQuery.data?.submission_id],
    enabled: Boolean(rawFlagQuery.data?.submission_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('external_match_submissions')
        .select('*')
        .eq('id', rawFlagQuery.data!.submission_id!)
        .maybeSingle();
      if (error) throw error;
      return data as Tables<'external_match_submissions'> | null;
    },
  });

  const logsQuery = useQuery({
    queryKey: ['ingestion-logs', rawFlagQuery.data?.submission_id],
    enabled: Boolean(rawFlagQuery.data?.submission_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ingestion_logs')
        .select('*')
        .eq('submission_id', rawFlagQuery.data!.submission_id!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Tables<'ingestion_logs'>[];
    },
  });

  const resultSummaryQuery = useQuery({
    queryKey: ['fixture-result-summary', flagQuery.data?.fixture_id],
    enabled: Boolean(flagQuery.data?.fixture_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fixture_result_summaries')
        .select('*')
        .eq('fixture_id', flagQuery.data!.fixture_id)
        .maybeSingle();
      if (error) throw error;
      return data as Tables<'fixture_result_summaries'> | null;
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (nextState: 'resolved' | 'dismissed') => {
      if (!reviewFlagId) throw new Error('Missing review flag id.');
      const now = new Date().toISOString();

      const updateResult = await supabase
        .from('fixture_review_flags')
        .update({
          review_state: nextState,
          resolved_by_person_id: activePerson?.id ?? null,
          resolved_at: now,
        })
        .eq('id', reviewFlagId);
      if (updateResult.error) throw updateResult.error;

      if (flagQuery.data?.fixture_id && nextState === 'resolved') {
        const resultUpdate = await supabase
          .from('fixture_result_summaries')
          .update({ review_state: 'resolved' })
          .eq('fixture_id', flagQuery.data.fixture_id);
        if (resultUpdate.error) throw resultUpdate.error;
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['review-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['review-queue', reviewFlagId, 'detail'] }),
        queryClient.invalidateQueries({ queryKey: ['fixture-review-flag', reviewFlagId] }),
        queryClient.invalidateQueries({ queryKey: ['fixture-result-summary', flagQuery.data?.fixture_id] }),
      ]);
    },
  });

  const conflictSummary = useMemo(() => prettyJson(submissionQuery.data?.conflict_summary ?? {}), [submissionQuery.data?.conflict_summary]);
  const submissionPayload = useMemo(() => prettyJson(submissionQuery.data?.payload ?? {}), [submissionQuery.data?.payload]);

  if (flagQuery.isLoading || rawFlagQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading review detail…" />
      </Screen>
    );
  }

  if (!flagQuery.data) {
    return (
      <Screen>
        <EmptyState title="Review flag not found" body="The flag may already be out of scope for your current admin role context." />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Review workflow</Caption>
        <Heading>{flagQuery.data.title}</Heading>
        <Body>{flagQuery.data.home_team_name} vs {flagQuery.data.away_team_name}</Body>
        <Caption>{flagQuery.data.competition_name}</Caption>
        <View style={styles.badgeRow}>
          <Badge label={flagQuery.data.flag_type} tone="warning" />
          <Badge label={flagQuery.data.review_state} tone="primary" />
          {flagQuery.data.submission_status ? <Badge label={flagQuery.data.submission_status} tone="neutral" /> : null}
        </View>
      </ScreenSection>

      <Card>
        <Title>Admin actions</Title>
        <Body>
          This surface exists for competition and association reviewers to inspect conflicting inbound records, preserve auditability, and make a deliberate resolution decision.
        </Body>
        <View style={styles.actionRow}>
          <Button label="Open fixture" variant="secondary" onPress={() => router.push(`/fixtures/${flagQuery.data!.fixture_id}`)} />
          <Button label="Resolve flag" loading={resolveMutation.isPending} onPress={() => resolveMutation.mutate('resolved')} />
          <Button label="Dismiss" variant="ghost" loading={resolveMutation.isPending} onPress={() => resolveMutation.mutate('dismissed')} />
        </View>
      </Card>

      {flagQuery.data.detail ? (
        <Card>
          <Title>Flag detail</Title>
          <Body>{flagQuery.data.detail}</Body>
          <Caption>Raised {formatDateTime(flagQuery.data.created_at)}</Caption>
        </Card>
      ) : null}

      {resultSummaryQuery.data ? (
        <Card>
          <Title>Current official summary</Title>
          <View style={styles.rowBetween}>
            <Body>Score</Body>
            <Title>{resultSummaryQuery.data.home_score} - {resultSummaryQuery.data.away_score}</Title>
          </View>
          <View style={styles.badgeRow}>
            <Badge label={resultSummaryQuery.data.status} tone="success" />
            <Badge label={resultSummaryQuery.data.review_state} tone="warning" />
            <Badge label={resultSummaryQuery.data.source_system} tone="neutral" />
          </View>
        </Card>
      ) : null}

      {submissionQuery.data ? (
        <>
          <Card>
            <Title>Inbound RefWatch submission</Title>
            <Caption>Received {formatDateTime(submissionQuery.data.received_at)}</Caption>
            <View style={styles.badgeRow}>
              <Badge label={submissionQuery.data.status} tone="primary" />
              <Badge label={submissionQuery.data.review_state} tone="warning" />
              {submissionQuery.data.is_latest ? <Badge label="latest" tone="success" /> : null}
            </View>
            <Body>External match id: {submissionQuery.data.external_match_id}</Body>
            <Body>Idempotency key: {submissionQuery.data.idempotency_key}</Body>
            <Body>Submission hash: {submissionQuery.data.submission_hash}</Body>
          </Card>

          <Card>
            <Title>Conflict summary</Title>
            <Body style={styles.mono}>{conflictSummary}</Body>
          </Card>

          <Card>
            <Title>Submission payload</Title>
            <Body style={styles.mono}>{submissionPayload}</Body>
          </Card>
        </>
      ) : (
        <EmptyState title="No inbound payload attached" body="Some review flags are raised from internal app actions rather than an external RefWatch submission." />
      )}

      <ScreenSection>
        <Title>Ingestion log</Title>
        {(logsQuery.data ?? []).length ? (
          (logsQuery.data ?? []).map((log) => (
            <Card key={log.id}>
              <View style={styles.rowBetween}>
                <Badge label={log.level} tone={log.level === 'error' ? 'warning' : 'neutral'} />
                <Caption>{formatDateTime(log.created_at)}</Caption>
              </View>
              <Body>{log.message}</Body>
              <Caption style={styles.mono}>{prettyJson(log.detail)}</Caption>
            </Card>
          ))
        ) : (
          <EmptyState title="No ingestion log rows" body="The seeded data may not include detailed ingestion log entries for every review flag." />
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
  actionRow: {
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  mono: {
    fontFamily: 'Courier',
    fontSize: 13,
    lineHeight: 18,
  },
});
