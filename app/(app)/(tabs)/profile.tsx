import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Screen, ScreenSection } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { RolePicker } from '@/components/RolePicker';
import { supabase } from '@/lib/supabase';
import { formatRole } from '@/lib/format';
import { useSessionContext } from '@/providers/SessionProvider';
import type { Tables } from '@/types/supabase';

export default function ProfileTab() {
  const {
    user,
    activePerson,
    linkedPeople,
    roleContexts,
    activeRoleContext,
    setActiveRoleContext,
    setActivePerson,
    signOut,
  } = useSessionContext();
  const queryClient = useQueryClient();

  const preferencesQuery = useQuery({
    queryKey: ['notification-preferences', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('auth_user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as Tables<'notification_preferences'> | null;
    },
  });

  const notificationsQuery = useQuery({
    queryKey: ['profile-notifications', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_queue')
        .select('*')
        .eq('recipient_auth_user_id', user!.id)
        .order('queued_at', { ascending: false })
        .limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });

  const preferenceMutation = useMutation({
    mutationFn: async (updates: Partial<Tables<'notification_preferences'>>) => {
      if (!user?.id) throw new Error('Missing user');
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({ auth_user_id: user.id, ...updates }, { onConflict: 'auth_user_id' });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notification-preferences', user?.id] });
    },
  });

  return (
    <Screen>
      <ScreenSection>
        <Caption>Account</Caption>
        <Heading>{activePerson?.display_name ?? user?.email ?? 'Profile'}</Heading>
        <Body>{user?.email}</Body>
        <Badge label={formatRole(activeRoleContext?.role ?? activePerson?.preferred_role)} tone="primary" />
      </ScreenSection>

      <Card>
        <Title>Linked people</Title>
        {linkedPeople.length ? (
          linkedPeople.map((link) => (
            <View key={link.id} style={styles.row}>
              <View style={{ flex: 1, gap: 4 }}>
                <Title>{link.person?.display_name ?? 'Linked profile'}</Title>
                <Caption>{link.relationship_type}</Caption>
              </View>
              <Button
                label={activePerson?.id === link.person_id ? 'Active' : 'Use profile'}
                variant={activePerson?.id === link.person_id ? 'secondary' : 'ghost'}
                onPress={() => void setActivePerson(link.person_id)}
              />
            </View>
          ))
        ) : (
          <EmptyState title="No linked people" body="Guardian and managed-person flows attach extra linked people here." />
        )}
      </Card>

      <Card>
        <Title>Role contexts</Title>
        {roleContexts.length ? (
          <RolePicker items={roleContexts} activeId={activeRoleContext?.role_assignment_id} onSelect={(item) => void setActiveRoleContext(item)} />
        ) : (
          <EmptyState title="No assigned operational roles" body="This account is currently using the default supporter-style context only." />
        )}
      </Card>

      <Card>
        <Title>Notification preferences</Title>
        <View style={styles.prefRow}>
          <Body>In-app updates</Body>
          <Button
            label={preferencesQuery.data?.in_app_enabled ? 'Enabled' : 'Disabled'}
            variant={preferencesQuery.data?.in_app_enabled ? 'secondary' : 'ghost'}
            onPress={() => preferenceMutation.mutate({ in_app_enabled: !preferencesQuery.data?.in_app_enabled })}
          />
        </View>
        <View style={styles.prefRow}>
          <Body>Push-ready foundation</Body>
          <Button
            label={preferencesQuery.data?.push_enabled ? 'Enabled' : 'Disabled'}
            variant={preferencesQuery.data?.push_enabled ? 'secondary' : 'ghost'}
            onPress={() => preferenceMutation.mutate({ push_enabled: !preferencesQuery.data?.push_enabled })}
          />
        </View>
        <View style={styles.prefRow}>
          <Body>Email notifications</Body>
          <Button
            label={preferencesQuery.data?.email_enabled ? 'Enabled' : 'Disabled'}
            variant={preferencesQuery.data?.email_enabled ? 'secondary' : 'ghost'}
            onPress={() => preferenceMutation.mutate({ email_enabled: !preferencesQuery.data?.email_enabled })}
          />
        </View>
      </Card>

      <ScreenSection>
        <Title>Recent inbox items</Title>
        {(notificationsQuery.data ?? []).length ? (
          notificationsQuery.data!.map((item) => (
            <Card key={item.id}>
              <Caption>{item.topic}</Caption>
              <Title>{item.title}</Title>
              <Body>{item.body}</Body>
              <Badge label={item.status} tone="neutral" />
            </Card>
          ))
        ) : (
          <EmptyState title="Inbox is empty" body="Notification queue rows created by result publication or appointment nudges appear here." />
        )}
      </ScreenSection>

      <Button label="Sign out" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
});
