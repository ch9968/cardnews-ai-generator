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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string
          encrypted_key: string
          id: string
          key_hint: string
          provider: string
          total_cost_usd: number
          user_id: string
        }
        Insert: {
          created_at?: string
          encrypted_key: string
          id?: string
          key_hint: string
          provider: string
          total_cost_usd?: number
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_key?: string
          id?: string
          key_hint?: string
          provider?: string
          total_cost_usd?: number
          user_id?: string
        }
        Relationships: []
      }
      api_usage: {
        Row: {
          card_news_id: string | null
          cost_usd: number
          created_at: string
          date: string
          id: string
          input_tokens: number
          model: string
          output_tokens: number
          provider: string
          user_id: string
        }
        Insert: {
          card_news_id?: string | null
          cost_usd?: number
          created_at?: string
          date?: string
          id?: string
          input_tokens?: number
          model: string
          output_tokens?: number
          provider: string
          user_id: string
        }
        Update: {
          card_news_id?: string | null
          cost_usd?: number
          created_at?: string
          date?: string
          id?: string
          input_tokens?: number
          model?: string
          output_tokens?: number
          provider?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_card_news_id_fkey"
            columns: ["card_news_id"]
            isOneToOne: false
            referencedRelation: "card_news"
            referencedColumns: ["id"]
          },
        ]
      }
      card_news: {
        Row: {
          approved_at: string | null
          created_at: string
          error_message: string | null
          generated_at: string
          generation_progress: number
          id: string
          is_auto_gen: boolean
          publish_time: string | null
          published_at: string | null
          revision_note: string | null
          slide_count: number
          source_urls: Json | null
          status: string
          title: string
          topic: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          error_message?: string | null
          generated_at?: string
          generation_progress?: number
          id?: string
          is_auto_gen?: boolean
          publish_time?: string | null
          published_at?: string | null
          revision_note?: string | null
          slide_count?: number
          source_urls?: Json | null
          status?: string
          title: string
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          error_message?: string | null
          generated_at?: string
          generation_progress?: number
          id?: string
          is_auto_gen?: boolean
          publish_time?: string | null
          published_at?: string | null
          revision_note?: string | null
          slide_count?: number
          source_urls?: Json | null
          status?: string
          title?: string
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      card_slides: {
        Row: {
          body: string | null
          card_news_id: string
          category_tag: string | null
          created_at: string
          font_size_body: number
          font_size_heading: number
          gradient_angle: number
          gradient_from: string
          gradient_to: string
          heading: string
          id: string
          image_prompt: string | null
          image_url: string | null
          slide_index: number
          slide_type: string
          text_color: string
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string | null
          card_news_id: string
          category_tag?: string | null
          created_at?: string
          font_size_body?: number
          font_size_heading?: number
          gradient_angle?: number
          gradient_from?: string
          gradient_to?: string
          heading: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          slide_index: number
          slide_type?: string
          text_color?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          card_news_id?: string
          category_tag?: string | null
          created_at?: string
          font_size_body?: number
          font_size_heading?: number
          gradient_angle?: number
          gradient_from?: string
          gradient_to?: string
          heading?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          slide_index?: number
          slide_type?: string
          text_color?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_slides_card_news_id_fkey"
            columns: ["card_news_id"]
            isOneToOne: false
            referencedRelation: "card_news"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sources: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          language: string | null
          name: string
          template_id: string | null
          url: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          name: string
          template_id?: string | null
          url: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          name?: string
          template_id?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_sources_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          auto_gen_enabled: boolean
          created_at: string
          daily_count: number
          id: string
          publish_slots: string[]
          template_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_gen_enabled?: boolean
          created_at?: string
          daily_count?: number
          id?: string
          publish_slots?: string[]
          template_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_gen_enabled?: boolean
          created_at?: string
          daily_count?: number
          id?: string
          publish_slots?: string[]
          template_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "settings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          brand_description: string | null
          brand_keywords: string[] | null
          brand_name: string | null
          content_domain: string | null
          created_at: string | null
          design_config: Json
          id: string
          name: string
          slug: string
          target_audience: string
          target_mindset: string
          updated_at: string | null
        }
        Insert: {
          brand_description?: string | null
          brand_keywords?: string[] | null
          brand_name?: string | null
          content_domain?: string | null
          created_at?: string | null
          design_config?: Json
          id?: string
          name: string
          slug: string
          target_audience?: string
          target_mindset?: string
          updated_at?: string | null
        }
        Update: {
          brand_description?: string | null
          brand_keywords?: string[] | null
          brand_name?: string | null
          content_domain?: string | null
          created_at?: string | null
          design_config?: Json
          id?: string
          name?: string
          slug?: string
          target_audience?: string
          target_mindset?: string
          updated_at?: string | null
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
