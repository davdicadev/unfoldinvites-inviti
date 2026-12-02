
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "applications": {
                  Row: {
                    "consent_at": string | null,"created_at": string,"email": string,"email_sent_at": string | null,"event_date": string | null,"event_end_date": string | null,"guests": number | null,"id": string,"invitation_code": string | null,"languages": (unknown)[],"location": string | null,"message": string | null,"names": string,"preferred_template": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["application_status"],"std_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string | null,"created_at"?: string,"email": string,"email_sent_at"?: string | null,"event_date"?: string | null,"event_end_date"?: string | null,"guests"?: number | null,"id"?: string,"invitation_code"?: string | null,"languages"?: (unknown)[],"location"?: string | null,"message"?: string | null,"names": string,"preferred_template"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"std_code"?: string | null
                  }
                  Update: {
                    "consent_at"?: string | null,"created_at"?: string,"email"?: string,"email_sent_at"?: string | null,"event_date"?: string | null,"event_end_date"?: string | null,"guests"?: number | null,"id"?: string,"invitation_code"?: string | null,"languages"?: (unknown)[],"location"?: string | null,"message"?: string | null,"names"?: string,"preferred_template"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["application_status"],"std_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "applications_invitation_code_fkey"
      columns: ["invitation_code"]
isOneToOne: false
      referencedRelation: "gift_codes"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "applications_preferred_template_fkey"
      columns: ["preferred_template"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_std_code_fkey"
      columns: ["std_code"]
isOneToOne: false
      referencedRelation: "gift_codes"
      referencedColumns: ["code"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"target_id": string | null,"target_table": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_table"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_table"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"draft_deletion_notices": {
                  Row: {
                    "delete_after": string,"invitation_id": string,"warned_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "delete_after": string,"invitation_id": string,"warned_at"?: string
                  }
                  Update: {
                    "delete_after"?: string,"invitation_id"?: string,"warned_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "draft_deletion_notices_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: true
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"funnel_counters": {
                  Row: {
                    "count": number,"day": string,"step": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day"?: string,"step": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"step"?: string
                  }
                  Relationships: [
                    
                  ]
                },"gift_code_attempts": {
                  Row: {
                    "created_at": string,"id": number,"success": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"success": boolean,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"success"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gift_code_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gift_codes": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"expires_at": string | null,"note": string | null,"product": Database["public"]['Enums']["product_kind"],"tier": Database["public"]['Enums']["invitation_tier"] | null,"used_at": string | null,"used_by": string | null,"used_for": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"note"?: string | null,"product": Database["public"]['Enums']["product_kind"],"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"used_at"?: string | null,"used_by"?: string | null,"used_for"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"note"?: string | null,"product"?: Database["public"]['Enums']["product_kind"],"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"used_at"?: string | null,"used_by"?: string | null,"used_for"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gift_codes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_codes_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_codes_used_for_fkey"
      columns: ["used_for"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_slugs": {
                  Row: {
                    "created_at": string,"invitation_id": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"invitation_id": string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"invitation_id"?: string,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_slugs_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_steps": {
                  Row: {
                    "first_at": string,"invitation_id": string,"step": string
                  }
                  ComputedFields: never
                  Insert: {
                    "first_at"?: string,"invitation_id": string,"step": string
                  }
                  Update: {
                    "first_at"?: string,"invitation_id"?: string,"step"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_steps_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "content": NonNullable<Json>,"created_at": string,"event_date": string | null,"event_end_date": string | null,"expires_at": string | null,"id": string,"languages": (unknown)[],"owner_id": string,"pin": string | null,"product": Database["public"]['Enums']["product_kind"],"publish_version": number,"published_at": string | null,"published_slug": string | null,"slug": string | null,"slug_changes": number,"status": Database["public"]['Enums']["invitation_status"],"suspended_at": string | null,"suspended_reason": string | null,"template_id": string,"tier": Database["public"]['Enums']["invitation_tier"] | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: NonNullable<Json>,"created_at"?: string,"event_date"?: string | null,"event_end_date"?: string | null,"expires_at"?: string | null,"id"?: string,"languages"?: (unknown)[],"owner_id"?: string,"pin"?: string | null,"product"?: Database["public"]['Enums']["product_kind"],"publish_version"?: number,"published_at"?: string | null,"published_slug"?: string | null,"slug"?: string | null,"slug_changes"?: number,"status"?: Database["public"]['Enums']["invitation_status"],"suspended_at"?: string | null,"suspended_reason"?: string | null,"template_id": string,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"updated_at"?: string
                  }
                  Update: {
                    "content"?: NonNullable<Json>,"created_at"?: string,"event_date"?: string | null,"event_end_date"?: string | null,"expires_at"?: string | null,"id"?: string,"languages"?: (unknown)[],"owner_id"?: string,"pin"?: string | null,"product"?: Database["public"]['Enums']["product_kind"],"publish_version"?: number,"published_at"?: string | null,"published_slug"?: string | null,"slug"?: string | null,"slug_changes"?: number,"status"?: Database["public"]['Enums']["invitation_status"],"suspended_at"?: string | null,"suspended_reason"?: string | null,"template_id"?: string,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    }
                  ]
                },"music_tracks": {
                  Row: {
                    "created_at": string,"duration_seconds": number,"id": string,"is_active": boolean,"min_tier": Database["public"]['Enums']["invitation_tier"],"mood": string,"sort_order": number,"storage_path": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_seconds": number,"id"?: string,"is_active"?: boolean,"min_tier"?: Database["public"]['Enums']["invitation_tier"],"mood": string,"sort_order"?: number,"storage_path": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"duration_seconds"?: number,"id"?: string,"is_active"?: boolean,"min_tier"?: Database["public"]['Enums']["invitation_tier"],"mood"?: string,"sort_order"?: number,"storage_path"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_prices": {
                  Row: {
                    "complete_price_cents": number | null,"currency": string,"id": string,"list_price_cents": number,"product": Database["public"]['Enums']["product_kind"],"sale_ends_at": string | null,"sale_label": string | null,"sale_price_cents": number | null,"sale_starts_at": string | null,"sort_order": number,"tier": Database["public"]['Enums']["invitation_tier"] | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "complete_price_cents"?: number | null,"currency"?: string,"id": string,"list_price_cents": number,"product": Database["public"]['Enums']["product_kind"],"sale_ends_at"?: string | null,"sale_label"?: string | null,"sale_price_cents"?: number | null,"sale_starts_at"?: string | null,"sort_order"?: number,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "complete_price_cents"?: number | null,"currency"?: string,"id"?: string,"list_price_cents"?: number,"product"?: Database["public"]['Enums']["product_kind"],"sale_ends_at"?: string | null,"sale_label"?: string | null,"sale_price_cents"?: number | null,"sale_starts_at"?: string | null,"sort_order"?: number,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_prices_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"email": string,"id": string,"locale": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"email": string,"id": string,"locale"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"email"?: string,"id"?: string,"locale"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reserved_slugs": {
                  Row: {
                    "created_at": string,"reason": string | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"reason"?: string | null,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"reason"?: string | null,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "approved_at": string | null,"author_id": string,"body": string | null,"created_at": string,"display_name": string | null,"featured_at": string | null,"id": string,"invitation_id": string | null,"kind": Database["public"]['Enums']["review_kind"],"rating": number | null,"status": Database["public"]['Enums']["review_status"],"video_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"author_id"?: string,"body"?: string | null,"created_at"?: string,"display_name"?: string | null,"featured_at"?: string | null,"id"?: string,"invitation_id"?: string | null,"kind"?: Database["public"]['Enums']["review_kind"],"rating"?: number | null,"status"?: Database["public"]['Enums']["review_status"],"video_path"?: string | null
                  }
                  Update: {
                    "approved_at"?: string | null,"author_id"?: string,"body"?: string | null,"created_at"?: string,"display_name"?: string | null,"featured_at"?: string | null,"id"?: string,"invitation_id"?: string | null,"kind"?: Database["public"]['Enums']["review_kind"],"rating"?: number | null,"status"?: Database["public"]['Enums']["review_status"],"video_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"templates": {
                  Row: {
                    "created_at": string,"id": string,"is_visible": boolean,"name": string,"product": Database["public"]['Enums']["product_kind"],"schema_version": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"is_visible"?: boolean,"name": string,"product": Database["public"]['Enums']["product_kind"],"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_visible"?: boolean,"name"?: string,"product"?: Database["public"]['Enums']["product_kind"],"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"waitlist_events": {
                  Row: {
                    "created_at": string,"id": number,"invitation_id": string | null,"product": Database["public"]['Enums']["product_kind"],"template_id": string | null,"tier": Database["public"]['Enums']["invitation_tier"] | null,"user_id": string,"wants_email": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"invitation_id"?: string | null,"product": Database["public"]['Enums']["product_kind"],"template_id"?: string | null,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"user_id"?: string,"wants_email"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"invitation_id"?: string | null,"product"?: Database["public"]['Enums']["product_kind"],"template_id"?: string | null,"tier"?: Database["public"]['Enums']["invitation_tier"] | null,"user_id"?: string,"wants_email"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_events_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "waitlist_events_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "waitlist_events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_create_gift_codes":
{ Args: { "p_count": number,"p_expires_at": string,"p_note": string,"p_product": Database["public"]['Enums']["product_kind"] }; Returns: string[]
                           },
"admin_funnel":
{ Args: { "p_days": number }; Returns: {
              "step": string,"total": number
            }[]
                           },
"admin_pending_draft_deletions":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"admin_set_invitation_suspended":
{ Args: { "p_id": string,"p_reason"?: string,"p_suspended": boolean }; Returns: Json
                           },
"admin_set_role":
{ Args: { "p_role": Database["public"]['Enums']["user_role"],"p_user_id": string }; Returns: undefined
                           },
"approve_application":
{ Args: { "p_id": string }; Returns: Json
                           },
"check_gift_code":
{ Args: { "p_code": string,"p_invitation": string }; Returns: string
                           },
"keep_draft":
{ Args: { "p_invitation": string }; Returns: boolean
                           },
"log_staff_sign_in":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mark_application_email_sent":
{ Args: { "p_id": string }; Returns: undefined
                           },
"privacy_drafts_to_delete":
{ Args: Record<PropertyKey, never>; Returns: {
              "invitation_id": string,"owner_id": string
            }[]
                           },
"privacy_drafts_to_warn":
{ Args: Record<PropertyKey, never>; Returns: {
              "couple": string,"email": string,"invitation_id": string,"updated_at": string
            }[]
                           },
"privacy_purge_applications":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"publish_invitation":
{ Args: { "p_code": string,"p_invitation": string }; Returns: Json
                           },
"reject_application":
{ Args: { "p_id": string }; Returns: boolean
                           },
"republish_invitation":
{ Args: { "p_invitation": string }; Returns: Json
                           },
"slug_available":
{ Args: { "p_invitation"?: string,"p_slug": string }; Returns: boolean
                           },
"submit_application":
{ Args: { "p_email": string,"p_event_date": string,"p_guests": number,"p_location": string,"p_message": string,"p_names": string,"p_template": string }; Returns: string
                           },
"track_funnel":
{ Args: { "p_step": string }; Returns: undefined
                           },
"track_invitation_step":
{ Args: { "p_invitation": string,"p_step": string }; Returns: undefined
                           }
          }
          Enums: {
            "application_status": "new"|"approved"|"rejected","invitation_status": "draft"|"published"|"archived","invitation_tier": "essential"|"complete","product_kind": "invitation"|"save_the_date"|"save_the_date_popup"|"proposal","review_kind": "text"|"video","review_status": "pending"|"approved"|"hidden","user_role": "customer"|"collaborator"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "application_status": ["new", "approved", "rejected"],"invitation_status": ["draft", "published", "archived"],"invitation_tier": ["essential", "complete"],"product_kind": ["invitation", "save_the_date", "save_the_date_popup", "proposal"],"review_kind": ["text", "video"],"review_status": ["pending", "approved", "hidden"],"user_role": ["customer", "collaborator", "admin"]
          }
        }
} as const
