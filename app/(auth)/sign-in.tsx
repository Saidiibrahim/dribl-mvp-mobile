import React, { useState } from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Body, Caption, Heading, Title } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const schema = z.object({
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(6, 'Enter your password.'),
});

type FormValues = z.infer<typeof schema>;

export default function SignInScreen() {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: 'supporter@demo.local',
      password: 'Passw0rd!',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      setServerError(error.message);
      return;
    }
    router.replace('/');
  });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentContainerStyle={styles.screenContent}>
        <View style={styles.hero}>
          <Caption>RefZone MVP</Caption>
          <Heading>Football operations with real role context.</Heading>
          <Body>
            Sign in as a supporter, player, manager, referee, or competition admin to explore the seeded flows.
          </Body>
        </View>

        <Card>
          <View style={styles.formHeader}>
            <Title>Sign in</Title>
            <Caption>Seed password: Passw0rd!</Caption>
          </View>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Email"
                value={value}
                onChangeText={onChange}
                autoCapitalize="none"
                keyboardType="email-address"
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Password"
                value={value}
                onChangeText={onChange}
                secureTextEntry
                error={errors.password?.message}
              />
            )}
          />

          {serverError ? <Caption style={styles.error}>{serverError}</Caption> : null}

          <Button label="Sign in" loading={isSubmitting} onPress={onSubmit} />
          <Link href="/(auth)/sign-up" style={styles.link}>
            Need an account? Create one.
          </Link>
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screenContent: {
    justifyContent: 'center',
    minHeight: '100%',
    gap: 20,
  },
  hero: {
    gap: 10,
  },
  formHeader: {
    gap: 4,
  },
  error: {
    color: colors.danger,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
});
