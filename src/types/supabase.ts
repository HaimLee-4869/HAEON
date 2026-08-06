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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          acknowledged_at: string | null
          assigned_profile_id: string | null
          created_at: string
          device_id: string | null
          haenyeo_id: string | null
          id: string
          location: unknown
          message: string
          occurred_at: string
          resolved_at: string | null
          response_started_at: string | null
          severity: string
          status: string
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          acknowledged_at?: string | null
          assigned_profile_id?: string | null
          created_at?: string
          device_id?: string | null
          haenyeo_id?: string | null
          id?: string
          location?: unknown
          message: string
          occurred_at: string
          resolved_at?: string | null
          response_started_at?: string | null
          severity: string
          status?: string
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          assigned_profile_id?: string | null
          created_at?: string
          device_id?: string | null
          haenyeo_id?: string | null
          id?: string
          location?: unknown
          message?: string
          occurred_at?: string
          resolved_at?: string | null
          response_started_at?: string | null
          severity?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_assigned_profile_id_fkey"
            columns: ["assigned_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_haenyeo_id_fkey"
            columns: ["haenyeo_id"]
            isOneToOne: false
            referencedRelation: "haenyeo"
            referencedColumns: ["id"]
          },
        ]
      }
      device_locations: {
        Row: {
          activity_status: string
          created_at: string
          device_id: string
          emergency_button: boolean
          haenyeo_id: string
          id: string
          latitude: number
          location: unknown
          longitude: number
          measured_at: string
          raw_payload: Json | null
          sequence_number: number | null
          signal_strength: number | null
          speed_kmh: number | null
        }
        Insert: {
          activity_status: string
          created_at?: string
          device_id: string
          emergency_button?: boolean
          haenyeo_id: string
          id?: string
          latitude: number
          location: unknown
          longitude: number
          measured_at: string
          raw_payload?: Json | null
          sequence_number?: number | null
          signal_strength?: number | null
          speed_kmh?: number | null
        }
        Update: {
          activity_status?: string
          created_at?: string
          device_id?: string
          emergency_button?: boolean
          haenyeo_id?: string
          id?: string
          latitude?: number
          location?: unknown
          longitude?: number
          measured_at?: string
          raw_payload?: Json | null
          sequence_number?: number | null
          signal_strength?: number | null
          speed_kmh?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_locations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_locations_haenyeo_id_fkey"
            columns: ["haenyeo_id"]
            isOneToOne: false
            referencedRelation: "haenyeo"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          assigned_haenyeo_id: string | null
          battery_level: number | null
          created_at: string
          device_code: string
          device_type: string
          id: string
          last_communicated_at: string | null
          network_type: string
          status: string
          updated_at: string
        }
        Insert: {
          assigned_haenyeo_id?: string | null
          battery_level?: number | null
          created_at?: string
          device_code: string
          device_type: string
          id?: string
          last_communicated_at?: string | null
          network_type: string
          status: string
          updated_at?: string
        }
        Update: {
          assigned_haenyeo_id?: string | null
          battery_level?: number | null
          created_at?: string
          device_code?: string
          device_type?: string
          id?: string
          last_communicated_at?: string | null
          network_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "devices_assigned_haenyeo_id_fkey"
            columns: ["assigned_haenyeo_id"]
            isOneToOne: false
            referencedRelation: "haenyeo"
            referencedColumns: ["id"]
          },
        ]
      }
      haenyeo: {
        Row: {
          activity_region: string
          created_at: string
          display_name: string
          emergency_contact: string | null
          id: string
          organization_id: string
          status: string
          updated_at: string
          user_code: string
          user_type: string
        }
        Insert: {
          activity_region: string
          created_at?: string
          display_name: string
          emergency_contact?: string | null
          id?: string
          organization_id: string
          status?: string
          updated_at?: string
          user_code: string
          user_type: string
        }
        Update: {
          activity_region?: string
          created_at?: string
          display_name?: string
          emergency_contact?: string | null
          id?: string
          organization_id?: string
          status?: string
          updated_at?: string
          user_code?: string
          user_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "haenyeo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          profile_id: string
          role: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          profile_id: string
          role: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          profile_id?: string
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          region: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          region: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          region?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      risk_scores: {
        Row: {
          calculated_at: string
          created_at: string
          device_id: string
          factors: Json
          haenyeo_id: string
          id: string
          level: string
          score: number
        }
        Insert: {
          calculated_at: string
          created_at?: string
          device_id: string
          factors?: Json
          haenyeo_id: string
          id?: string
          level: string
          score: number
        }
        Update: {
          calculated_at?: string
          created_at?: string
          device_id?: string
          factors?: Json
          haenyeo_id?: string
          id?: string
          level?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "risk_scores_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "risk_scores_haenyeo_id_fkey"
            columns: ["haenyeo_id"]
            isOneToOne: false
            referencedRelation: "haenyeo"
            referencedColumns: ["id"]
          },
        ]
      }
      work_sessions: {
        Row: {
          created_at: string
          departure_location: unknown
          device_id: string
          ended_at: string | null
          haenyeo_id: string
          id: string
          returned_safely: boolean | null
          started_at: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          departure_location?: unknown
          device_id: string
          ended_at?: string | null
          haenyeo_id: string
          id?: string
          returned_safely?: boolean | null
          started_at: string
          status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          departure_location?: unknown
          device_id?: string
          ended_at?: string | null
          haenyeo_id?: string
          id?: string
          returned_safely?: boolean | null
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_sessions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_sessions_haenyeo_id_fkey"
            columns: ["haenyeo_id"]
            isOneToOne: false
            referencedRelation: "haenyeo"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ingest_telemetry: {
        Args: {
          p_activity_status: string
          p_alerts: Json
          p_battery_level: number | null
          p_device_code: string
          p_emergency_button: boolean
          p_latitude: number
          p_longitude: number
          p_measured_at: string
          p_raw_payload: Json
          p_risk_factors: Json
          p_risk_level: string
          p_risk_score: number
          p_sequence_number: number
          p_signal_strength: number | null
          p_speed_kmh: number | null
          p_user_code: string
        }
        Returns: Json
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
    Enums: {},
  },
} as const

