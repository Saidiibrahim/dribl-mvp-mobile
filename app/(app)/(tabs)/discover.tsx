import React, { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Body, Heading, Title } from '@/components/ui/Text';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { PressableCard } from '@/components/ui/Card';
import { supabase } from '@/lib/supabase';
import { useSessionContext } from '@/providers/SessionProvider';
import { useToggleFollow } from '@/hooks/useToggleFollow';
import type { Tables, Views } from '@/types/supabase';

export default function DiscoverTab() {
  const { activePerson } = useSessionContext();
  const [search, setSearch] = useState('');
  const toggleFollow = useToggleFollow(activePerson?.id);

  const catalogQuery = useQuery({
    queryKey: ['followable-catalog'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_followable_catalog').select('*').limit(50);
      if (error) throw error;
      return (data ?? []) as Views<'v_followable_catalog'>[];
    },
  });

  const followsQuery = useQuery({
    queryKey: ['follows', activePerson?.id],
    enabled: Boolean(activePerson?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from('follows').select('*').eq('person_id', activePerson!.id);
      if (error) throw error;
      return (data ?? []) as Tables<'follows'>[];
    },
  });

  const followKeySet = useMemo(
    () => new Set((followsQuery.data ?? []).map((row) => `${row.target_type}:${row.target_id}`)),
    [followsQuery.data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return catalogQuery.data ?? [];
    return (catalogQuery.data ?? []).filter(
      (item) => item.label.toLowerCase().includes(term) || item.subtitle?.toLowerCase().includes(term),
    );
  }, [catalogQuery.data, search]);

  const openItem = (item: Views<'v_followable_catalog'>) => {
    if (item.target_type === 'organization') {
      router.push(`/organizations/${item.target_id}`);
      return;
    }
    if (item.target_type === 'competition') {
      router.push(`/competitions/${item.target_id}`);
      return;
    }
    if (item.target_type === 'team') {
      router.push(`/teams/${item.target_id}`);
      return;
    }
    if (item.target_type === 'fixture') {
      router.push(`/fixtures/${item.target_id}`);
    }
  };

  return (
    <Screen>
      <ScreenSection>
        <Heading>Discover</Heading>
        <Body>Follow competitions, teams, and fixtures so the supporter and role-aware surfaces stay relevant.</Body>
      </ScreenSection>

      <Input value={search} onChangeText={setSearch} placeholder="Search teams, competitions, or clubs" />

      {catalogQuery.isLoading || followsQuery.isLoading ? (
        <LoadingState label="Loading discovery…" />
      ) : filtered.length ? (
        <ScreenSection>
          {filtered.map((item) => {
            const followKey = `${item.target_type}:${item.target_id}`;
            const isFollowing = followKeySet.has(followKey);
            return (
              <PressableCard key={followKey} onPress={() => openItem(item)}>
                <View style={styles.row}>
                  <View style={styles.copy}>
                    <Badge label={item.target_type} tone="neutral" />
                    <Title>{item.label}</Title>
                    {item.subtitle ? <Body>{item.subtitle}</Body> : null}
                  </View>
                  <Button
                    label={isFollowing ? 'Following' : 'Follow'}
                    variant={isFollowing ? 'secondary' : 'primary'}
                    onPress={() =>
                      toggleFollow.mutate({
                        targetType: item.target_type,
                        targetId: item.target_id,
                        isFollowing,
                      })
                    }
                    loading={toggleFollow.isPending}
                  />
                </View>
              </PressableCard>
            );
          })}
        </ScreenSection>
      ) : (
        <EmptyState title="Nothing matched" body="Try a broader search, or clear the search field to browse the seeded football catalog." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  copy: {
    flex: 1,
    gap: 8,
  },
});
