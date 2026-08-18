export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          id: string
          notes: string | null
          pet_id: string
          price: number | null
          professional: string | null
          professional_id: string | null
          service_category: Database["public"]["Enums"]["service_category"]
          status: string
          type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          notes?: string | null
          pet_id: string
          price?: number | null
          professional?: string | null
          professional_id?: string | null
          service_category?: Database["public"]["Enums"]["service_category"]
          status?: string
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          notes?: string | null
          pet_id?: string
          price?: number | null
          professional?: string | null
          professional_id?: string | null
          service_category?: Database["public"]["Enums"]["service_category"]
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          demo_provider_id: string | null
          id: string
          message: string
          name: string
          pet_id: string | null
          professional_id: string | null
          service_category: Database["public"]["Enums"]["service_category"]
          status: string
          subject: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          demo_provider_id?: string | null
          id?: string
          message: string
          name: string
          pet_id?: string | null
          professional_id?: string | null
          service_category?: Database["public"]["Enums"]["service_category"]
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          demo_provider_id?: string | null
          id?: string
          message?: string
          name?: string
          pet_id?: string | null
          professional_id?: string | null
          service_category?: Database["public"]["Enums"]["service_category"]
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_messages_demo_provider_id_fkey"
            columns: ["demo_provider_id"]
            isOneToOne: false
            referencedRelation: "demo_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_messages_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_providers: {
        Row: {
          bio: string | null
          category: Database["public"]["Enums"]["service_category"]
          city: string | null
          created_at: string
          full_name: string
          headline: string
          home_service: boolean
          id: string
          price_from: number | null
          published: boolean
          updated_at: string
        }
        Insert: {
          bio?: string | null
          category?: Database["public"]["Enums"]["service_category"]
          city?: string | null
          created_at?: string
          full_name: string
          headline?: string
          home_service?: boolean
          id?: string
          price_from?: number | null
          published?: boolean
          updated_at?: string
        }
        Update: {
          bio?: string | null
          category?: Database["public"]["Enums"]["service_category"]
          city?: string | null
          created_at?: string
          full_name?: string
          headline?: string
          home_service?: boolean
          id?: string
          price_from?: number | null
          published?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      pets: {
        Row: {
          birth_date: string | null
          breed: string | null
          created_at: string
          id: string
          name: string
          owner_id: string
          species: string
        }
        Insert: {
          birth_date?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id: string
          species?: string
        }
        Update: {
          birth_date?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          species?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      provider_contacts: {
        Row: {
          created_at: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_profiles: {
        Row: {
          bio: string | null
          category: Database["public"]["Enums"]["service_category"]
          city: string | null
          created_at: string
          display_name: string | null
          headline: string
          home_service: boolean
          id: string
          org_type: string
          price_from: number | null
          published: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          bio?: string | null
          category?: Database["public"]["Enums"]["service_category"]
          city?: string | null
          created_at?: string
          display_name?: string | null
          headline?: string
          home_service?: boolean
          id?: string
          org_type?: string
          price_from?: number | null
          published?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string | null
          category?: Database["public"]["Enums"]["service_category"]
          city?: string | null
          created_at?: string
          display_name?: string | null
          headline?: string
          home_service?: boolean
          id?: string
          org_type?: string
          price_from?: number | null
          published?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          id: string
          period: string
          pet_count: number
          plan: string
          provider: string | null
          provider_subscription_id: string | null
          renews_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          period: string
          pet_count: number
          plan: string
          provider?: string | null
          provider_subscription_id?: string | null
          renews_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          period?: string
          pet_count?: number
          plan?: string
          provider?: string | null
          provider_subscription_id?: string | null
          renews_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vaccines: {
        Row: {
          applied_by: string | null
          applied_date: string
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          name: string
          next_date: string
          pet_id: string
        }
        Insert: {
          applied_by?: string | null
          applied_date: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          name: string
          next_date: string
          pet_id: string
        }
        Update: {
          applied_by?: string | null
          applied_date?: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          name?: string
          next_date?: string
          pet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaccines_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      marketplace_providers: {
        Row: {
          bio: string | null
          category: Database["public"]["Enums"]["service_category"] | null
          city: string | null
          full_name: string | null
          headline: string | null
          home_service: boolean | null
          id: string | null
          is_demo: boolean | null
          price_from: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      claim_professional_account: {
        Args: {
          _category?: Database["public"]["Enums"]["service_category"]
          _city?: string
          _display_name?: string
          _org_type?: string
          _user_id: string
        }
        Returns: undefined
      }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "tutor" | "profissional" | "admin"
      service_category: "veterinario" | "banho_tosa" | "ambos"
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
      app_role: ["tutor", "profissional", "admin"],
      service_category: ["veterinario", "banho_tosa", "ambos"],
    },
  },
} as const
