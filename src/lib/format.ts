export function formatDateTime(input: string | null | undefined) {
  if (!input) return 'TBC';
  const value = new Date(input);
  return value.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(input: string | null | undefined) {
  if (!input) return 'TBC';
  return new Date(input).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRole(role: string | null | undefined) {
  if (!role) return 'Supporter';
  return role
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatCurrency(cents: number | null | undefined) {
  if (cents == null) return '—';
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'AUD',
  }).format(cents / 100);
}

export function sortByKickoff<T extends { kickoff_at: string }>(rows: T[]) {
  return [...rows].sort(
    (a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime(),
  );
}
