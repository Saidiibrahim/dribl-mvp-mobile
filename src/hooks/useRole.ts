import { useMemo } from 'react';
import { useSessionContext } from '@/providers/SessionProvider';

export function useEffectiveRole() {
  const { activePerson, activeRoleContext } = useSessionContext();

  return useMemo(() => activeRoleContext?.role ?? activePerson?.preferred_role ?? 'supporter', [activePerson?.preferred_role, activeRoleContext?.role]);
}
