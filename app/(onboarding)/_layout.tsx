import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useSessionContext } from '@/providers/SessionProvider';
import { LoadingState } from '@/components/ui/LoadingState';
import { Screen } from '@/components/ui/Screen';

export default function OnboardingLayout() {
  const { isLoading, user, preferences } = useSessionContext();

  if (isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Loading your account…" />
      </Screen>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (preferences?.onboarding_complete) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
