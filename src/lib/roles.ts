import type { RoleKey } from '@/types/supabase';

export const roleHomeCopy: Record<RoleKey, { title: string; subtitle: string }> = {
  supporter: {
    title: 'Follow football in one place',
    subtitle: 'Fixtures, official results, ladders, and match-centre updates for the teams and competitions you care about.',
  },
  guardian: {
    title: 'Stay across linked participants',
    subtitle: 'Track fixtures, match-day context, and availability for linked players from a single account.',
  },
  player: {
    title: 'Your season at a glance',
    subtitle: 'Respond to availability, view match-day context, and stay on top of upcoming fixtures.',
  },
  coach: {
    title: 'Prepare your team with confidence',
    subtitle: 'Manage squads, check responses, and review match-day details before kickoff.',
  },
  manager: {
    title: 'Own the digital match-day flow',
    subtitle: 'Prepare match sheets, confirm context, and keep team operations tidy.',
  },
  team_reporter: {
    title: 'Keep the team record clean',
    subtitle: 'Prepare team selections, confirm details, and help keep official records accurate.',
  },
  team_recorder: {
    title: 'Record match-day details accurately',
    subtitle: 'Support the team-sheet and post-game process with structured data.',
  },
  club_admin: {
    title: 'See club operations clearly',
    subtitle: 'Monitor teams, fixtures, and official flows across your club context.',
  },
  competition_admin: {
    title: 'Run competition operations',
    subtitle: 'Review conflicts, confirm official results, and keep the competition spine healthy.',
  },
  association_admin: {
    title: 'See the bigger operational picture',
    subtitle: 'Oversee competitions, clubs, and official data flowing into the platform.',
  },
  referee_admin: {
    title: 'Manage official oversight',
    subtitle: 'Monitor appointments, review inbound submissions, and support official workflows.',
  },
  referee: {
    title: 'Everything needed for your appointment',
    subtitle: 'Review fixture context, check in, and submit official reports with a clean audit trail.',
  },
  volunteer: {
    title: 'Stay connected to match-day operations',
    subtitle: 'See the football context you need without exposing unnecessary admin tooling.',
  },
  official: {
    title: 'Official match-day context',
    subtitle: 'Access the relevant fixture, team, and reporting information when you need it.',
  },
  game_leader: {
    title: 'Lead match-day calmly',
    subtitle: 'Use a simplified operational view to stay aligned with the official record.',
  },
  assessor: {
    title: 'Observe with structure',
    subtitle: 'Review appointments and official match context with audit-ready data foundations.',
  },
};
