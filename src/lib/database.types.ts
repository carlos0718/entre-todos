// This file was auto-generated. Do not edit.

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
      contributions: {
        Row: {
          amount: number | null
          created_at: string
          event_id: string
          id: string
          item_id: string | null
          kind: Database["public"]["Enums"]["contribution_kind"]
          note: string | null
          resolved_at: string | null
          resolved_by: string | null
          shared: boolean
          status: Database["public"]["Enums"]["contribution_status"]
          user_id: string
          wish: string | null
        }
        Insert: {
          amount?: number | null
          created_at?: string
          event_id: string
          id?: string
          item_id?: string | null
          kind: Database["public"]["Enums"]["contribution_kind"]
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          shared?: boolean
          status: Database["public"]["Enums"]["contribution_status"]
          user_id: string
          wish?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          event_id?: string
          id?: string
          item_id?: string | null
          kind?: Database["public"]["Enums"]["contribution_kind"]
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          shared?: boolean
          status?: Database["public"]["Enums"]["contribution_status"]
          user_id?: string
          wish?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contributions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_item_id_event_id_fkey"
            columns: ["item_id", "event_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id", "event_id"]
          },
          {
            foreignKeyName: "contributions_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_media: {
        Row: {
          caption: string | null
          created_at: string
          created_by: string
          event_id: string
          id: string
          photo_path: string | null
          video_path: string | null
          youtube_id: string | null
        }
        Insert: {
          caption?: string | null
          created_at?: string
          created_by?: string
          event_id: string
          id?: string
          photo_path?: string | null
          video_path?: string | null
          youtube_id?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          photo_path?: string | null
          video_path?: string | null
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_media_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_media_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_members: {
        Row: {
          contact_name: string | null
          contact_phone: string | null
          event_id: string
          is_contact: boolean
          joined_at: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Insert: {
          contact_name?: string | null
          contact_phone?: string | null
          event_id: string
          is_contact?: boolean
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          contact_name?: string | null
          contact_phone?: string | null
          event_id?: string
          is_contact?: boolean
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_secrets: {
        Row: {
          event_id: string
          invite_code: string
        }
        Insert: {
          event_id: string
          invite_code: string
        }
        Update: {
          event_id?: string
          invite_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_secrets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          contact_message: string | null
          cover_id: string | null
          created_at: string
          created_by: string
          currency: string
          description: string | null
          family_name: string
          family_slug: string
          has_pool: boolean
          id: string
          is_surprise: boolean
          name: string
          payment_alias: string | null
          payment_holder: string | null
          sections: string[]
          show_cover: boolean
          show_decor: boolean
          slug: string
          story_title: string | null
          target_date: string | null
          theme: string
        }
        Insert: {
          contact_message?: string | null
          cover_id?: string | null
          created_at?: string
          created_by: string
          currency?: string
          description?: string | null
          family_name: string
          family_slug: string
          has_pool?: boolean
          id?: string
          is_surprise?: boolean
          name: string
          payment_alias?: string | null
          payment_holder?: string | null
          sections?: string[]
          show_cover?: boolean
          show_decor?: boolean
          slug: string
          story_title?: string | null
          target_date?: string | null
          theme?: string
        }
        Update: {
          contact_message?: string | null
          cover_id?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          description?: string | null
          family_name?: string
          family_slug?: string
          has_pool?: boolean
          id?: string
          is_surprise?: boolean
          name?: string
          payment_alias?: string | null
          payment_holder?: string | null
          sections?: string[]
          show_cover?: boolean
          show_decor?: boolean
          slug?: string
          story_title?: string | null
          target_date?: string | null
          theme?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_cover_fk"
            columns: ["cover_id", "id"]
            isOneToOne: false
            referencedRelation: "event_media"
            referencedColumns: ["id", "event_id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      files: {
        Row: {
          created_at: string
          created_by: string
          event_id: string
          kind: string
          path: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          event_id: string
          kind: string
          path: string
        }
        Update: {
          created_at?: string
          created_by?: string
          event_id?: string
          kind?: string
          path?: string
        }
        Relationships: [
          {
            foreignKeyName: "files_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          approval: Database["public"]["Enums"]["item_approval"]
          created_at: string
          created_by: string
          description: string | null
          event_id: string
          icon: string | null
          id: string
          important: boolean
          link: string | null
          name: string
          photo_path: string | null
          photo_url: string | null
          price_estimate: number | null
          priority: Database["public"]["Enums"]["item_priority"]
          purchase: Database["public"]["Enums"]["item_purchase"]
          room: Database["public"]["Enums"]["item_room"]
        }
        Insert: {
          approval?: Database["public"]["Enums"]["item_approval"]
          created_at?: string
          created_by?: string
          description?: string | null
          event_id: string
          icon?: string | null
          id?: string
          important?: boolean
          link?: string | null
          name: string
          photo_path?: string | null
          photo_url?: string | null
          price_estimate?: number | null
          priority?: Database["public"]["Enums"]["item_priority"]
          purchase?: Database["public"]["Enums"]["item_purchase"]
          room?: Database["public"]["Enums"]["item_room"]
        }
        Update: {
          approval?: Database["public"]["Enums"]["item_approval"]
          created_at?: string
          created_by?: string
          description?: string | null
          event_id?: string
          icon?: string | null
          id?: string
          important?: boolean
          link?: string | null
          name?: string
          photo_path?: string | null
          photo_url?: string | null
          price_estimate?: number | null
          priority?: Database["public"]["Enums"]["item_priority"]
          purchase?: Database["public"]["Enums"]["item_purchase"]
          room?: Database["public"]["Enums"]["item_room"]
        }
        Relationships: [
          {
            foreignKeyName: "items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      pool_allocations: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          event_id: string
          id: string
          item_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by: string
          event_id: string
          id?: string
          item_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pool_allocations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pool_allocations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pool_allocations_item_id_event_id_fkey"
            columns: ["item_id", "event_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id", "event_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      work_stages: {
        Row: {
          event_id: string
          id: string
          name: string
          position: number
          status: Database["public"]["Enums"]["stage_status"]
          updated_at: string
        }
        Insert: {
          event_id: string
          id?: string
          name: string
          position?: number
          status?: Database["public"]["Enums"]["stage_status"]
          updated_at?: string
        }
        Update: {
          event_id?: string
          id?: string
          name?: string
          position?: number
          status?: Database["public"]["Enums"]["stage_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_stages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      work_updates: {
        Row: {
          body: string
          created_at: string
          created_by: string
          event_id: string
          id: string
          photo_path: string | null
          video_path: string | null
          youtube_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string
          event_id: string
          id?: string
          photo_path?: string | null
          video_path?: string | null
          youtube_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          photo_path?: string | null
          video_path?: string | null
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_updates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_updates_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      allocate_pool: {
        Args: { p_amount: number; p_item_id: string }
        Returns: string
      }
      cancel_contribution: { Args: { p_id: string }; Returns: undefined }
      change_currency: {
        Args: {
          p_divide?: boolean
          p_event_id: string
          p_from: string
          p_rate?: number
          p_to: string
        }
        Returns: undefined
      }
      claim_gift: {
        Args: { p_item_id: string; p_note?: string }
        Returns: string
      }
      confirm_contribution: { Args: { p_id: string }; Returns: undefined }
      create_event: {
        Args: {
          p_currency?: string
          p_family_name: string
          p_family_slug: string
          p_has_pool?: boolean
          p_is_surprise?: boolean
          p_name: string
          p_payment_alias?: string
          p_payment_holder?: string
          p_slug: string
          p_target_date?: string
          p_theme?: string
        }
        Returns: string
      }
      declare_money: {
        Args: {
          p_amount: number
          p_event_id: string
          p_note?: string
          p_wish?: string
        }
        Returns: string
      }
      delete_item: { Args: { p_item_id: string }; Returns: undefined }
      get_event_board: { Args: { p_event_id: string }; Returns: Json }
      get_invite_code: { Args: { p_event_id: string }; Returns: string }
      join_event: {
        Args: { p_code: string; p_family_slug: string; p_slug: string }
        Returns: string
      }
      join_gift: { Args: { p_item_id: string }; Returns: string }
      open_gift: { Args: { p_item_id: string }; Returns: undefined }
      release_gift: { Args: { p_item_id: string }; Returns: undefined }
      remove_allocation: { Args: { p_id: string }; Returns: undefined }
      remove_contact: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: undefined
      }
      remove_member: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: undefined
      }
      rotate_invite: { Args: { p_event_id: string }; Returns: string }
      save_avatar: { Args: { p_url: string }; Returns: undefined }
      set_contact: {
        Args: { p_event_id: string; p_phone?: string; p_user_id: string }
        Returns: undefined
      }
      set_member_role: {
        Args: {
          p_event_id: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      start_shared_gift: {
        Args: { p_item_id: string; p_note?: string }
        Returns: string
      }
    }
    Enums: {
      contribution_kind: "gift" | "money"
      contribution_status: "reserved" | "declared" | "confirmed" | "cancelled"
      item_approval: "suggested" | "published" | "rejected"
      item_priority: "essential" | "later"
      item_purchase: "pending" | "bought" | "delivered"
      item_room:
        | "cocina"
        | "living"
        | "comedor"
        | "dormitorio"
        | "bano"
        | "lavadero"
        | "general"
        | "ropa"
        | "paseo"
        | "comida"
        | "decoracion"
        | "musica"
        | "regalos"
        | "viaje"
      member_role: "admin" | "member"
      stage_status: "pending" | "in_progress" | "done"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalAmplify">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      contribution_kind: ["gift", "money"],
      contribution_status: ["reserved", "declared", "confirmed", "cancelled"],
      item_approval: ["suggested", "published", "rejected"],
      item_priority: ["essential", "later"],
      item_purchase: ["pending", "bought", "delivered"],
      item_room: [
        "cocina",
        "living",
        "comedor",
        "dormitorio",
        "bano",
        "lavadero",
        "general",
        "ropa",
        "paseo",
        "comida",
        "decoracion",
        "musica",
        "regalos",
        "viaje",
      ],
      member_role: ["admin", "member"],
      stage_status: ["pending", "in_progress", "done"],
    },
  },
} as const
