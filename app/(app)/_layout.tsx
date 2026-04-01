import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { LoadingState } from '@/components/ui/LoadingState';
import { Screen } from '@/components/ui/Screen';
import { useSessionContext } from '@/providers/SessionProvider';

export default function AppLayout() {
  const { isLoading, user, preferences } = useSessionContext();

  if (isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading your football context…" />
      </Screen>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!preferences?.onboarding_complete) {
    return <Redirect href="/(onboarding)" />;
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="fixtures/[id]/index" options={{ title: 'Match centre', headerShown: true }} />
      <Stack.Screen name="fixtures/[id]/sheet" options={{ title: 'Match sheet', headerShown: true }} />
      <Stack.Screen name="teams/[id]" options={{ title: 'Team', headerShown: true }} />
      <Stack.Screen name="competitions/[id]" options={{ title: 'Competition', headerShown: true }} />
      <Stack.Screen name="review/[flagId]" options={{ title: 'Review flag', headerShown: true }} />
      <Stack.Screen name="organizations/[id]" options={{ title: 'Organization', headerShown: true }} />
    </Stack>
  );
}
