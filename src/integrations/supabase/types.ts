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
      fee_structures: {
        Row: {
          base_rate: number
          hourly_rate: number
          id: number
          max_daily: number
          vehicle_type: string
        }
        Insert: {
          base_rate: number
          hourly_rate: number
          id?: number
          max_daily: number
          vehicle_type: string
        }
        Update: {
          base_rate?: number
          hourly_rate?: number
          id?: number
          max_daily?: number
          vehicle_type?: string
        }
        Relationships: []
      }
      parking_history: {
        Row: {
          created_at: string | null
          entry_time: string
          exit_time: string
          fee: number
          id: number
          slot_id: string
          user_id: string
          vehicle_id: number
        }
        Insert: {
          created_at?: string | null
          entry_time: string
          exit_time: string
          fee: number
          id?: number
          slot_id: string
          user_id: string
          vehicle_id: number
        }
        Update: {
          created_at?: string | null
          entry_time?: string
          exit_time?: string
          fee?: number
          id?: number
          slot_id?: string
          user_id?: string
          vehicle_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "parking_history_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "parking_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parking_history_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      parking_slots: {
        Row: {
          entry_time: string | null
          id: string
          status: Database["public"]["Enums"]["parking_slot_status"]
          type: Database["public"]["Enums"]["parking_slot_type"]
          vehicle_id: number | null
        }
        Insert: {
          entry_time?: string | null
          id: string
          status?: Database["public"]["Enums"]["parking_slot_status"]
          type?: Database["public"]["Enums"]["parking_slot_type"]
          vehicle_id?: number | null
        }
        Update: {
          entry_time?: string | null
          id?: string
          status?: Database["public"]["Enums"]["parking_slot_status"]
          type?: Database["public"]["Enums"]["parking_slot_type"]
          vehicle_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "parking_slots_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      parking_types: {
        Row: {
          available_for: string[]
          description: string
          id: string
          multiplier: number
          name: string
        }
        Insert: {
          available_for: string[]
          description: string
          id: string
          multiplier: number
          name: string
        }
        Update: {
          available_for?: string[]
          description?: string
          id?: string
          multiplier?: number
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string | null
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      vehicle_types: {
        Row: {
          base_rate: number
          id: string
          max_height: number | null
          max_length: number | null
          name: string
        }
        Insert: {
          base_rate: number
          id: string
          max_height?: number | null
          max_length?: number | null
          name: string
        }
        Update: {
          base_rate?: number
          id?: string
          max_height?: number | null
          max_length?: number | null
          name?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          color: string | null
          created_at: string | null
          id: number
          model: string
          plate_number: string
          type: Database["public"]["Enums"]["vehicle_type"]
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: number
          model: string
          plate_number: string
          type: Database["public"]["Enums"]["vehicle_type"]
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: number
          model?: string
          plate_number?: string
          type?: Database["public"]["Enums"]["vehicle_type"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      parking_slot_status: "available" | "occupied" | "reserved"
      parking_slot_type: "regular" | "vip" | "disabled"
      user_role: "customer" | "admin"
      vehicle_type: "car" | "motorcycle" | "e-bike" | "truck"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
