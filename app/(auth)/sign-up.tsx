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
  fullName: z.string().min(2, 'Enter your name.'),
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
});

type FormValues = z.infer<typeof schema>;

export default function SignUpScreen() {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.fullName,
        },
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    router.replace('/(onboarding)');
  });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentContainerStyle={styles.screenContent}>
        <View style={styles.hero}>
          <Caption>RefZone MVP</Caption>
          <Heading>Create a multi-role football account.</Heading>
          <Body>
            The signup flow creates an auth user, a linked person record, preferences, and notification settings automatically.
          </Body>
        </View>

        <Card>
          <View style={styles.formHeader}>
            <Title>Create account</Title>
            <Caption>You can add more roles and linked people later.</Caption>
          </View>

          <Controller
            control={control}
            name="fullName"
            render={({ field: { onChange, value } }) => (
              <Input label="Full name" value={value} onChangeText={onChange} error={errors.fullName?.message} />
            )}
          />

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

          <Button label="Create account" loading={isSubmitting} onPress={onSubmit} />
          <Link href="/(auth)/sign-in" style={styles.link}>
            Already have an account? Sign in.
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
