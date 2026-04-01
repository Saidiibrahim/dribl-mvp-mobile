import React, { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { Card, PressableCard } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useSessionContext } from '@/providers/SessionProvider';
import type { RoleKey, Views } from '@/types/supabase';

const profileSchema = z.object({
  displayName: z.string().min(2, 'Enter a display name.'),
  preferredRole: z.enum([
    'supporter',
    'guardian',
    'player',
    'coach',
    'manager',
    'referee',
    'competition_admin',
  ]),
});

type FormValues = z.infer<typeof profileSchema>;

const onboardingRoles: RoleKey[] = ['supporter', 'guardian', 'player', 'manager', 'referee', 'competition_admin'];

export default function OnboardingScreen() {
  const { user, activePerson, refreshAccount } = useSessionContext();
  const queryClient = useQueryClient();
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);

  const catalogQuery = useQuery({
    queryKey: ['followable-catalog'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_followable_catalog').select('*').limit(8);
      if (error) throw error;
      return data as Views<'v_followable_catalog'>[];
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: activePerson?.display_name ?? user?.user_metadata?.full_name ?? '',
      preferredRole: (activePerson?.preferred_role as FormValues['preferredRole']) ?? 'supporter',
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (!user || !activePerson) throw new Error('Missing account context.');

      const profileUpdate = await supabase
        .from('persons')
        .update({
          display_name: values.displayName,
          preferred_role: values.preferredRole,
          onboarded_at: new Date().toISOString(),
        })
        .eq('id', activePerson.id);
      if (profileUpdate.error) throw profileUpdate.error;

      const prefUpdate = await supabase
        .from('account_preferences')
        .update({ onboarding_complete: true, active_person_id: activePerson.id })
        .eq('auth_user_id', user.id);
      if (prefUpdate.error) throw prefUpdate.error;

      if (selectedTargets.length) {
        const follows = selectedTargets.map((targetId) => {
          const target = catalogQuery.data?.find((item) => item.target_id === targetId);
          return target
            ? {
                person_id: activePerson.id,
                target_type: target.target_type,
                target_id: target.target_id,
              }
            : null;
        }).filter(Boolean) as { person_id: string; target_type: 'organization' | 'competition' | 'team' | 'fixture'; target_id: string }[];

        if (follows.length) {
          const followInsert = await supabase.from('follows').upsert(follows, {
            onConflict: 'person_id,target_type,target_id',
          });
          if (followInsert.error) throw followInsert.error;
        }
      }
    },
    onSuccess: async () => {
      await Promise.all([
        refreshAccount(),
        queryClient.invalidateQueries({ queryKey: ['followable-catalog'] }),
      ]);
      router.replace('/(app)/(tabs)/home');
    },
  });

  const selectedSet = useMemo(() => new Set(selectedTargets), [selectedTargets]);

  if (!activePerson || catalogQuery.isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Preparing onboarding…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenSection>
        <Caption>Welcome to RefZone</Caption>
        <Heading>Set up the first role context.</Heading>
        <Body>
          Your auth identity already exists. This step finishes the linked person profile and lets you follow football entities straight away.
        </Body>
      </ScreenSection>

      <Card>
        <Title>Profile</Title>
        <Controller
          control={form.control}
          name="displayName"
          render={({ field: { onChange, value } }) => (
            <Input label="Display name" value={value} onChangeText={onChange} error={form.formState.errors.displayName?.message} />
          )}
        />

        <View style={styles.roleGrid}>
          {onboardingRoles.map((role) => {
            const selected = form.watch('preferredRole') === role;
            return (
              <Pressable key={role} onPress={() => form.setValue('preferredRole', role)}>
                <Card style={selected ? styles.activeCard : undefined}>
                  <Title style={styles.roleTitle}>{role.replace('_', ' ')}</Title>
                  {selected ? <Badge label="Selected" tone="primary" /> : null}
                </Card>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Title>Follow a few things</Title>
        <Caption>Select teams or competitions to personalise the supporter surface from day one.</Caption>
        <View style={styles.followGrid}>
          {(catalogQuery.data ?? []).map((item) => {
            const selected = selectedSet.has(item.target_id);
            return (
              <PressableCard
                key={`${item.target_type}-${item.target_id}`}
                onPress={() => {
                  setSelectedTargets((current) =>
                    current.includes(item.target_id)
                      ? current.filter((value) => value !== item.target_id)
                      : [...current, item.target_id],
                  );
                }}
                style={selected ? styles.activeCard : undefined}
              >
                <Title>{item.label}</Title>
                {item.subtitle ? <Caption>{item.subtitle}</Caption> : null}
                <Badge label={item.target_type} tone={selected ? 'primary' : 'neutral'} />
              </PressableCard>
            );
          })}
        </View>
      </Card>

      {saveMutation.error ? <Caption style={styles.error}>{saveMutation.error.message}</Caption> : null}

      <Button label="Finish onboarding" loading={saveMutation.isPending} onPress={form.handleSubmit((values) => saveMutation.mutate(values))} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  roleGrid: {
    gap: 10,
  },
  followGrid: {
    gap: 10,
  },
  roleTitle: {
    textTransform: 'capitalize',
  },
  activeCard: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  error: {
    color: colors.danger,
  },
});
