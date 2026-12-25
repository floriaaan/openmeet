export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      alerts: {
        Row: {
          body: string
          created_at: string
          id: number
          is_active: boolean
          level: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: never
          is_active?: boolean
          level?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: never
          is_active?: boolean
          level?: string
          title?: string
        }
        Relationships: []
      }
      app_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_admins_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          target_id: string
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          target_id: string
          target_table: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          target_id?: string
          target_table?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          id: string
          position: number
        }
        Update: {
          id?: string
          position?: number
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_message_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_message_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participants: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participants_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          attachment_name: string | null
          attachment_path: string | null
          category_id: string
          created_at: string
          description: string
          ends_at: string | null
          external_url: string | null
          group_id: string
          host_id: string
          id: string
          is_private: boolean
          latitude: number | null
          location_label: string | null
          longitude: number | null
          name: string
          participant_count: number
          picture_path: string | null
          slug: string
          starts_at: string
          time_zone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_path?: string | null
          category_id?: string
          created_at?: string
          description?: string
          ends_at?: string | null
          external_url?: string | null
          group_id: string
          host_id?: string
          id?: string
          is_private?: boolean
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          name: string
          participant_count?: number
          picture_path?: string | null
          slug?: string
          starts_at: string
          time_zone?: string
          updated_at?: string
        }
        Update: {
          attachment_name?: string | null
          attachment_path?: string | null
          category_id?: string
          created_at?: string
          description?: string
          ends_at?: string | null
          external_url?: string | null
          group_id?: string
          host_id?: string
          id?: string
          is_private?: boolean
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          name?: string
          participant_count?: number
          picture_path?: string | null
          slug?: string
          starts_at?: string
          time_zone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_host_id_fkey"
            columns: ["host_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_events: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_events_event_id_fkey"
            columns: ["event_id"]
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_events_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_groups: {
        Row: {
          created_at: string
          group_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_groups_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_groups_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_invites: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          group_id: string
          id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string
          group_id: string
          id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          group_id?: string
          id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_invites_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invites_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          created_at: string
          group_id: string
          role: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          category_id: string
          created_at: string
          description: string
          id: string
          is_private: boolean
          latitude: number | null
          location_label: string | null
          longitude: number | null
          member_count: number
          name: string
          owner_id: string
          slug: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string
          created_at?: string
          description?: string
          id?: string
          is_private?: boolean
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          member_count?: number
          name: string
          owner_id?: string
          slug?: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string
          id?: string
          is_private?: boolean
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          member_count?: number
          name?: string
          owner_id?: string
          slug?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_category_id_fkey"
            columns: ["category_id"]
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_owner_id_fkey"
            columns: ["owner_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: number
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: never
          sender_id?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: never
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscriptions: {
        Row: {
          created_at: string
          email: string
          id: string
          locale: string
          name: string | null
          token_expires_at: string | null
          token_hash: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          locale?: string
          name?: string | null
          token_expires_at?: string | null
          token_hash?: string | null
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          locale?: string
          name?: string | null
          token_expires_at?: string | null
          token_hash?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          conversation_id: string | null
          created_at: string
          event_id: string | null
          group_id: string | null
          id: number
          kind: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          conversation_id?: string | null
          created_at?: string
          event_id?: string | null
          group_id?: string | null
          id?: never
          kind: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          actor_id?: string | null
          conversation_id?: string | null
          created_at?: string
          event_id?: string | null
          group_id?: string | null
          id?: never
          kind?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          phone: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          phone?: string | null
          user_id: string
        }
        Update: {
          phone?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          bio: string
          created_at: string
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          full_name: string
          id: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string
          event_id: string | null
          group_id: string | null
          id: number
          message_excerpt: string | null
          message_id: number | null
          reason: string
          reported_user_id: string | null
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          event_id?: string | null
          group_id?: string | null
          id?: never
          message_excerpt?: string | null
          message_id?: number | null
          reason: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          created_at?: string
          details?: string
          event_id?: string | null
          group_id?: string | null
          id?: never
          message_excerpt?: string | null
          message_id?: number | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_event_id_fkey"
            columns: ["event_id"]
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { token: string }; Returns: string }
      accept_member: {
        Args: { target_group: string; target_user: string }
        Returns: undefined
      }
      add_conversation_member: {
        Args: { target_conversation: string; target_user: string }
        Returns: undefined
      }
      admin_add: { Args: { email: string }; Returns: undefined }
      admin_delete_user: { Args: { target: string }; Returns: undefined }
      admin_open_group: { Args: { target_group: string }; Returns: string }
      admin_open_report: { Args: { report: number }; Returns: string }
      admin_remove: { Args: { target: string }; Returns: undefined }
      admin_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          details: string
          id: number
          is_private: boolean
          kind: string
          message_excerpt: string
          person_id: string
          person_name: string
          reason: string
          reporter_name: string
          resolved_at: string
          target_name: string
          target_slug: string
        }[]
      }
      admin_resolve_report: { Args: { report: number }; Returns: undefined }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      create_invite: { Args: { target_group: string }; Returns: string }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      events_nearby: {
        Args: { lat: number; lon: number; radius_km: number }
        Returns: {
          attachment_name: string | null
          attachment_path: string | null
          category_id: string
          created_at: string
          description: string
          ends_at: string | null
          external_url: string | null
          group_id: string
          host_id: string
          id: string
          is_private: boolean
          latitude: number | null
          location_label: string | null
          longitude: number | null
          name: string
          participant_count: number
          picture_path: string | null
          slug: string
          starts_at: string
          time_zone: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      group_teaser: {
        Args: { group_slug: string }
        Returns: {
          my_status: string
          name: string
        }[]
      }
      groups_nearby: {
        Args: { lat: number; lon: number; radius_km: number }
        Returns: {
          category_id: string
          created_at: string
          description: string
          id: string
          is_private: boolean
          latitude: number | null
          location_label: string | null
          longitude: number | null
          member_count: number
          name: string
          owner_id: string
          slug: string
          tags: string[]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "groups"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      hit_rate_limit: {
        Args: { limit_key: string; max_hits: number; per_seconds: number }
        Returns: boolean
      }
      join_group: { Args: { group_slug: string }; Returns: string }
      leave_conversation: {
        Args: { target_conversation: string }
        Returns: undefined
      }
      leave_group: { Args: { target_group: string }; Returns: undefined }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_by: string
          id: string
          is_unread: boolean
          last_message: string
          last_message_at: string
          last_sender_id: string
          members: Json
        }[]
      }
      remove_member: {
        Args: { target_group: string; target_user: string }
        Returns: undefined
      }
      revoke_invites: { Args: { target_group: string }; Returns: undefined }
      search_changes: {
        Args: { max_items: number }
        Returns: {
          doc: Json
          item_id: string
          kind: string
          seq: number
        }[]
      }
      search_contacts: {
        Args: { search: string }
        Returns: {
          avatar_path: string
          full_name: string
          id: string
        }[]
      }
      search_done: { Args: { done: number[] }; Returns: undefined }
      search_queue_everything: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      set_member_role: {
        Args: { new_role: string; target_group: string; target_user: string }
        Returns: undefined
      }
      start_conversation: {
        Args: { first_message: string; member_ids: string[] }
        Returns: string
      }
      viewer: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          full_name: string
          id: string
          is_admin: boolean
          unread_count: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
