export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          email: string;
          avatar_url: string | null;
          member_number: number;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          avatar_url?: string | null;
          member_number?: never;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          avatar_url?: string | null;
          member_number?: never;
          created_at?: string;
        };
        Relationships: [];
      };
      public_profiles: {
        Row: {
          id: string;
          name: string;
          avatar_url: string | null;
          member_number: number;
        };
        Insert: {
          id: string;
          name: string;
          avatar_url?: string | null;
          member_number: number;
        };
        Update: {
          id?: string;
          name?: string;
          avatar_url?: string | null;
          member_number?: number;
        };
        Relationships: [];
      };
      receipts: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          category: string;
          frequency_type: Database["public"]["Enums"]["frequency_type"];
          frequency_target: number;
          visibility: Database["public"]["Enums"]["receipt_visibility"];
          stake_notify_friends: boolean;
          stake_money_amount: number | null;
          proof_required: boolean;
          status: Database["public"]["Enums"]["receipt_status"];
          start_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          category: string;
          frequency_type: Database["public"]["Enums"]["frequency_type"];
          frequency_target?: number;
          visibility?: Database["public"]["Enums"]["receipt_visibility"];
          stake_notify_friends?: boolean;
          stake_money_amount?: number | null;
          proof_required?: boolean;
          status?: Database["public"]["Enums"]["receipt_status"];
          start_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          category?: string;
          frequency_type?: Database["public"]["Enums"]["frequency_type"];
          frequency_target?: number;
          visibility?: Database["public"]["Enums"]["receipt_visibility"];
          stake_notify_friends?: boolean;
          stake_money_amount?: number | null;
          proof_required?: boolean;
          status?: Database["public"]["Enums"]["receipt_status"];
          start_date?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      receipt_logs: {
        Row: {
          id: string;
          receipt_id: string;
          user_id: string;
          log_date: string;
          status: Database["public"]["Enums"]["log_status"];
          proof_type: Database["public"]["Enums"]["proof_type"];
          proof_url: string | null;
          note: string | null;
          verified_status: Database["public"]["Enums"]["verified_status"];
          ai_confidence_score: number | null;
          ai_review_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          receipt_id: string;
          user_id: string;
          log_date: string;
          status: Database["public"]["Enums"]["log_status"];
          proof_type?: Database["public"]["Enums"]["proof_type"];
          proof_url?: string | null;
          note?: string | null;
          verified_status?: Database["public"]["Enums"]["verified_status"];
          ai_confidence_score?: number | null;
          ai_review_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          receipt_id?: string;
          user_id?: string;
          log_date?: string;
          status?: Database["public"]["Enums"]["log_status"];
          proof_type?: Database["public"]["Enums"]["proof_type"];
          proof_url?: string | null;
          note?: string | null;
          verified_status?: Database["public"]["Enums"]["verified_status"];
          ai_confidence_score?: number | null;
          ai_review_reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      feed_events: {
        Row: {
          id: string;
          user_id: string;
          receipt_id: string;
          event_type: Database["public"]["Enums"]["feed_event_type"];
          visibility: Database["public"]["Enums"]["feed_visibility"];
          headline: string;
          metadata: Json;
          ranking_metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          receipt_id: string;
          event_type: Database["public"]["Enums"]["feed_event_type"];
          visibility: Database["public"]["Enums"]["feed_visibility"];
          headline: string;
          metadata?: Json;
          ranking_metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          receipt_id?: string;
          event_type?: Database["public"]["Enums"]["feed_event_type"];
          visibility?: Database["public"]["Enums"]["feed_visibility"];
          headline?: string;
          metadata?: Json;
          ranking_metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          id: string;
          requester_id: string;
          recipient_id: string;
          status: Database["public"]["Enums"]["friendship_status"];
          created_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          recipient_id: string;
          status?: Database["public"]["Enums"]["friendship_status"];
          created_at?: string;
        };
        Update: {
          id?: string;
          requester_id?: string;
          recipient_id?: string;
          status?: Database["public"]["Enums"]["friendship_status"];
          created_at?: string;
        };
        Relationships: [];
      };
      feed_event_respects: {
        Row: {
          id: string;
          feed_event_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          feed_event_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          feed_event_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      active_receipt_count: {
        Args: { target_user_id: string };
        Returns: number;
      };
      enforce_three_active_receipts: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      prevent_friendship_participant_changes: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      prevent_profile_email_changes: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      prevent_receipt_log_ledger_changes: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      find_profile_by_email: {
        Args: { search_email: string };
        Returns: {
          id: string;
          name: string;
          avatar_url: string | null;
          member_number: number;
        }[];
      };
      handle_new_user: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      sync_public_profile: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
    };
    Enums: {
      frequency_type: "daily" | "weekly" | "custom";
      receipt_visibility: "private" | "friends" | "public";
      receipt_status: "active" | "archived";
      log_status: "logged" | "missed";
      proof_type: "manual" | "photo" | "integration" | "ai_verified";
      verified_status: "unverified" | "pending" | "verified" | "rejected";
      feed_event_type:
        | "logged"
        | "missed"
        | "streak_milestone"
        | "streak_broken"
        | "weekly_summary"
        | "new_receipt";
      feed_visibility: "friends" | "public";
      friendship_status: "pending" | "accepted" | "blocked";
    };
    CompositeTypes: Record<string, never>;
  };
};
