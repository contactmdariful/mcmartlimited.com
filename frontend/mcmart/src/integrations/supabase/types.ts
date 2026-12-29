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
      abandoned_checkouts: {
        Row: {
          cart_data: Json | null
          cart_items: Json
          cart_total: number
          converted_order_id: string | null
          created_at: string
          customer_address: string | null
          customer_name: string | null
          customer_phone: string | null
          device_id: string | null
          hash: string | null
          id: string
          ip_address: string | null
          landing_page_id: string | null
          metadata: Json | null
          recovered: boolean
          recovered_order_id: string | null
          shipping_area: string | null
          shipping_district: string | null
          shipping_zone: string | null
          source: string | null
          step_reached: string
          subtotal: number | null
          total: number | null
          updated_at: string
          user_agent: string | null
        }
        Insert: {
          cart_data?: Json | null
          cart_items?: Json
          cart_total?: number
          converted_order_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          device_id?: string | null
          hash?: string | null
          id?: string
          ip_address?: string | null
          landing_page_id?: string | null
          metadata?: Json | null
          recovered?: boolean
          recovered_order_id?: string | null
          shipping_area?: string | null
          shipping_district?: string | null
          shipping_zone?: string | null
          source?: string | null
          step_reached?: string
          subtotal?: number | null
          total?: number | null
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          cart_data?: Json | null
          cart_items?: Json
          cart_total?: number
          converted_order_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          device_id?: string | null
          hash?: string | null
          id?: string
          ip_address?: string | null
          landing_page_id?: string | null
          metadata?: Json | null
          recovered?: boolean
          recovered_order_id?: string | null
          shipping_area?: string | null
          shipping_district?: string | null
          shipping_zone?: string | null
          source?: string | null
          step_reached?: string
          subtotal?: number | null
          total?: number | null
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_checkouts_converted_order_id_fkey"
            columns: ["converted_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_checkouts_converted_order_id_fkey"
            columns: ["converted_order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "abandoned_checkouts_recovered_order_id_fkey"
            columns: ["recovered_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_checkouts_recovered_order_id_fkey"
            columns: ["recovered_order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      ad_attribution_events: {
        Row: {
          action_source: string | null
          ctwa_clid: string | null
          event_type: string
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          id: string
          ip_address: unknown
          landing_url: string | null
          messaging_channel: string | null
          occurred_at: string
          payload: Json
          phone: string | null
          product_id: string | null
          referrer: string | null
          session_id: string
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          action_source?: string | null
          ctwa_clid?: string | null
          event_type: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          id?: string
          ip_address?: unknown
          landing_url?: string | null
          messaging_channel?: string | null
          occurred_at?: string
          payload?: Json
          phone?: string | null
          product_id?: string | null
          referrer?: string | null
          session_id: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          action_source?: string | null
          ctwa_clid?: string | null
          event_type?: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          id?: string
          ip_address?: unknown
          landing_url?: string | null
          messaging_channel?: string | null
          occurred_at?: string
          payload?: Json
          phone?: string | null
          product_id?: string | null
          referrer?: string | null
          session_id?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      anomaly_detection_logs: {
        Row: {
          actual_value: Json | null
          anomaly_type: string
          auto_fixed: boolean
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          expected_value: Json | null
          fix_action: string | null
          id: string
          resolved_at: string | null
          severity: string
          status: string
        }
        Insert: {
          actual_value?: Json | null
          anomaly_type: string
          auto_fixed?: boolean
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          expected_value?: Json | null
          fix_action?: string | null
          id?: string
          resolved_at?: string | null
          severity?: string
          status?: string
        }
        Update: {
          actual_value?: Json | null
          anomaly_type?: string
          auto_fixed?: boolean
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          expected_value?: Json | null
          fix_action?: string | null
          id?: string
          resolved_at?: string | null
          severity?: string
          status?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          created_at: string
          display_order: number
          expires_at: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          position: string | null
          sort_order: number
          starts_at: string | null
          subtitle_en: string | null
          title: string | null
          title_en: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          position?: string | null
          sort_order?: number
          starts_at?: string | null
          subtitle_en?: string | null
          title?: string | null
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          position?: string | null
          sort_order?: number
          starts_at?: string | null
          subtitle_en?: string | null
          title?: string | null
          title_en?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      blocked_entries: {
        Row: {
          blocked_by: string | null
          created_at: string
          entry_type: string | null
          expires_at: string | null
          id: string
          reason: string | null
          type: string | null
          value: string
        }
        Insert: {
          blocked_by?: string | null
          created_at?: string
          entry_type?: string | null
          expires_at?: string | null
          id?: string
          reason?: string | null
          type?: string | null
          value: string
        }
        Update: {
          blocked_by?: string | null
          created_at?: string
          entry_type?: string | null
          expires_at?: string | null
          id?: string
          reason?: string | null
          type?: string | null
          value?: string
        }
        Relationships: []
      }
      branding: {
        Row: {
          accent_color: string | null
          address: string | null
          contact_email: string | null
          contact_phone: string | null
          facebook_url: string | null
          favicon_url: string | null
          id: string
          logo_url: string | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          og_image_url: string | null
          primary_color: string | null
          secondary_color: string | null
          site_name: string | null
          site_name_bn: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        Insert: {
          accent_color?: string | null
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          id?: string
          logo_url?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          site_name?: string | null
          site_name_bn?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          accent_color?: string | null
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          facebook_url?: string | null
          favicon_url?: string | null
          id?: string
          logo_url?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          site_name?: string | null
          site_name_bn?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      brands: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      call_click_events: {
        Row: {
          ad_id: string | null
          adset_id: string | null
          button_location: string | null
          campaign_id: string | null
          clicked_at: string
          error_message: string | null
          event_id: string | null
          event_source_url: string | null
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          id: string
          ip_address: string | null
          landing_page_slug: string | null
          meta_contact_sent: boolean
          meta_response: Json | null
          normalized_phone: string | null
          phone_number: string | null
          product_id: string | null
          product_slug: string | null
          session_id: string
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          ad_id?: string | null
          adset_id?: string | null
          button_location?: string | null
          campaign_id?: string | null
          clicked_at?: string
          error_message?: string | null
          event_id?: string | null
          event_source_url?: string | null
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          id?: string
          ip_address?: string | null
          landing_page_slug?: string | null
          meta_contact_sent?: boolean
          meta_response?: Json | null
          normalized_phone?: string | null
          phone_number?: string | null
          product_id?: string | null
          product_slug?: string | null
          session_id: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          ad_id?: string | null
          adset_id?: string | null
          button_location?: string | null
          campaign_id?: string | null
          clicked_at?: string
          error_message?: string | null
          event_id?: string | null
          event_source_url?: string | null
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          id?: string
          ip_address?: string | null
          landing_page_slug?: string | null
          meta_contact_sent?: boolean
          meta_response?: Json | null
          normalized_phone?: string | null
          phone_number?: string | null
          product_id?: string | null
          product_slug?: string | null
          session_id?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      campaign_revenue_stats: {
        Row: {
          gross_revenue: number
          id: string
          net_revenue: number
          order_count: number
          stat_date: string
          updated_at: string
          utm_campaign: string
          utm_medium: string
          utm_source: string
        }
        Insert: {
          gross_revenue?: number
          id?: string
          net_revenue?: number
          order_count?: number
          stat_date: string
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
        }
        Update: {
          gross_revenue?: number
          id?: string
          net_revenue?: number
          order_count?: number
          stat_date?: string
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string | null
          name_bn: string | null
          name_en: string | null
          parent_id: string | null
          slug: string
          sort_order: number
          type: Database["public"]["Enums"]["category_type"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string | null
          name_bn?: string | null
          name_en?: string | null
          parent_id?: string | null
          slug: string
          sort_order?: number
          type?: Database["public"]["Enums"]["category_type"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string | null
          name_bn?: string | null
          name_en?: string | null
          parent_id?: string | null
          slug?: string
          sort_order?: number
          type?: Database["public"]["Enums"]["category_type"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      colors: {
        Row: {
          created_at: string
          hex_code: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          hex_code: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          hex_code?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      coupon_usage: {
        Row: {
          coupon_id: string
          created_at: string
          customer_phone: string | null
          discount_amount: number
          id: string
          order_id: string | null
        }
        Insert: {
          coupon_id: string
          created_at?: string
          customer_phone?: string | null
          discount_amount?: number
          id?: string
          order_id?: string | null
        }
        Update: {
          coupon_id?: string
          created_at?: string
          customer_phone?: string | null
          discount_amount?: number
          id?: string
          order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_usage_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_discount: number | null
          min_order_amount: number | null
          per_customer_limit: number | null
          starts_at: string | null
          updated_at: string
          usage_count: number
          usage_limit: number | null
        }
        Insert: {
          code: string
          created_at?: string
          discount_type: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_order_amount?: number | null
          per_customer_limit?: number | null
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_order_amount?: number | null
          per_customer_limit?: number | null
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Relationships: []
      }
      courier_api_logs: {
        Row: {
          action: string
          created_at: string
          error_message: string | null
          id: string
          provider: string
          request_payload: Json | null
          response_payload: Json | null
          status_code: number | null
          success: boolean
        }
        Insert: {
          action: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean
        }
        Update: {
          action?: string
          created_at?: string
          error_message?: string | null
          id?: string
          provider?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean
        }
        Relationships: []
      }
      courier_failure_logs: {
        Row: {
          action: string
          created_at: string
          error_code: string
          error_details: Json | null
          http_status: number | null
          id: string
          ip: string | null
          order_id: string | null
          payload: Json | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          error_code: string
          error_details?: Json | null
          http_status?: number | null
          id?: string
          ip?: string | null
          order_id?: string | null
          payload?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          error_code?: string
          error_details?: Json | null
          http_status?: number | null
          id?: string
          ip?: string | null
          order_id?: string | null
          payload?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      courier_provider_settings: {
        Row: {
          base_url: string | null
          created_at: string
          credentials: Json
          enabled: boolean
          id: string
          mode: string
          provider: string
          settings: Json
          status: string | null
          updated_at: string
        }
        Insert: {
          base_url?: string | null
          created_at?: string
          credentials?: Json
          enabled?: boolean
          id?: string
          mode?: string
          provider: string
          settings?: Json
          status?: string | null
          updated_at?: string
        }
        Update: {
          base_url?: string | null
          created_at?: string
          credentials?: Json
          enabled?: boolean
          id?: string
          mode?: string
          provider?: string
          settings?: Json
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      courier_retry_logs: {
        Row: {
          attempt_number: number
          courier: string | null
          created_at: string
          details: Json | null
          error: string | null
          id: string
          order_id: string | null
          resolved_at: string | null
          status: string
        }
        Insert: {
          attempt_number?: number
          courier?: string | null
          created_at?: string
          details?: Json | null
          error?: string | null
          id?: string
          order_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          attempt_number?: number
          courier?: string | null
          created_at?: string
          details?: Json | null
          error?: string | null
          id?: string
          order_id?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: []
      }
      courier_settings: {
        Row: {
          auto_create_on_confirm: boolean
          created_at: string
          default_delivery_type: number
          default_item_type: number
          default_provider: string
          default_special_instruction: string | null
          default_weight: number
          enabled: boolean
          id: string
          manual_create_enabled: boolean
          pickup_address: string | null
          sender_name: string | null
          sender_phone: string | null
          updated_at: string
        }
        Insert: {
          auto_create_on_confirm?: boolean
          created_at?: string
          default_delivery_type?: number
          default_item_type?: number
          default_provider?: string
          default_special_instruction?: string | null
          default_weight?: number
          enabled?: boolean
          id?: string
          manual_create_enabled?: boolean
          pickup_address?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          updated_at?: string
        }
        Update: {
          auto_create_on_confirm?: boolean
          created_at?: string
          default_delivery_type?: number
          default_item_type?: number
          default_provider?: string
          default_special_instruction?: string | null
          default_weight?: number
          enabled?: boolean
          id?: string
          manual_create_enabled?: boolean
          pickup_address?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      couriers: {
        Row: {
          api_base_url: string | null
          api_key: string | null
          api_provider: string | null
          api_secret: string | null
          code: string | null
          config: Json | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          slug: string | null
          updated_at: string
          webhook_secret: string | null
        }
        Insert: {
          api_base_url?: string | null
          api_key?: string | null
          api_provider?: string | null
          api_secret?: string | null
          code?: string | null
          config?: Json | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          slug?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Update: {
          api_base_url?: string | null
          api_key?: string | null
          api_provider?: string | null
          api_secret?: string | null
          code?: string | null
          config?: Json | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          slug?: string | null
          updated_at?: string
          webhook_secret?: string | null
        }
        Relationships: []
      }
      customer_otps: {
        Row: {
          attempts: number
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          phone: string
          verified_at: string | null
        }
        Insert: {
          attempts?: number
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          phone: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          phone?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          area: string | null
          block_reason: string | null
          cancelled_orders: number
          city: string | null
          created_at: string
          deleted_at: string | null
          delivered_orders: number
          district: string | null
          email: string | null
          id: string
          ip_address: string | null
          is_blocked: boolean
          is_deleted: boolean
          is_verified: boolean
          metadata: Json | null
          name: string
          notes: string | null
          phone: string
          rating: number | null
          returned_orders: number
          risk_score: number | null
          successful_orders: number
          total_orders: number
          total_spent: number
          updated_at: string
        }
        Insert: {
          address?: string | null
          area?: string | null
          block_reason?: string | null
          cancelled_orders?: number
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_orders?: number
          district?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          is_blocked?: boolean
          is_deleted?: boolean
          is_verified?: boolean
          metadata?: Json | null
          name: string
          notes?: string | null
          phone: string
          rating?: number | null
          returned_orders?: number
          risk_score?: number | null
          successful_orders?: number
          total_orders?: number
          total_spent?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          area?: string | null
          block_reason?: string | null
          cancelled_orders?: number
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_orders?: number
          district?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          is_blocked?: boolean
          is_deleted?: boolean
          is_verified?: boolean
          metadata?: Json | null
          name?: string
          notes?: string | null
          phone?: string
          rating?: number | null
          returned_orders?: number
          risk_score?: number | null
          successful_orders?: number
          total_orders?: number
          total_spent?: number
          updated_at?: string
        }
        Relationships: []
      }
      daily_revenue_stats: {
        Row: {
          cancelled_count: number
          confirmed_count: number
          delivered_count: number
          gross_revenue: number
          net_revenue: number
          order_count: number
          refunded_count: number
          shipped_count: number
          stat_date: string
          updated_at: string
        }
        Insert: {
          cancelled_count?: number
          confirmed_count?: number
          delivered_count?: number
          gross_revenue?: number
          net_revenue?: number
          order_count?: number
          refunded_count?: number
          shipped_count?: number
          stat_date: string
          updated_at?: string
        }
        Update: {
          cancelled_count?: number
          confirmed_count?: number
          delivered_count?: number
          gross_revenue?: number
          net_revenue?: number
          order_count?: number
          refunded_count?: number
          shipped_count?: number
          stat_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      expense_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_recurring: boolean
          name: string | null
          name_en: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          name?: string | null
          name_en?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          name?: string | null
          name_en?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          expense_date: string
          id: string
          is_paid: boolean
          payment_method: string | null
          receipt_url: string | null
          reference: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          is_paid?: boolean
          payment_method?: string | null
          receipt_url?: string | null
          reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          is_paid?: boolean
          payment_method?: string | null
          receipt_url?: string | null
          reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      footer_links: {
        Row: {
          category: string | null
          created_at: string
          display_order: number
          group_name_en: string | null
          id: string
          is_active: boolean
          sort_order: number
          title: string | null
          title_en: string | null
          url: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          display_order?: number
          group_name_en?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string | null
          title_en?: string | null
          url: string
        }
        Update: {
          category?: string | null
          created_at?: string
          display_order?: number
          group_name_en?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string | null
          title_en?: string | null
          url?: string
        }
        Relationships: []
      }
      footer_settings: {
        Row: {
          about_text: string | null
          about_text_en: string | null
          contact_address: string | null
          contact_email: string | null
          contact_phone: string | null
          copyright_text: string | null
          copyright_text_en: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          payment_icons: string[] | null
          payment_methods: string | null
          social_links: Json | null
          tiktok_url: string | null
          updated_at: string
          whatsapp_message: string | null
          whatsapp_number: string | null
          youtube_url: string | null
        }
        Insert: {
          about_text?: string | null
          about_text_en?: string | null
          contact_address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          copyright_text_en?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          payment_icons?: string[] | null
          payment_methods?: string | null
          social_links?: Json | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_message?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Update: {
          about_text?: string | null
          about_text_en?: string | null
          contact_address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          copyright_text_en?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          payment_icons?: string[] | null
          payment_methods?: string | null
          social_links?: Json | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_message?: string | null
          whatsapp_number?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      fraud_check_cache: {
        Row: {
          cached_at: string
          checked_at: string
          courier_data: Json | null
          delivered_orders: number | null
          expires_at: string | null
          failed_deliveries: number | null
          id: string
          is_fallback: boolean
          phone: string
          rating: number | null
          raw_response: Json | null
          returned_orders: number | null
          source: string | null
          successful_deliveries: number | null
          total_deliveries: number | null
          total_orders: number | null
          updated_at: string
        }
        Insert: {
          cached_at?: string
          checked_at?: string
          courier_data?: Json | null
          delivered_orders?: number | null
          expires_at?: string | null
          failed_deliveries?: number | null
          id?: string
          is_fallback?: boolean
          phone: string
          rating?: number | null
          raw_response?: Json | null
          returned_orders?: number | null
          source?: string | null
          successful_deliveries?: number | null
          total_deliveries?: number | null
          total_orders?: number | null
          updated_at?: string
        }
        Update: {
          cached_at?: string
          checked_at?: string
          courier_data?: Json | null
          delivered_orders?: number | null
          expires_at?: string | null
          failed_deliveries?: number | null
          id?: string
          is_fallback?: boolean
          phone?: string
          rating?: number | null
          raw_response?: Json | null
          returned_orders?: number | null
          source?: string | null
          successful_deliveries?: number | null
          total_deliveries?: number | null
          total_orders?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      fraud_check_logs: {
        Row: {
          action_taken: string
          advance_amount: number | null
          advance_required: boolean
          blocked_reason: string | null
          created_at: string
          customer_type: string
          delivered_orders: number | null
          id: string
          ip_address: string | null
          metadata: Json
          order_id: string | null
          otp_required: boolean
          otp_satisfied: boolean | null
          phone: string
          success_rate: number | null
          threshold: number | null
          total_orders: number | null
          user_agent: string | null
        }
        Insert: {
          action_taken: string
          advance_amount?: number | null
          advance_required?: boolean
          blocked_reason?: string | null
          created_at?: string
          customer_type: string
          delivered_orders?: number | null
          id?: string
          ip_address?: string | null
          metadata?: Json
          order_id?: string | null
          otp_required?: boolean
          otp_satisfied?: boolean | null
          phone: string
          success_rate?: number | null
          threshold?: number | null
          total_orders?: number | null
          user_agent?: string | null
        }
        Update: {
          action_taken?: string
          advance_amount?: number | null
          advance_required?: boolean
          blocked_reason?: string | null
          created_at?: string
          customer_type?: string
          delivered_orders?: number | null
          id?: string
          ip_address?: string | null
          metadata?: Json
          order_id?: string | null
          otp_required?: boolean
          otp_satisfied?: boolean | null
          phone?: string
          success_rate?: number | null
          threshold?: number | null
          total_orders?: number | null
          user_agent?: string | null
        }
        Relationships: []
      }
      income_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string | null
          name_en: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          name_en?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          name_en?: string | null
        }
        Relationships: []
      }
      incomes: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          income_date: string
          reference: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          income_date?: string
          reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          income_date?: string
          reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incomes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "income_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_campaign_map: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string | null
          campaign_name: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          landing_page_slug: string
          notes: string | null
          product_id: string | null
          updated_at: string
        }
        Insert: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          landing_page_slug: string
          notes?: string | null
          product_id?: string | null
          updated_at?: string
        }
        Update: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          landing_page_slug?: string
          notes?: string | null
          product_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      landing_page_sections: {
        Row: {
          content: Json
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          landing_page_id: string | null
          product_id: string | null
          section_type: string
          sort_order: number
          title: string | null
          updated_at: string
        }
        Insert: {
          content?: Json
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          landing_page_id?: string | null
          product_id?: string | null
          section_type: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          content?: Json
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          landing_page_id?: string | null
          product_id?: string | null
          section_type?: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_page_sections_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_settings: {
        Row: {
          homepage_product_id: string | null
          id: string
          key: string
          updated_at: string
          value: Json | null
        }
        Insert: {
          homepage_product_id?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: Json | null
        }
        Update: {
          homepage_product_id?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "landing_settings_homepage_product_id_fkey"
            columns: ["homepage_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_reconciliation_logs: {
        Row: {
          created_at: string
          db_value: number | null
          details: Json
          event_id: string | null
          id: string
          meta_value: number | null
          mismatch_type: string
          order_id: string | null
          order_number: string | null
          resolved: boolean
          revenue_diff: number | null
          run_at: string
        }
        Insert: {
          created_at?: string
          db_value?: number | null
          details?: Json
          event_id?: string | null
          id?: string
          meta_value?: number | null
          mismatch_type: string
          order_id?: string | null
          order_number?: string | null
          resolved?: boolean
          revenue_diff?: number | null
          run_at?: string
        }
        Update: {
          created_at?: string
          db_value?: number | null
          details?: Json
          event_id?: string | null
          id?: string
          meta_value?: number | null
          mismatch_type?: string
          order_id?: string | null
          order_number?: string | null
          resolved?: boolean
          revenue_diff?: number | null
          run_at?: string
        }
        Relationships: []
      }
      meta_sync_queue: {
        Row: {
          attempts: number
          created_at: string
          event_id: string
          event_name: string
          id: string
          last_error: string | null
          max_attempts: number
          next_attempt_at: string
          order_id: string
          payload: Json
          response: Json | null
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          event_id: string
          event_name: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          order_id: string
          payload?: Json
          response?: Json | null
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_id?: string
          event_name?: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          order_id?: string
          payload?: Json
          response?: Json | null
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_sync_queue_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_sync_queue_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
        }
        Relationships: []
      }
      order_attribution_snapshot: {
        Row: {
          attribution_resolved_from: string
          created_at: string
          currency: string
          discount: number
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          ip_address: unknown
          landing_url: string | null
          order_id: string
          order_number: string | null
          phone: string | null
          product_ids: string[]
          referrer: string | null
          session_id: string | null
          shipping: number
          snapshot_payload: Json
          status_at_snapshot: string | null
          subtotal: number
          total: number
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          attribution_resolved_from?: string
          created_at?: string
          currency?: string
          discount?: number
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          ip_address?: unknown
          landing_url?: string | null
          order_id: string
          order_number?: string | null
          phone?: string | null
          product_ids?: string[]
          referrer?: string | null
          session_id?: string | null
          shipping?: number
          snapshot_payload?: Json
          status_at_snapshot?: string | null
          subtotal?: number
          total?: number
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          attribution_resolved_from?: string
          created_at?: string
          currency?: string
          discount?: number
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          ip_address?: unknown
          landing_url?: string | null
          order_id?: string
          order_number?: string | null
          phone?: string | null
          product_ids?: string[]
          referrer?: string | null
          session_id?: string | null
          shipping?: number
          snapshot_payload?: Json
          status_at_snapshot?: string | null
          subtotal?: number
          total?: number
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_attribution_snapshot_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_attribution_snapshot_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      order_items: {
        Row: {
          color: string | null
          cost_price: number | null
          created_at: string
          id: string
          metadata: Json | null
          order_id: string
          product_id: string | null
          product_image: string | null
          product_name: string
          product_price: number
          quantity: number
          size: string | null
          total: number
          variant_id: string | null
        }
        Insert: {
          color?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          order_id: string
          product_id?: string | null
          product_image?: string | null
          product_name: string
          product_price?: number
          quantity?: number
          size?: string | null
          total?: number
          variant_id?: string | null
        }
        Update: {
          color?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          order_id?: string
          product_id?: string | null
          product_image?: string | null
          product_name?: string
          product_price?: number
          quantity?: number
          size?: string | null
          total?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_limit_notifications: {
        Row: {
          blocked_until: string | null
          count: number
          created_at: string
          id: string
          identifier: string
          identifier_type: string
        }
        Insert: {
          blocked_until?: string | null
          count?: number
          created_at?: string
          id?: string
          identifier: string
          identifier_type: string
        }
        Update: {
          blocked_until?: string | null
          count?: number
          created_at?: string
          id?: string
          identifier?: string
          identifier_type?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          admin_notes: string | null
          advance_payment: number
          advance_payment_amount: number | null
          advance_payment_status: string | null
          attribution_data: Json | null
          campaign_name: string | null
          cancelled_at: string | null
          consignment_id: string | null
          coupon_code: string | null
          coupon_id: string | null
          courier_id: string | null
          courier_last_webhook_at: string | null
          courier_name: string | null
          courier_provider: string | null
          courier_status: string | null
          courier_status_raw: string | null
          courier_synced_at: string | null
          created_at: string
          created_via: string | null
          customer_address: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string
          deleted_at: string | null
          delivered_at: string | null
          delivery_status: string | null
          device_id: string | null
          discount_amount: number
          discount_note: string | null
          discount_type: string | null
          due_amount: number
          external_id: string | null
          fbc: string | null
          fbp: string | null
          id: string
          ip_address: string | null
          is_deleted: boolean
          is_flagged: boolean
          landing_page_id: string | null
          metadata: Json | null
          notes: string | null
          order_canceled_event_error: string | null
          order_canceled_event_id: string | null
          order_canceled_event_sent_at: string | null
          order_canceled_event_status: string | null
          order_confirmed_event_error: string | null
          order_confirmed_event_id: string | null
          order_confirmed_event_sent_at: string | null
          order_confirmed_event_status: string | null
          order_number: string | null
          order_returned_event_error: string | null
          order_returned_event_id: string | null
          order_returned_event_sent_at: string | null
          order_returned_event_status: string | null
          order_shipping_event_error: string | null
          order_shipping_event_id: string | null
          order_shipping_event_sent_at: string | null
          order_shipping_event_status: string | null
          order_source: string | null
          paid_amount: number
          payment_method: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          payment_transaction_id: string | null
          purchase_event_error: string | null
          purchase_event_id: string | null
          purchase_event_sent_at: string | null
          purchase_event_status: string
          requires_advance_payment: boolean
          risk_score: number | null
          shipped_at: string | null
          shipping_area: string | null
          shipping_cost: number
          shipping_district: string | null
          shipping_method: string | null
          shipping_zone: string | null
          source: string | null
          status: Database["public"]["Enums"]["order_status"]
          status_locked: boolean
          subtotal: number
          total: number
          tracking_code: string | null
          tracking_number: string | null
          tracking_url: string | null
          traffic_medium: string | null
          traffic_source: string | null
          updated_at: string
          user_agent: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          admin_notes?: string | null
          advance_payment?: number
          advance_payment_amount?: number | null
          advance_payment_status?: string | null
          attribution_data?: Json | null
          campaign_name?: string | null
          cancelled_at?: string | null
          consignment_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          courier_id?: string | null
          courier_last_webhook_at?: string | null
          courier_name?: string | null
          courier_provider?: string | null
          courier_status?: string | null
          courier_status_raw?: string | null
          courier_synced_at?: string | null
          created_at?: string
          created_via?: string | null
          customer_address: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_status?: string | null
          device_id?: string | null
          discount_amount?: number
          discount_note?: string | null
          discount_type?: string | null
          due_amount?: number
          external_id?: string | null
          fbc?: string | null
          fbp?: string | null
          id?: string
          ip_address?: string | null
          is_deleted?: boolean
          is_flagged?: boolean
          landing_page_id?: string | null
          metadata?: Json | null
          notes?: string | null
          order_canceled_event_error?: string | null
          order_canceled_event_id?: string | null
          order_canceled_event_sent_at?: string | null
          order_canceled_event_status?: string | null
          order_confirmed_event_error?: string | null
          order_confirmed_event_id?: string | null
          order_confirmed_event_sent_at?: string | null
          order_confirmed_event_status?: string | null
          order_number?: string | null
          order_returned_event_error?: string | null
          order_returned_event_id?: string | null
          order_returned_event_sent_at?: string | null
          order_returned_event_status?: string | null
          order_shipping_event_error?: string | null
          order_shipping_event_id?: string | null
          order_shipping_event_sent_at?: string | null
          order_shipping_event_status?: string | null
          order_source?: string | null
          paid_amount?: number
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          payment_transaction_id?: string | null
          purchase_event_error?: string | null
          purchase_event_id?: string | null
          purchase_event_sent_at?: string | null
          purchase_event_status?: string
          requires_advance_payment?: boolean
          risk_score?: number | null
          shipped_at?: string | null
          shipping_area?: string | null
          shipping_cost?: number
          shipping_district?: string | null
          shipping_method?: string | null
          shipping_zone?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_locked?: boolean
          subtotal?: number
          total?: number
          tracking_code?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          traffic_medium?: string | null
          traffic_source?: string | null
          updated_at?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          admin_notes?: string | null
          advance_payment?: number
          advance_payment_amount?: number | null
          advance_payment_status?: string | null
          attribution_data?: Json | null
          campaign_name?: string | null
          cancelled_at?: string | null
          consignment_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          courier_id?: string | null
          courier_last_webhook_at?: string | null
          courier_name?: string | null
          courier_provider?: string | null
          courier_status?: string | null
          courier_status_raw?: string | null
          courier_synced_at?: string | null
          created_at?: string
          created_via?: string | null
          customer_address?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_status?: string | null
          device_id?: string | null
          discount_amount?: number
          discount_note?: string | null
          discount_type?: string | null
          due_amount?: number
          external_id?: string | null
          fbc?: string | null
          fbp?: string | null
          id?: string
          ip_address?: string | null
          is_deleted?: boolean
          is_flagged?: boolean
          landing_page_id?: string | null
          metadata?: Json | null
          notes?: string | null
          order_canceled_event_error?: string | null
          order_canceled_event_id?: string | null
          order_canceled_event_sent_at?: string | null
          order_canceled_event_status?: string | null
          order_confirmed_event_error?: string | null
          order_confirmed_event_id?: string | null
          order_confirmed_event_sent_at?: string | null
          order_confirmed_event_status?: string | null
          order_number?: string | null
          order_returned_event_error?: string | null
          order_returned_event_id?: string | null
          order_returned_event_sent_at?: string | null
          order_returned_event_status?: string | null
          order_shipping_event_error?: string | null
          order_shipping_event_id?: string | null
          order_shipping_event_sent_at?: string | null
          order_shipping_event_status?: string | null
          order_source?: string | null
          paid_amount?: number
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          payment_transaction_id?: string | null
          purchase_event_error?: string | null
          purchase_event_id?: string | null
          purchase_event_sent_at?: string | null
          purchase_event_status?: string
          requires_advance_payment?: boolean
          risk_score?: number | null
          shipped_at?: string | null
          shipping_area?: string | null
          shipping_cost?: number
          shipping_district?: string | null
          shipping_method?: string | null
          shipping_zone?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_locked?: boolean
          subtotal?: number
          total?: number
          tracking_code?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          traffic_medium?: string | null
          traffic_source?: string | null
          updated_at?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "couriers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_audit_logs: {
        Row: {
          action: string
          created_at: string
          error_message: string | null
          id: string
          ip_address: string | null
          metadata: Json
          outcome: string
          phone: string
          user_agent: string | null
        }
        Insert: {
          action: string
          created_at?: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json
          outcome: string
          phone: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json
          outcome?: string
          phone?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      otp_verifications: {
        Row: {
          consumed_at: string | null
          expires_at: string
          id: string
          ip_address: string | null
          issued_at: string
          phone: string
          token_hash: string
          user_agent: string | null
        }
        Insert: {
          consumed_at?: string | null
          expires_at: string
          id?: string
          ip_address?: string | null
          issued_at?: string
          phone: string
          token_hash: string
          user_agent?: string | null
        }
        Update: {
          consumed_at?: string | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          issued_at?: string
          phone?: string
          token_hash?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      pathao_areas: {
        Row: {
          area_name: string
          home_delivery_available: boolean | null
          id: string
          pathao_area_id: number
          pathao_zone_id: number
          pickup_available: boolean | null
          raw_data: Json | null
          synced_at: string
        }
        Insert: {
          area_name: string
          home_delivery_available?: boolean | null
          id?: string
          pathao_area_id: number
          pathao_zone_id: number
          pickup_available?: boolean | null
          raw_data?: Json | null
          synced_at?: string
        }
        Update: {
          area_name?: string
          home_delivery_available?: boolean | null
          id?: string
          pathao_area_id?: number
          pathao_zone_id?: number
          pickup_available?: boolean | null
          raw_data?: Json | null
          synced_at?: string
        }
        Relationships: []
      }
      pathao_cities: {
        Row: {
          city_name: string
          id: string
          is_active: boolean
          pathao_city_id: number
          raw_data: Json | null
          synced_at: string
        }
        Insert: {
          city_name: string
          id?: string
          is_active?: boolean
          pathao_city_id: number
          raw_data?: Json | null
          synced_at?: string
        }
        Update: {
          city_name?: string
          id?: string
          is_active?: boolean
          pathao_city_id?: number
          raw_data?: Json | null
          synced_at?: string
        }
        Relationships: []
      }
      pathao_location_mappings: {
        Row: {
          created_at: string
          created_by: string | null
          district_name: string
          id: string
          pathao_area_id: number | null
          pathao_area_name: string | null
          pathao_city_id: number
          pathao_city_name: string | null
          pathao_zone_id: number
          pathao_zone_name: string | null
          thana_upazila_name: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          district_name: string
          id?: string
          pathao_area_id?: number | null
          pathao_area_name?: string | null
          pathao_city_id: number
          pathao_city_name?: string | null
          pathao_zone_id: number
          pathao_zone_name?: string | null
          thana_upazila_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          district_name?: string
          id?: string
          pathao_area_id?: number | null
          pathao_area_name?: string | null
          pathao_city_id?: number
          pathao_city_name?: string | null
          pathao_zone_id?: number
          pathao_zone_name?: string | null
          thana_upazila_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pathao_settings: {
        Row: {
          access_token: string | null
          client_id: string | null
          client_secret: string | null
          created_at: string
          default_delivery_type: number
          default_item_type: number
          default_item_weight: number
          default_special_instruction: string | null
          enabled: boolean
          id: string
          manual_store_id: string | null
          mode: string
          password: string | null
          pickup_address: string | null
          refresh_token: string | null
          sender_name: string | null
          sender_phone: string | null
          store_id: string | null
          token_expires_at: string | null
          updated_at: string
          username: string | null
          webhook_auto_update: boolean
          webhook_respect_lock: boolean
          webhook_secret: string | null
        }
        Insert: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          default_delivery_type?: number
          default_item_type?: number
          default_item_weight?: number
          default_special_instruction?: string | null
          enabled?: boolean
          id?: string
          manual_store_id?: string | null
          mode?: string
          password?: string | null
          pickup_address?: string | null
          refresh_token?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          store_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          username?: string | null
          webhook_auto_update?: boolean
          webhook_respect_lock?: boolean
          webhook_secret?: string | null
        }
        Update: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          default_delivery_type?: number
          default_item_type?: number
          default_item_weight?: number
          default_special_instruction?: string | null
          enabled?: boolean
          id?: string
          manual_store_id?: string | null
          mode?: string
          password?: string | null
          pickup_address?: string | null
          refresh_token?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          store_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          username?: string | null
          webhook_auto_update?: boolean
          webhook_respect_lock?: boolean
          webhook_secret?: string | null
        }
        Relationships: []
      }
      pathao_shipments: {
        Row: {
          amount_to_collect: number | null
          created_at: string
          delivery_status: string | null
          id: string
          last_error: string | null
          merchant_order_id: string | null
          order_id: string
          pathao_consignment_id: string | null
          pathao_status: string | null
          raw_request: Json | null
          raw_response: Json | null
          tracking_code: string | null
          updated_at: string
        }
        Insert: {
          amount_to_collect?: number | null
          created_at?: string
          delivery_status?: string | null
          id?: string
          last_error?: string | null
          merchant_order_id?: string | null
          order_id: string
          pathao_consignment_id?: string | null
          pathao_status?: string | null
          raw_request?: Json | null
          raw_response?: Json | null
          tracking_code?: string | null
          updated_at?: string
        }
        Update: {
          amount_to_collect?: number | null
          created_at?: string
          delivery_status?: string | null
          id?: string
          last_error?: string | null
          merchant_order_id?: string | null
          order_id?: string
          pathao_consignment_id?: string | null
          pathao_status?: string | null
          raw_request?: Json | null
          raw_response?: Json | null
          tracking_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pathao_stores: {
        Row: {
          city_id: number | null
          client_id: string | null
          client_id_hash: string | null
          hub_id: number | null
          id: string
          is_active: boolean | null
          is_default_return_store: boolean | null
          is_default_store: boolean | null
          mode: string
          raw_data: Json | null
          store_address: string | null
          store_id: number
          store_name: string
          synced_at: string
          zone_id: number | null
        }
        Insert: {
          city_id?: number | null
          client_id?: string | null
          client_id_hash?: string | null
          hub_id?: number | null
          id?: string
          is_active?: boolean | null
          is_default_return_store?: boolean | null
          is_default_store?: boolean | null
          mode?: string
          raw_data?: Json | null
          store_address?: string | null
          store_id: number
          store_name: string
          synced_at?: string
          zone_id?: number | null
        }
        Update: {
          city_id?: number | null
          client_id?: string | null
          client_id_hash?: string | null
          hub_id?: number | null
          id?: string
          is_active?: boolean | null
          is_default_return_store?: boolean | null
          is_default_store?: boolean | null
          mode?: string
          raw_data?: Json | null
          store_address?: string | null
          store_id?: number
          store_name?: string
          synced_at?: string
          zone_id?: number | null
        }
        Relationships: []
      }
      pathao_tokens: {
        Row: {
          access_token: string | null
          expires_at: string | null
          id: string
          mode: string
          refresh_token: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          expires_at?: string | null
          id?: string
          mode: string
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          expires_at?: string | null
          id?: string
          mode?: string
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pathao_webhook_logs: {
        Row: {
          consignment_id: string | null
          created_at: string
          error: string | null
          event: string | null
          headers: Json | null
          id: string
          payload: Json | null
          processed: boolean
          verified: boolean
        }
        Insert: {
          consignment_id?: string | null
          created_at?: string
          error?: string | null
          event?: string | null
          headers?: Json | null
          id?: string
          payload?: Json | null
          processed?: boolean
          verified?: boolean
        }
        Update: {
          consignment_id?: string | null
          created_at?: string
          error?: string | null
          event?: string | null
          headers?: Json | null
          id?: string
          payload?: Json | null
          processed?: boolean
          verified?: boolean
        }
        Relationships: []
      }
      pathao_zones: {
        Row: {
          id: string
          is_active: boolean
          pathao_city_id: number
          pathao_zone_id: number
          raw_data: Json | null
          synced_at: string
          zone_name: string
        }
        Insert: {
          id?: string
          is_active?: boolean
          pathao_city_id: number
          pathao_zone_id: number
          raw_data?: Json | null
          synced_at?: string
          zone_name: string
        }
        Update: {
          id?: string
          is_active?: boolean
          pathao_city_id?: number
          pathao_zone_id?: number
          raw_data?: Json | null
          synced_at?: string
          zone_name?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          customer_id: string | null
          gateway_response: Json | null
          id: string
          invoice_id: string | null
          order_id: string
          paid_at: string | null
          payment_method: string
          status: string
          transaction_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          customer_id?: string | null
          gateway_response?: Json | null
          id?: string
          invoice_id?: string | null
          order_id: string
          paid_at?: string | null
          payment_method: string
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string | null
          gateway_response?: Json | null
          id?: string
          invoice_id?: string | null
          order_id?: string
          paid_at?: string | null
          payment_method?: string
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      permissions: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          group_name: string | null
          key: string
          label: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          group_name?: string | null
          key: string
          label?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          group_name?: string | null
          key?: string
          label?: string | null
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          category_id: string
          id: string
          product_id: string
        }
        Insert: {
          category_id: string
          id?: string
          product_id: string
        }
        Update: {
          category_id?: string
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string
          product_id: string
          sort_order: number
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          product_id: string
          sort_order?: number
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_name: string
          customer_phone: string | null
          id: string
          image_urls: string[] | null
          is_approved: boolean
          is_featured: boolean
          product_id: string
          rating: number
          review_text: string | null
          sort_order: number
          title: string | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          id?: string
          image_urls?: string[] | null
          is_approved?: boolean
          is_featured?: boolean
          product_id: string
          rating: number
          review_text?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          id?: string
          image_urls?: string[] | null
          is_approved?: boolean
          is_featured?: boolean
          product_id?: string
          rating?: number
          review_text?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_specifications: {
        Row: {
          created_at: string
          display_order: number
          id: string
          product_id: string
          sort_order: number
          spec_key: string
          spec_value: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          product_id: string
          sort_order?: number
          spec_key: string
          spec_value: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          product_id?: string
          sort_order?: number
          spec_key?: string
          spec_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_specifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          color_id: string | null
          compare_price: number | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string | null
          price: number | null
          product_id: string
          size_id: string | null
          sku: string | null
          sku_suffix: string | null
          stock: number
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          color_id?: string | null
          compare_price?: number | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string | null
          price?: number | null
          product_id: string
          size_id?: string | null
          sku?: string | null
          sku_suffix?: string | null
          stock?: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          color_id?: string | null
          compare_price?: number | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string | null
          price?: number | null
          product_id?: string
          size_id?: string | null
          sku?: string | null
          sku_suffix?: string | null
          stock?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          brand_id: string | null
          compare_price: number | null
          cost_price: number | null
          created_at: string
          description: string | null
          description_bn: string | null
          description_en: string | null
          display_order: number
          free_shipping: boolean
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          is_landing_product: boolean
          landing_hero_image: string | null
          low_stock_threshold: number | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          metadata: Json | null
          name: string | null
          name_bn: string | null
          name_en: string | null
          price: number
          short_description: string | null
          sku: string | null
          slug: string
          stock_quantity: number
          thumbnail_url: string | null
          updated_at: string
          video_url: string | null
          weight: number | null
        }
        Insert: {
          brand?: string | null
          brand_id?: string | null
          compare_price?: number | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          description_bn?: string | null
          description_en?: string | null
          display_order?: number
          free_shipping?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_landing_product?: boolean
          landing_hero_image?: string | null
          low_stock_threshold?: number | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          metadata?: Json | null
          name?: string | null
          name_bn?: string | null
          name_en?: string | null
          price?: number
          short_description?: string | null
          sku?: string | null
          slug: string
          stock_quantity?: number
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
          weight?: number | null
        }
        Update: {
          brand?: string | null
          brand_id?: string | null
          compare_price?: number | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          description_bn?: string | null
          description_en?: string | null
          display_order?: number
          free_shipping?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_landing_product?: boolean
          landing_hero_image?: string | null
          low_stock_threshold?: number | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          metadata?: Json | null
          name?: string | null
          name_bn?: string | null
          name_en?: string | null
          price?: number
          short_description?: string | null
          sku?: string | null
          slug?: string
          stock_quantity?: number
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          id: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          created_at?: string
          id?: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          id?: string
          permission_key?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      security_block_events: {
        Row: {
          blocked_entry_id: string | null
          circuit_state: string | null
          created_at: string
          device_id: string | null
          endpoint: string
          failure_reason: string | null
          id: string
          ip_address: unknown
          matched_type: string | null
          matched_value: string | null
          phone: string | null
          reason: string
          security_block_status: string | null
          user_agent: string | null
        }
        Insert: {
          blocked_entry_id?: string | null
          circuit_state?: string | null
          created_at?: string
          device_id?: string | null
          endpoint: string
          failure_reason?: string | null
          id?: string
          ip_address?: unknown
          matched_type?: string | null
          matched_value?: string | null
          phone?: string | null
          reason: string
          security_block_status?: string | null
          user_agent?: string | null
        }
        Update: {
          blocked_entry_id?: string | null
          circuit_state?: string | null
          created_at?: string
          device_id?: string | null
          endpoint?: string
          failure_reason?: string | null
          id?: string
          ip_address?: unknown
          matched_type?: string | null
          matched_value?: string | null
          phone?: string | null
          reason?: string
          security_block_status?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          description: string | null
          id: string
          key: string
          updated_at: string
          value: Json | null
        }
        Insert: {
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: Json | null
        }
        Update: {
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: Json | null
        }
        Relationships: []
      }
      sizes: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      sms_logs: {
        Row: {
          cost: number | null
          created_at: string
          error_message: string | null
          id: string
          message: string
          order_id: string | null
          order_number: string | null
          phone: string
          phone_number: string | null
          provider: string | null
          provider_response: Json | null
          response: string | null
          sent_at: string | null
          status: string
          template: string | null
          template_name: string | null
          type: string
        }
        Insert: {
          cost?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          message: string
          order_id?: string | null
          order_number?: string | null
          phone: string
          phone_number?: string | null
          provider?: string | null
          provider_response?: Json | null
          response?: string | null
          sent_at?: string | null
          status?: string
          template?: string | null
          template_name?: string | null
          type?: string
        }
        Update: {
          cost?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          message?: string
          order_id?: string | null
          order_number?: string | null
          phone?: string
          phone_number?: string | null
          provider?: string | null
          provider_response?: Json | null
          response?: string | null
          sent_at?: string | null
          status?: string
          template?: string | null
          template_name?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      static_pages: {
        Row: {
          content: string | null
          content_bn: string | null
          created_at: string
          id: string
          is_published: boolean
          meta_description: string | null
          meta_title: string | null
          slug: string
          title: string
          title_bn: string | null
          updated_at: string
        }
        Insert: {
          content?: string | null
          content_bn?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          slug: string
          title: string
          title_bn?: string | null
          updated_at?: string
        }
        Update: {
          content?: string | null
          content_bn?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          meta_description?: string | null
          meta_title?: string | null
          slug?: string
          title?: string
          title_bn?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stock_adjustments: {
        Row: {
          adjusted_by: string | null
          adjustment: number | null
          adjustment_type: string
          created_at: string
          created_by: string | null
          id: string
          new_stock: number | null
          notes: string | null
          previous_stock: number | null
          product_id: string
          product_size_id: string | null
          quantity: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          size: string | null
          variant_id: string | null
        }
        Insert: {
          adjusted_by?: string | null
          adjustment?: number | null
          adjustment_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_stock?: number | null
          notes?: string | null
          previous_stock?: number | null
          product_id: string
          product_size_id?: string | null
          quantity: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          size?: string | null
          variant_id?: string | null
        }
        Update: {
          adjusted_by?: string | null
          adjustment?: number | null
          adjustment_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_stock?: number | null
          notes?: string | null
          previous_stock?: number | null
          product_id?: string
          product_size_id?: string | null
          quantity?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          size?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          full_name: string | null
          id: string
          is_active: boolean
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tracking_event_logs: {
        Row: {
          attempts: number
          created_at: string
          error: string | null
          event_id: string | null
          event_name: string
          id: string
          order_id: string | null
          payload: Json | null
          platform: string | null
          provider: string
          response: Json | null
          source: string | null
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          error?: string | null
          event_id?: string | null
          event_name: string
          id?: string
          order_id?: string | null
          payload?: Json | null
          platform?: string | null
          provider: string
          response?: Json | null
          source?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error?: string | null
          event_id?: string | null
          event_name?: string
          id?: string
          order_id?: string | null
          payload?: Json | null
          platform?: string | null
          provider?: string
          response?: Json | null
          source?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracking_event_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracking_event_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      tracking_event_mappings: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          mapped_event: string
          provider: string
          source_event: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          mapped_event: string
          provider: string
          source_event: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          mapped_event?: string
          provider?: string
          source_event?: string
        }
        Relationships: []
      }
      tracking_event_queue: {
        Row: {
          attempts: number
          created_at: string
          event_name: string
          id: string
          last_error: string | null
          next_retry_at: string | null
          payload: Json
          processed_at: string | null
          provider: string
          scheduled_at: string
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          event_name: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload: Json
          processed_at?: string | null
          provider: string
          scheduled_at?: string
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_name?: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload?: Json
          processed_at?: string | null
          provider?: string
          scheduled_at?: string
          status?: string
        }
        Relationships: []
      }
      tracking_health_logs: {
        Row: {
          created_at: string
          details: Json
          id: string
          issue_type: string
          order_id: string | null
          order_number: string | null
          resolved_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          issue_type: string
          order_id?: string | null
          order_number?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          issue_type?: string
          order_id?: string | null
          order_number?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracking_health_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracking_health_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "real_time_order_revenue_view"
            referencedColumns: ["order_id"]
          },
        ]
      }
      tracking_settings: {
        Row: {
          api_token: string | null
          browser_tracking_enabled: boolean
          config: Json | null
          consent_mode_enabled: boolean
          created_at: string
          debug_mode_enabled: boolean
          event_logging_enabled: boolean
          exclude_admin_users: boolean
          exclude_localhost: boolean
          fire_once_per_session: boolean
          ga_api_secret: string | null
          ga_measurement_id: string | null
          id: string
          is_enabled: boolean
          pixel_id: string | null
          provider: string
          scroll_depth_threshold: number
          server_tracking_enabled: boolean
          test_event_code: string | null
          time_on_page_threshold: number
          tracking_enabled: boolean
          updated_at: string
        }
        Insert: {
          api_token?: string | null
          browser_tracking_enabled?: boolean
          config?: Json | null
          consent_mode_enabled?: boolean
          created_at?: string
          debug_mode_enabled?: boolean
          event_logging_enabled?: boolean
          exclude_admin_users?: boolean
          exclude_localhost?: boolean
          fire_once_per_session?: boolean
          ga_api_secret?: string | null
          ga_measurement_id?: string | null
          id?: string
          is_enabled?: boolean
          pixel_id?: string | null
          provider: string
          scroll_depth_threshold?: number
          server_tracking_enabled?: boolean
          test_event_code?: string | null
          time_on_page_threshold?: number
          tracking_enabled?: boolean
          updated_at?: string
        }
        Update: {
          api_token?: string | null
          browser_tracking_enabled?: boolean
          config?: Json | null
          consent_mode_enabled?: boolean
          created_at?: string
          debug_mode_enabled?: boolean
          event_logging_enabled?: boolean
          exclude_admin_users?: boolean
          exclude_localhost?: boolean
          fire_once_per_session?: boolean
          ga_api_secret?: string | null
          ga_measurement_id?: string | null
          id?: string
          is_enabled?: boolean
          pixel_id?: string | null
          provider?: string
          scroll_depth_threshold?: number
          server_tracking_enabled?: boolean
          test_event_code?: string | null
          time_on_page_threshold?: number
          tracking_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_permissions: {
        Row: {
          created_at: string
          id: string
          override_type: Database["public"]["Enums"]["permission_override"]
          permission_key: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          override_type: Database["public"]["Enums"]["permission_override"]
          permission_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          override_type?: Database["public"]["Enums"]["permission_override"]
          permission_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visitor_attributions: {
        Row: {
          ad_id: string | null
          adset_id: string | null
          call_button_location: string | null
          call_clicked: boolean
          call_clicked_at: string | null
          campaign_id: string | null
          clicked_phone_number: string | null
          created_at: string
          ctwa_clid: string | null
          customer_phone: string | null
          device_type: string | null
          event_source_url: string | null
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          first_seen_at: string
          id: string
          ip_address: string | null
          landing_page_slug: string | null
          landing_page_url: string | null
          last_call_button_location: string | null
          last_seen_at: string
          messaging_channel: string | null
          product_id: string | null
          product_name: string | null
          product_slug: string | null
          referrer: string | null
          session_id: string
          updated_at: string
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          ad_id?: string | null
          adset_id?: string | null
          call_button_location?: string | null
          call_clicked?: boolean
          call_clicked_at?: string | null
          campaign_id?: string | null
          clicked_phone_number?: string | null
          created_at?: string
          ctwa_clid?: string | null
          customer_phone?: string | null
          device_type?: string | null
          event_source_url?: string | null
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          first_seen_at?: string
          id?: string
          ip_address?: string | null
          landing_page_slug?: string | null
          landing_page_url?: string | null
          last_call_button_location?: string | null
          last_seen_at?: string
          messaging_channel?: string | null
          product_id?: string | null
          product_name?: string | null
          product_slug?: string | null
          referrer?: string | null
          session_id: string
          updated_at?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          ad_id?: string | null
          adset_id?: string | null
          call_button_location?: string | null
          call_clicked?: boolean
          call_clicked_at?: string | null
          campaign_id?: string | null
          clicked_phone_number?: string | null
          created_at?: string
          ctwa_clid?: string | null
          customer_phone?: string | null
          device_type?: string | null
          event_source_url?: string | null
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          first_seen_at?: string
          id?: string
          ip_address?: string | null
          landing_page_slug?: string | null
          landing_page_url?: string | null
          last_call_button_location?: string | null
          last_seen_at?: string
          messaging_channel?: string | null
          product_id?: string | null
          product_name?: string | null
          product_slug?: string | null
          referrer?: string | null
          session_id?: string
          updated_at?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      webhook_logs: {
        Row: {
          courier_code: string | null
          created_at: string
          error_message: string | null
          event_type: string | null
          headers: Json | null
          id: string
          ip_address: string | null
          order_id: string | null
          order_number: string | null
          payload: Json | null
          processed_at: string | null
          processing_result: string | null
          request_headers: Json | null
          response: string | null
          response_sent: Json | null
          source: string
          status: string
          status_mapped: string | null
          status_received: string | null
        }
        Insert: {
          courier_code?: string | null
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          headers?: Json | null
          id?: string
          ip_address?: string | null
          order_id?: string | null
          order_number?: string | null
          payload?: Json | null
          processed_at?: string | null
          processing_result?: string | null
          request_headers?: Json | null
          response?: string | null
          response_sent?: Json | null
          source: string
          status?: string
          status_mapped?: string | null
          status_received?: string | null
        }
        Update: {
          courier_code?: string | null
          created_at?: string
          error_message?: string | null
          event_type?: string | null
          headers?: Json | null
          id?: string
          ip_address?: string | null
          order_id?: string | null
          order_number?: string | null
          payload?: Json | null
          processed_at?: string | null
          processing_result?: string | null
          request_headers?: Json | null
          response?: string | null
          response_sent?: Json | null
          source?: string
          status?: string
          status_mapped?: string | null
          status_received?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      real_time_order_revenue_view: {
        Row: {
          created_at: string | null
          event_id: string | null
          gross_revenue: number | null
          net_revenue: number | null
          order_id: string | null
          order_number: string | null
          stat_date: string | null
          status: Database["public"]["Enums"]["order_status"] | null
          updated_at: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          created_at?: string | null
          event_id?: never
          gross_revenue?: never
          net_revenue?: never
          order_id?: string | null
          order_number?: string | null
          stat_date?: never
          status?: Database["public"]["Enums"]["order_status"] | null
          updated_at?: string | null
          utm_campaign?: never
          utm_medium?: never
          utm_source?: never
        }
        Update: {
          created_at?: string | null
          event_id?: never
          gross_revenue?: never
          net_revenue?: never
          order_id?: string | null
          order_number?: string | null
          stat_date?: never
          status?: Database["public"]["Enums"]["order_status"] | null
          updated_at?: string | null
          utm_campaign?: never
          utm_medium?: never
          utm_source?: never
        }
        Relationships: []
      }
    }
    Functions: {
      apply_order_revenue_delta: {
        Args: {
          _campaign: string
          _gross: number
          _medium: string
          _net: number
          _sign: number
          _source: string
          _stat_date: string
          _status: string
        }
        Returns: undefined
      }
      cleanup_anomaly_logs: { Args: { _days?: number }; Returns: number }
      cleanup_tracking_event_logs: {
        Args: { _batch_size?: number; _retention_days?: number }
        Returns: number
      }
      get_coupon_by_code: {
        Args: { _code: string; _phone?: string }
        Returns: Json
      }
      get_courier_provider_safe: { Args: { _provider: string }; Returns: Json }
      get_courier_settings_safe: { Args: never; Returns: Json }
      get_fraud_check_enabled: { Args: never; Returns: boolean }
      get_landing_homepage_product: { Args: never; Returns: Json }
      get_landing_page_sections: {
        Args: { _product_id: string }
        Returns: Json
      }
      get_landing_product_by_slug: { Args: { _slug: string }; Returns: Json }
      get_pathao_settings_safe: { Args: never; Returns: Json }
      get_public_tracking_config: { Args: never; Returns: Json }
      has_permission: {
        Args: { _permission_key: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_abandoned_order: { Args: { _order: Json }; Returns: string }
      insert_order_admin_override: { Args: { _order: Json }; Returns: Json }
      insert_order_with_active_lock: { Args: { _order: Json }; Returns: Json }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      recompute_customer_stats: { Args: { _phone: string }; Returns: undefined }
      verify_cron_secret: { Args: { _secret: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "manager"
        | "support"
        | "technical"
        | "staff"
      category_type: "gender" | "product_type" | "season" | "occasion"
      order_status:
        | "pending"
        | "confirmed"
        | "processing"
        | "shipped"
        | "delivered"
        | "returned"
        | "cancelled"
        | "hold"
        | "abandoned"
      payment_status: "unpaid" | "partial" | "paid" | "refunded" | "pending"
      permission_override: "grant" | "revoke"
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
    Enums: {
      app_role: [
        "super_admin",
        "admin",
        "manager",
        "support",
        "technical",
        "staff",
      ],
      category_type: ["gender", "product_type", "season", "occasion"],
      order_status: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "returned",
        "cancelled",
        "hold",
        "abandoned",
      ],
      payment_status: ["unpaid", "partial", "paid", "refunded", "pending"],
      permission_override: ["grant", "revoke"],
    },
  },
} as const
