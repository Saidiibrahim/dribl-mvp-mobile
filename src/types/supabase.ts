export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RoleKey =
  | 'supporter'
  | 'guardian'
  | 'player'
  | 'coach'
  | 'manager'
  | 'team_reporter'
  | 'team_recorder'
  | 'club_admin'
  | 'competition_admin'
  | 'association_admin'
  | 'referee_admin'
  | 'referee'
  | 'volunteer'
  | 'official'
  | 'game_leader'
  | 'assessor';

export type Database = {
  public: {
    Tables: {
      persons: {
        Row: {
          id: string;
          given_name: string | null;
          family_name: string | null;
          display_name: string;
          date_of_birth: string | null;
          gender: string | null;
          avatar_url: string | null;
          preferred_role: RoleKey;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['persons']['Row']> & { display_name: string };
        Update: Partial<Database['public']['Tables']['persons']['Row']>;
      };
      person_accounts: {
        Row: {
          id: string;
          auth_user_id: string;
          person_id: string;
          relationship_type: 'self' | 'guardian' | 'managed';
          link_status: 'invited' | 'active' | 'inactive' | 'suspended';
          is_primary: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['person_accounts']['Row']>;
        Update: Partial<Database['public']['Tables']['person_accounts']['Row']>;
      };
      account_preferences: {
        Row: {
          auth_user_id: string;
          active_person_id: string | null;
          active_role_assignment_id: string | null;
          active_team_id: string | null;
          onboarding_complete: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['account_preferences']['Row']> & {
          auth_user_id: string;
        };
        Update: Partial<Database['public']['Tables']['account_preferences']['Row']>;
      };
      notification_preferences: {
        Row: {
          auth_user_id: string;
          push_enabled: boolean;
          email_enabled: boolean;
          in_app_enabled: boolean;
          marketing_enabled: boolean;
          quiet_hours: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['notification_preferences']['Row']> & {
          auth_user_id: string;
        };
        Update: Partial<Database['public']['Tables']['notification_preferences']['Row']>;
      };
      organizations: {
        Row: {
          id: string;
          org_type: string;
          name: string;
          slug: string;
          short_name: string | null;
          visibility: string;
          status: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['organizations']['Row']> & { name: string; org_type: string; slug: string };
        Update: Partial<Database['public']['Tables']['organizations']['Row']>;
      };
      role_assignments: {
        Row: {
          id: string;
          organization_id: string;
          person_id: string;
          team_id: string | null;
          role: RoleKey;
          status: string;
          start_date: string | null;
          end_date: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['role_assignments']['Row']> & {
          organization_id: string;
          person_id: string;
          role: RoleKey;
        };
        Update: Partial<Database['public']['Tables']['role_assignments']['Row']>;
      };
      competitions: {
        Row: {
          id: string;
          managing_org_id: string;
          season_id: string;
          name: string;
          slug: string;
          competition_type: string;
          visibility: string;
          status: string;
          config: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['competitions']['Row']> & {
          managing_org_id: string;
          season_id: string;
          name: string;
          slug: string;
        };
        Update: Partial<Database['public']['Tables']['competitions']['Row']>;
      };
      teams: {
        Row: {
          id: string;
          club_org_id: string;
          competition_id: string | null;
          division_id: string | null;
          season_id: string | null;
          name: string;
          short_name: string | null;
          slug: string;
          age_group: string | null;
          gender: string | null;
          visibility: string;
          status: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['teams']['Row']> & {
          club_org_id: string;
          name: string;
          slug: string;
        };
        Update: Partial<Database['public']['Tables']['teams']['Row']>;
      };
      team_memberships: {
        Row: {
          id: string;
          team_id: string;
          person_id: string;
          team_role: string;
          status: string;
          registration_status: string;
          squad_number: number | null;
          start_date: string | null;
          end_date: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['team_memberships']['Row']> & {
          team_id: string;
          person_id: string;
          team_role: string;
        };
        Update: Partial<Database['public']['Tables']['team_memberships']['Row']>;
      };
      fixtures: {
        Row: {
          id: string;
          competition_id: string;
          division_id: string | null;
          season_id: string | null;
          round_number: number | null;
          round_label: string;
          kickoff_at: string;
          venue_id: string | null;
          home_team_id: string;
          away_team_id: string;
          lifecycle_status: string;
          public_visibility: string;
          score_visibility: string;
          source_system: string;
          created_by_person_id: string | null;
          scheduled_by_person_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['fixtures']['Row']> & {
          competition_id: string;
          round_label: string;
          kickoff_at: string;
          home_team_id: string;
          away_team_id: string;
        };
        Update: Partial<Database['public']['Tables']['fixtures']['Row']>;
      };
      follows: {
        Row: {
          id: string;
          person_id: string;
          target_type: 'organization' | 'competition' | 'team' | 'fixture';
          target_id: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['follows']['Row']> & {
          person_id: string;
          target_type: 'organization' | 'competition' | 'team' | 'fixture';
          target_id: string;
        };
        Update: Partial<Database['public']['Tables']['follows']['Row']>;
      };
      player_availability: {
        Row: {
          id: string;
          fixture_id: string;
          team_id: string;
          person_id: string;
          status: 'unknown' | 'available' | 'unavailable' | 'late' | 'injured';
          note: string | null;
          responded_by_person_id: string | null;
          responded_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['player_availability']['Row']> & {
          fixture_id: string;
          team_id: string;
          person_id: string;
          status: 'unknown' | 'available' | 'unavailable' | 'late' | 'injured';
        };
        Update: Partial<Database['public']['Tables']['player_availability']['Row']>;
      };
      match_sheets: {
        Row: {
          id: string;
          fixture_id: string;
          team_id: string;
          status: 'draft' | 'submitted' | 'confirmed' | 'locked';
          submitted_at: string | null;
          submitted_by_person_id: string | null;
          confirmed_at: string | null;
          confirmed_by_person_id: string | null;
          confirmed_by_team_id: string | null;
          locked_at: string | null;
          locked_by_person_id: string | null;
          source_system: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['match_sheets']['Row']> & {
          fixture_id: string;
          team_id: string;
        };
        Update: Partial<Database['public']['Tables']['match_sheets']['Row']>;
      };
      match_sheet_entries: {
        Row: {
          id: string;
          match_sheet_id: string;
          team_id: string;
          entry_type:
            | 'player'
            | 'borrowed_player'
            | 'guest_player'
            | 'coach'
            | 'manager'
            | 'official'
            | 'non_accredited_referee';
          team_membership_id: string | null;
          person_id: string | null;
          origin_team_id: string | null;
          display_name: string;
          role_label: string | null;
          jersey_number: number | null;
          lineup_status: 'available' | 'starting' | 'bench' | 'withdrawn';
          is_captain: boolean;
          is_goalkeeper: boolean;
          is_id_verified: boolean;
          note: string | null;
          created_by_person_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['match_sheet_entries']['Row']> & {
          match_sheet_id: string;
          team_id: string;
          entry_type:
            | 'player'
            | 'borrowed_player'
            | 'guest_player'
            | 'coach'
            | 'manager'
            | 'official'
            | 'non_accredited_referee';
          display_name: string;
        };
        Update: Partial<Database['public']['Tables']['match_sheet_entries']['Row']>;
      };
      fixture_official_appointments: {
        Row: {
          id: string;
          fixture_id: string;
          official_person_id: string;
          official_role: string;
          appointing_org_id: string | null;
          referee_branch_org_id: string | null;
          status: string;
          scheduled_payment_cents: number | null;
          payment_status: string;
          is_self_allocated: boolean;
          offered_at: string | null;
          accepted_at: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          source_system: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['fixture_official_appointments']['Row']> & {
          fixture_id: string;
          official_person_id: string;
          official_role: string;
        };
        Update: Partial<Database['public']['Tables']['fixture_official_appointments']['Row']>;
      };

      external_match_submissions: {
        Row: {
          id: string;
          source_id: string;
          fixture_id: string;
          external_match_id: string;
          submission_hash: string;
          idempotency_key: string;
          submission_sequence: number;
          submitted_by_external_ref: string | null;
          payload: Json;
          status: string;
          review_state: string;
          is_latest: boolean;
          received_at: string;
          applied_at: string | null;
          conflict_summary: Json;
          supersedes_submission_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['external_match_submissions']['Row']> & {
          source_id: string;
          fixture_id: string;
          external_match_id: string;
          submission_hash: string;
          idempotency_key: string;
        };
        Update: Partial<Database['public']['Tables']['external_match_submissions']['Row']>;
      };
      ingestion_logs: {
        Row: {
          id: string;
          submission_id: string;
          level: 'debug' | 'info' | 'warning' | 'error';
          message: string;
          detail: Json;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['ingestion_logs']['Row']> & {
          submission_id: string;
          level: 'debug' | 'info' | 'warning' | 'error';
          message: string;
        };
        Update: Partial<Database['public']['Tables']['ingestion_logs']['Row']>;
      };
      fixture_result_summaries: {
        Row: {
          fixture_id: string;
          home_score: number;
          away_score: number;
          status: string;
          review_state: string;
          submitted_by_person_id: string | null;
          submitted_by_appointment_id: string | null;
          latest_submission_id: string | null;
          source_system: string;
          decided_at: string | null;
          published_at: string | null;
          locked_at: string | null;
          locked_by_person_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['fixture_result_summaries']['Row']> & {
          fixture_id: string;
        };
        Update: Partial<Database['public']['Tables']['fixture_result_summaries']['Row']>;
      };
      match_event_log: {
        Row: {
          id: string;
          fixture_id: string;
          ingestion_submission_id: string | null;
          source_system: string;
          source_event_id: string | null;
          idempotency_key: string | null;
          review_state: string;
          event_type: string;
          period_key: string;
          match_minute: number | null;
          occurred_at: string;
          team_id: string | null;
          participant_person_id: string | null;
          appointment_id: string | null;
          payload: Json;
          created_by_person_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['match_event_log']['Row']> & {
          fixture_id: string;
          event_type: string;
        };
        Update: Partial<Database['public']['Tables']['match_event_log']['Row']>;
      };
      match_reports: {
        Row: {
          id: string;
          fixture_id: string;
          ingestion_submission_id: string | null;
          report_type: string;
          status: string;
          visibility: string;
          title: string;
          body: string;
          minute: number | null;
          subject_person_id: string | null;
          submitted_by_person_id: string | null;
          submitted_by_appointment_id: string | null;
          source_system: string;
          payload: Json;
          submitted_at: string | null;
          resolved_at: string | null;
          resolved_by_person_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['match_reports']['Row']> & {
          fixture_id: string;
          report_type: string;
          title: string;
          body: string;
        };
        Update: Partial<Database['public']['Tables']['match_reports']['Row']>;
      };
      fixture_review_flags: {
        Row: {
          id: string;
          fixture_id: string;
          submission_id: string | null;
          flag_type: string;
          review_state: string;
          title: string;
          detail: string | null;
          raised_by_person_id: string | null;
          resolved_by_person_id: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['fixture_review_flags']['Row']> & {
          fixture_id: string;
          flag_type: string;
          title: string;
        };
        Update: Partial<Database['public']['Tables']['fixture_review_flags']['Row']>;
      };
      notification_queue: {
        Row: {
          id: string;
          recipient_auth_user_id: string;
          recipient_person_id: string | null;
          channel: 'push' | 'email' | 'in_app';
          topic: string;
          title: string;
          body: string;
          payload: Json;
          dedupe_key: string | null;
          status: 'queued' | 'processing' | 'sent' | 'failed' | 'cancelled';
          queued_at: string;
          processed_at: string | null;
          error_message: string | null;
        };
        Insert: Partial<Database['public']['Tables']['notification_queue']['Row']> & {
          recipient_auth_user_id: string;
          topic: string;
          title: string;
          body: string;
        };
        Update: Partial<Database['public']['Tables']['notification_queue']['Row']>;
      };
      device_tokens: {
        Row: {
          id: string;
          auth_user_id: string;
          platform: string;
          push_token: string;
          metadata: Json;
          last_seen_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['device_tokens']['Row']> & {
          auth_user_id: string;
          platform: string;
          push_token: string;
        };
        Update: Partial<Database['public']['Tables']['device_tokens']['Row']>;
      };
    };
    Views: {
      v_my_role_contexts: {
        Row: {
          role_assignment_id: string;
          person_id: string;
          person_name: string;
          role: RoleKey;
          organization_id: string;
          organization_name: string;
          team_id: string | null;
          team_name: string | null;
          is_active: boolean;
        };
      };
      v_followable_catalog: {
        Row: {
          target_type: 'organization' | 'competition' | 'team' | 'fixture';
          target_id: string;
          label: string;
          subtitle: string | null;
          slug: string;
          metadata: Json;
        };
      };
      v_public_fixtures: {
        Row: {
          id: string;
          competition_id: string;
          competition_name: string;
          competition_slug: string;
          round_number: number | null;
          round_label: string;
          kickoff_at: string;
          lifecycle_status: string;
          public_visibility: string;
          venue_name: string | null;
          home_team_id: string;
          home_team_name: string;
          away_team_id: string;
          away_team_name: string;
          home_score: number | null;
          away_score: number | null;
          result_status: string | null;
          is_followed_by_me: boolean;
        };
      };
      v_fixture_match_centre: {
        Row: {
          fixture_id: string;
          competition_name: string;
          competition_slug: string;
          round_label: string;
          kickoff_at: string;
          lifecycle_status: string;
          venue_name: string | null;
          home_team_id: string;
          home_team_name: string;
          away_team_id: string;
          away_team_name: string;
          home_score: number | null;
          away_score: number | null;
          result_status: string | null;
          result_review_state: string | null;
          home_lineup: Json;
          away_lineup: Json;
          appointments: Json;
          events: Json;
          can_manage_home_sheet: boolean;
          can_manage_away_sheet: boolean;
          can_submit_result: boolean;
        };
      };
      v_competition_standings: {
        Row: {
          competition_id: string;
          team_id: string;
          team_name: string;
          played: number;
          wins: number;
          draws: number;
          losses: number;
          goals_for: number;
          goals_against: number;
          goal_difference: number;
          points: number;
          standing_position: number;
        };
      };
      v_my_referee_assignments: {
        Row: {
          appointment_id: string;
          fixture_id: string;
          official_role: string;
          status: string;
          payment_status: string;
          scheduled_payment_cents: number | null;
          kickoff_at: string;
          home_team_name: string;
          away_team_name: string;
          competition_name: string;
          venue_name: string | null;
          result_status: string | null;
        };
      };
      v_review_queue: {
        Row: {
          review_flag_id: string;
          fixture_id: string;
          flag_type: string;
          review_state: string;
          title: string;
          detail: string | null;
          created_at: string;
          submission_id: string | null;
          submission_status: string | null;
          submission_review_state: string | null;
          received_at: string | null;
          competition_name: string;
          home_team_name: string;
          away_team_name: string;
        };
      };
      v_team_roster: {
        Row: {
          team_membership_id: string;
          team_id: string;
          team_name: string;
          person_id: string;
          display_name: string;
          team_role: string;
          status: string;
          registration_status: string;
          squad_number: number | null;
          start_date: string | null;
          end_date: string | null;
        };
      };
    };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Views<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row'];
