import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingState } from '@/components/ui/LoadingState';
import { Screen } from '@/components/ui/Screen';
import { useSessionContext } from '@/providers/SessionProvider';

export default function IndexScreen() {
  const { isLoading, user, preferences } = useSessionContext();

  if (isLoading) {
    return (
      <Screen contentContainerStyle={{ flex: 1, justifyContent: 'center' }}>
        <LoadingState label="Opening RefZone…" />
      </Screen>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!preferences?.onboarding_complete) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(app)/(tabs)/home" />;
}
