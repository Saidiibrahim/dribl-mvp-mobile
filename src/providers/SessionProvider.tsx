import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Tables, Views } from '@/types/supabase';

export type LinkedPerson = Tables<'person_accounts'> & {
  person: Tables<'persons'> | null;
};

type SessionContextValue = {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  linkedPeople: LinkedPerson[];
  preferences: Tables<'account_preferences'> | null;
  activePerson: Tables<'persons'> | null;
  roleContexts: Views<'v_my_role_contexts'>[];
  activeRoleContext: Views<'v_my_role_contexts'> | null;
  refreshAccount: () => Promise<void>;
  setActiveRoleContext: (context: Views<'v_my_role_contexts'> | null) => Promise<void>;
  setActivePerson: (personId: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [linkedPeople, setLinkedPeople] = useState<LinkedPerson[]>([]);
  const [preferences, setPreferences] = useState<Tables<'account_preferences'> | null>(null);
  const [roleContexts, setRoleContexts] = useState<Views<'v_my_role_contexts'>[]>([]);

  const loadAccount = useCallback(async (userId?: string | null) => {
    if (!userId) {
      setLinkedPeople([]);
      setPreferences(null);
      setRoleContexts([]);
      return;
    }

    const [{ data: accountLinks }, { data: accountPrefs }, { data: roles }] = await Promise.all([
      supabase
        .from('person_accounts')
        .select('*')
        .eq('auth_user_id', userId)
        .order('is_primary', { ascending: false }),
      supabase
        .from('account_preferences')
        .select('*')
        .eq('auth_user_id', userId)
        .maybeSingle(),
      supabase.from('v_my_role_contexts').select('*'),
    ]);

    const personIds = (accountLinks ?? []).map((row) => row.person_id);
    const { data: people } = personIds.length
      ? await supabase.from('persons').select('*').in('id', personIds)
      : { data: [] as Tables<'persons'>[] };

    const personMap = new Map((people ?? []).map((person) => [person.id, person]));
    setLinkedPeople(
      (accountLinks ?? []).map((link) => ({
        ...link,
        person: personMap.get(link.person_id) ?? null,
      })),
    );
    setPreferences(accountPrefs ?? null);
    setRoleContexts(roles ?? []);
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      void loadAccount(data.session?.user.id);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadAccount(nextSession?.user.id);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadAccount]);

  const refreshAccount = useCallback(async () => {
    await loadAccount(session?.user.id);
  }, [loadAccount, session?.user.id]);

  const activePerson = useMemo(() => {
    if (!preferences?.active_person_id) {
      return linkedPeople.find((person) => person.is_primary)?.person ?? linkedPeople[0]?.person ?? null;
    }
    return (
      linkedPeople.find((person) => person.person_id === preferences.active_person_id)?.person ??
      linkedPeople.find((person) => person.is_primary)?.person ??
      null
    );
  }, [linkedPeople, preferences?.active_person_id]);

  const activeRoleContext = useMemo(
    () =>
      roleContexts.find((context) => context.role_assignment_id === preferences?.active_role_assignment_id) ??
      roleContexts.find((context) => context.is_active) ??
      null,
    [preferences?.active_role_assignment_id, roleContexts],
  );

  const setActiveRoleContext = useCallback(
    async (context: Views<'v_my_role_contexts'> | null) => {
      if (!session?.user.id) return;

      await supabase
        .from('account_preferences')
        .upsert({
          auth_user_id: session.user.id,
          active_person_id: context?.person_id ?? activePerson?.id ?? null,
          active_role_assignment_id: context?.role_assignment_id ?? null,
          active_team_id: context?.team_id ?? null,
        })
        .select('auth_user_id');

      await refreshAccount();
    },
    [activePerson?.id, refreshAccount, session?.user.id],
  );

  const setActivePerson = useCallback(
    async (personId: string) => {
      if (!session?.user.id) return;

      const matchingContext = roleContexts.find((context) => context.person_id === personId) ?? null;

      await supabase
        .from('account_preferences')
        .upsert({
          auth_user_id: session.user.id,
          active_person_id: personId,
          active_role_assignment_id: matchingContext?.role_assignment_id ?? null,
          active_team_id: matchingContext?.team_id ?? null,
        })
        .select('auth_user_id');

      await refreshAccount();
    },
    [refreshAccount, roleContexts, session?.user.id],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      linkedPeople,
      preferences,
      activePerson,
      roleContexts,
      activeRoleContext,
      refreshAccount,
      setActiveRoleContext,
      setActivePerson,
      signOut,
    }),
    [
      activePerson,
      activeRoleContext,
      isLoading,
      linkedPeople,
      preferences,
      refreshAccount,
      roleContexts,
      session,
      setActivePerson,
      setActiveRoleContext,
      signOut,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSessionContext must be used within SessionProvider');
  }
  return context;
}
