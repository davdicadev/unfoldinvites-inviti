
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
            "approvals": {
                  Row: {
                    "access_id": string | null,"approved_at": string,"approved_by_email": string,"content_hash": string | null,"id": string,"invitation_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_id"?: string | null,"approved_at"?: string,"approved_by_email": string,"content_hash"?: string | null,"id"?: string,"invitation_id": string
                  }
                  Update: {
                    "access_id"?: string | null,"approved_at"?: string,"approved_by_email"?: string,"content_hash"?: string | null,"id"?: string,"invitation_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "approvals_access_id_fkey"
      columns: ["access_id"]
isOneToOne: false
      referencedRelation: "invitation_access"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "approvals_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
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
                    
                  ]
                },"deleted_accounts": {
                  Row: {
                    "deleted_at": string,"id": string,"invitations": number,"published": number,"registered_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "deleted_at"?: string,"id"?: string,"invitations"?: number,"published"?: number,"registered_at"?: string | null
                  }
                  Update: {
                    "deleted_at"?: string,"id"?: string,"invitations"?: number,"published"?: number,"registered_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"email_log": {
                  Row: {
                    "created_at": string,"id": number,"invitation_id": string | null,"kind": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"invitation_id"?: string | null,"kind": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"invitation_id"?: string | null,"kind"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_log_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"funnel_events": {
                  Row: {
                    "created_at": string,"event": string,"id": number,"invitation_id": string | null,"props": NonNullable<Json>,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event": string,"id"?: never,"invitation_id"?: string | null,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"event"?: string,"id"?: never,"invitation_id"?: string | null,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "funnel_events_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"gift_codes": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"expires_at": string,"id": string,"invitation_id": string | null,"note": string | null,"product": Database["public"]['Enums']["product"],"revoked_at": string | null,"source": Database["public"]['Enums']["gift_code_source"],"studio_id": string | null,"tier": Database["public"]['Enums']["tier"],"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"expires_at": string,"id"?: string,"invitation_id"?: string | null,"note"?: string | null,"product"?: Database["public"]['Enums']["product"],"revoked_at"?: string | null,"source": Database["public"]['Enums']["gift_code_source"],"studio_id"?: string | null,"tier"?: Database["public"]['Enums']["tier"],"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"invitation_id"?: string | null,"note"?: string | null,"product"?: Database["public"]['Enums']["product"],"revoked_at"?: string | null,"source"?: Database["public"]['Enums']["gift_code_source"],"studio_id"?: string | null,"tier"?: Database["public"]['Enums']["tier"],"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gift_codes_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_codes_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"guests": {
                  Row: {
                    "created_at": string,"household_name": string,"id": string,"invitation_id": string,"invited_days": (number)[],"people_count": number,"pin_hash": string | null,"table_label": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"household_name": string,"id"?: string,"invitation_id": string,"invited_days"?: (number)[],"people_count"?: number,"pin_hash"?: string | null,"table_label"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"household_name"?: string,"id"?: string,"invitation_id"?: string,"invited_days"?: (number)[],"people_count"?: number,"pin_hash"?: string | null,"table_label"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guests_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_access": {
                  Row: {
                    "created_at": string,"created_by": string | null,"email": string,"id": string,"invitation_id": string,"last_opened_at": string | null,"mode": Database["public"]['Enums']["access_mode"],"notified_at": string | null,"opened_count": number,"sent_at": string | null,"sent_by": string | null,"token_expires_at": string | null,"token_hash": string | null,"token_used_at": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"email": string,"id"?: string,"invitation_id": string,"last_opened_at"?: string | null,"mode"?: Database["public"]['Enums']["access_mode"],"notified_at"?: string | null,"opened_count"?: number,"sent_at"?: string | null,"sent_by"?: string | null,"token_expires_at"?: string | null,"token_hash"?: string | null,"token_used_at"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"email"?: string,"id"?: string,"invitation_id"?: string,"last_opened_at"?: string | null,"mode"?: Database["public"]['Enums']["access_mode"],"notified_at"?: string | null,"opened_count"?: number,"sent_at"?: string | null,"sent_by"?: string | null,"token_expires_at"?: string | null,"token_hash"?: string | null,"token_used_at"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_access_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_place_search": {
                  Row: {
                    "invitation_id": string,"picks": number,"searches": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "invitation_id": string,"picks"?: number,"searches"?: number,"updated_at"?: string
                  }
                  Update: {
                    "invitation_id"?: string,"picks"?: number,"searches"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_place_search_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: true
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_translations": {
                  Row: {
                    "invitation_id": string,"sources": NonNullable<Json>,"updated_at": string,"used": number,"wanted": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "invitation_id": string,"sources"?: NonNullable<Json>,"updated_at"?: string,"used"?: number,"wanted"?: boolean
                  }
                  Update: {
                    "invitation_id"?: string,"sources"?: NonNullable<Json>,"updated_at"?: string,"used"?: number,"wanted"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_translations_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: true
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitation_writing_help": {
                  Row: {
                    "invitation_id": string,"updated_at": string,"used_draft": number,"used_unlocked": number
                  }
                  ComputedFields: never
                  Insert: {
                    "invitation_id": string,"updated_at"?: string,"used_draft"?: number,"used_unlocked"?: number
                  }
                  Update: {
                    "invitation_id"?: string,"updated_at"?: string,"used_draft"?: number,"used_unlocked"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitation_writing_help_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: true
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "content": NonNullable<Json>,"created_at": string,"days": NonNullable<Json>,"event_date": string | null,"expires_at": string | null,"id": string,"languages": (string)[],"notify_replies": boolean,"owner_id": string | null,"parent_invitation_id": string | null,"pin_last": number,"pin_version": number | null,"product": Database["public"]['Enums']["product"],"publish_count": number,"published_at": string | null,"published_content": Json | null,"published_slug": string | null,"published_template": string | null,"replies_to": string,"show_brand": boolean,"slug": string | null,"status": Database["public"]['Enums']["invitation_status"],"studio_id": string | null,"template_id": string,"tier": Database["public"]['Enums']["tier"],"unlocked_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: NonNullable<Json>,"created_at"?: string,"days"?: NonNullable<Json>,"event_date"?: string | null,"expires_at"?: string | null,"id"?: string,"languages"?: (string)[],"notify_replies"?: boolean,"owner_id"?: string | null,"parent_invitation_id"?: string | null,"pin_last"?: number,"pin_version"?: number | null,"product"?: Database["public"]['Enums']["product"],"publish_count"?: number,"published_at"?: string | null,"published_content"?: Json | null,"published_slug"?: string | null,"published_template"?: string | null,"replies_to"?: string,"show_brand"?: boolean,"slug"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"studio_id"?: string | null,"template_id": string,"tier"?: Database["public"]['Enums']["tier"],"unlocked_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "content"?: NonNullable<Json>,"created_at"?: string,"days"?: NonNullable<Json>,"event_date"?: string | null,"expires_at"?: string | null,"id"?: string,"languages"?: (string)[],"notify_replies"?: boolean,"owner_id"?: string | null,"parent_invitation_id"?: string | null,"pin_last"?: number,"pin_version"?: number | null,"product"?: Database["public"]['Enums']["product"],"publish_count"?: number,"published_at"?: string | null,"published_content"?: Json | null,"published_slug"?: string | null,"published_template"?: string | null,"replies_to"?: string,"show_brand"?: boolean,"slug"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"studio_id"?: string | null,"template_id"?: string,"tier"?: Database["public"]['Enums']["tier"],"unlocked_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_parent_invitation_id_fkey"
      columns: ["parent_invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_published_template_fkey"
      columns: ["published_template"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    }
                  ]
                },"launch_settings": {
                  Row: {
                    "code_days": number,"id": boolean,"referral_goal": number,"seats": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code_days"?: number,"id"?: boolean,"referral_goal"?: number,"seats"?: number
                  }
                  Update: {
                    "code_days"?: number,"id"?: boolean,"referral_goal"?: number,"seats"?: number
                  }
                  Relationships: [
                    
                  ]
                },"music_tracks": {
                  Row: {
                    "created_at": string,"duration_seconds": number | null,"file_path": string,"id": string,"is_basic": boolean,"is_published": boolean,"mood": string | null,"rights_verified": boolean,"sort_order": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_seconds"?: number | null,"file_path": string,"id"?: string,"is_basic"?: boolean,"is_published"?: boolean,"mood"?: string | null,"rights_verified"?: boolean,"sort_order"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"duration_seconds"?: number | null,"file_path"?: string,"id"?: string,"is_basic"?: boolean,"is_published"?: boolean,"mood"?: string | null,"rights_verified"?: boolean,"sort_order"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"id": string,"locale": string,"role": Database["public"]['Enums']["profile_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"id": string,"locale"?: string,"role"?: Database["public"]['Enums']["profile_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"id"?: string,"locale"?: string,"role"?: Database["public"]['Enums']["profile_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"referral_codes": {
                  Row: {
                    "code": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"referrals": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"referred_email": string,"referred_user_id": string | null,"referrer_studio_id": string | null,"referrer_user_id": string | null,"status": Database["public"]['Enums']["referral_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"referred_email": string,"referred_user_id"?: string | null,"referrer_studio_id"?: string | null,"referrer_user_id"?: string | null,"status"?: Database["public"]['Enums']["referral_status"],"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"referred_email"?: string,"referred_user_id"?: string | null,"referrer_studio_id"?: string | null,"referrer_user_id"?: string | null,"status"?: Database["public"]['Enums']["referral_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "referrals_referrer_studio_id_fkey"
      columns: ["referrer_studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"reserved_slugs": {
                  Row: {
                    "created_at": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"review_comments": {
                  Row: {
                    "author_id": string | null,"author_name": string | null,"body": string,"created_at": string,"id": string,"invitation_id": string,"resolved_at": string | null,"resolved_by": string | null,"section_ref": string,"status": Database["public"]['Enums']["comment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"author_name"?: string | null,"body": string,"created_at"?: string,"id"?: string,"invitation_id": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"section_ref": string,"status"?: Database["public"]['Enums']["comment_status"]
                  }
                  Update: {
                    "author_id"?: string | null,"author_name"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"invitation_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"section_ref"?: string,"status"?: Database["public"]['Enums']["comment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_comments_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "body": string | null,"consent_at": string,"consent_publish": boolean,"created_at": string,"gifted_disclosure": boolean,"id": string,"invitation_id": string | null,"kind": Database["public"]['Enums']["review_kind"],"media_path": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["review_status"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"consent_at"?: string,"consent_publish": boolean,"created_at"?: string,"gifted_disclosure"?: boolean,"id"?: string,"invitation_id"?: string | null,"kind": Database["public"]['Enums']["review_kind"],"media_path"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"user_id"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"consent_at"?: string,"consent_publish"?: boolean,"created_at"?: string,"gifted_disclosure"?: boolean,"id"?: string,"invitation_id"?: string | null,"kind"?: Database["public"]['Enums']["review_kind"],"media_path"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"studio_credits": {
                  Row: {
                    "created_at": string,"delta": number,"id": number,"invitation_id": string | null,"reason": string,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delta": number,"id"?: never,"invitation_id"?: string | null,"reason": string,"studio_id": string
                  }
                  Update: {
                    "created_at"?: string,"delta"?: number,"id"?: never,"invitation_id"?: string | null,"reason"?: string,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "studio_credits_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "studio_credits_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"studio_invites": {
                  Row: {
                    "created_at": string,"email": string,"role": Database["public"]['Enums']["studio_member_role"],"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"role": Database["public"]['Enums']["studio_member_role"],"studio_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"role"?: Database["public"]['Enums']["studio_member_role"],"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "studio_invites_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"studio_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["studio_member_role"],"studio_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role": Database["public"]['Enums']["studio_member_role"],"studio_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["studio_member_role"],"studio_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "studio_members_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"studios": {
                  Row: {
                    "contact_email": string,"created_at": string,"created_by": string | null,"id": string,"logo_path": string | null,"name": string,"partner_code": string | null,"partner_credits": number,"signature": string | null,"status": Database["public"]['Enums']["studio_status"],"updated_at": string,"website": string | null,"weddings_per_year": string | null,"zone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"logo_path"?: string | null,"name": string,"partner_code"?: string | null,"partner_credits"?: number,"signature"?: string | null,"status"?: Database["public"]['Enums']["studio_status"],"updated_at"?: string,"website"?: string | null,"weddings_per_year"?: string | null,"zone"?: string | null
                  }
                  Update: {
                    "contact_email"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"logo_path"?: string | null,"name"?: string,"partner_code"?: string | null,"partner_credits"?: number,"signature"?: string | null,"status"?: Database["public"]['Enums']["studio_status"],"updated_at"?: string,"website"?: string | null,"weddings_per_year"?: string | null,"zone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"templates": {
                  Row: {
                    "collection": string,"created_at": string,"id": string,"is_featured": boolean,"is_published": boolean,"name": string,"product": Database["public"]['Enums']["product"],"schema_version": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection": string,"created_at"?: string,"id": string,"is_featured"?: boolean,"is_published"?: boolean,"name": string,"product": Database["public"]['Enums']["product"],"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "collection"?: string,"created_at"?: string,"id"?: string,"is_featured"?: boolean,"is_published"?: boolean,"name"?: string,"product"?: Database["public"]['Enums']["product"],"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"waitlist_entries": {
                  Row: {
                    "confirmed_at": string | null,"email": string,"gift_code_id": string | null,"id": string,"locale": string,"name": string | null,"ref_code": string | null,"referred_by": string | null,"source": string | null,"subscribed_at": string,"synced_at": string,"wedding_month": number | null,"wedding_year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at"?: string | null,"email": string,"gift_code_id"?: string | null,"id"?: string,"locale"?: string,"name"?: string | null,"ref_code"?: string | null,"referred_by"?: string | null,"source"?: string | null,"subscribed_at"?: string,"synced_at"?: string,"wedding_month"?: number | null,"wedding_year"?: number | null
                  }
                  Update: {
                    "confirmed_at"?: string | null,"email"?: string,"gift_code_id"?: string | null,"id"?: string,"locale"?: string,"name"?: string | null,"ref_code"?: string | null,"referred_by"?: string | null,"source"?: string | null,"subscribed_at"?: string,"synced_at"?: string,"wedding_month"?: number | null,"wedding_year"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_entries_gift_code_id_fkey"
      columns: ["gift_code_id"]
isOneToOne: false
      referencedRelation: "gift_codes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_studio_invites":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"admin_add_credits":
{ Args: { "p_credits": number,"p_studio": string }; Returns: undefined
                           },
"admin_approve_studio":
{ Args: { "p_code": string,"p_credits": number,"p_studio": string }; Returns: string
                           },
"admin_assign_code":
{ Args: { "p_entry": string }; Returns: {
              "code": string,"email": string,"expires_at": string,"locale": string,"name": string
            }[]
                           },
"admin_create_codes":
{ Args: { "p_count": number,"p_expires": string,"p_note": string,"p_source": Database["public"]['Enums']["gift_code_source"],"p_tier": Database["public"]['Enums']["tier"] }; Returns: string[]
                           },
"admin_funnel":
{ Args: { "p_days": number }; Returns: {
              "event": string,"median_hours": number,"n": number
            }[]
                           },
"admin_invitations":
{ Args: { "p_filter": string,"p_limit": number,"p_offset": number,"p_search": string }; Returns: {
              "can_republish": boolean,"couple": string,"created_at": string,"days": number,"event_date": string,"expires_at": string,"id": string,"publish_count": number,"slug": string,"state": string,"template": string,"tier": Database["public"]['Enums']["tier"],"total": number
            }[]
                           },
"admin_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_referrals":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"friend_names": (string)[],"friends": number,"referrer": string,"with_code": number
            }[]
                           },
"admin_revoke_code":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_studios":
{ Args: Record<PropertyKey, never>; Returns: {
              "contact_email": string,"created_at": string,"credits": number,"granted": number,"id": string,"invitations": number,"name": string,"online": number,"owner": string,"partner_code": string,"status": Database["public"]['Enums']["studio_status"],"website": string,"weddings_per_year": string,"zone": string
            }[]
                           },
"admin_suspend_studio":
{ Args: { "p_studio": string }; Returns: undefined
                           },
"admin_sync_waitlist":
{ Args: { "p_rows": Json }; Returns: number
                           },
"admin_waitlist":
{ Args: { "p_limit": number,"p_offset": number,"p_search": string,"p_waiting": boolean }; Returns: {
              "code": string,"code_state": string,"draft": string,"email": string,"friends": number,"id": string,"name": string,"referred_by": string,"source": string,"subscribed_at": string,"total": number,"wedding_month": number,"wedding_year": number
            }[]
                           },
"change_envelope":
{ Args: { "p_content": Json,"p_included"?: Json,"p_invitation": string,"p_template": string }; Returns: undefined
                           },
"check_gift_code":
{ Args: { "p_code": string,"p_invitation": string }; Returns: {
              "source": Database["public"]['Enums']["gift_code_source"],"status": string,"tier": Database["public"]['Enums']["tier"]
            }[]
                           },
"check_slugs":
{ Args: { "p_invitation": string,"p_slugs": (string)[] }; Returns: {
              "slug": string,"status": string
            }[]
                           },
"check_upgrade_code":
{ Args: { "p_code": string,"p_invitation": string }; Returns: {
              "source": Database["public"]['Enums']["gift_code_source"],"status": string,"tier": Database["public"]['Enums']["tier"]
            }[]
                           },
"claim_ai_attempt":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"claim_auto_translation":
{ Args: { "p_invitation": string,"p_sources": Json }; Returns: number
                           },
"claim_place_search":
{ Args: { "p_invitation": string,"p_kind": string }; Returns: number
                           },
"claim_preview_email":
{ Args: { "p_invitation": string }; Returns: boolean
                           },
"claim_writing_help":
{ Args: { "p_invitation": string }; Returns: number
                           },
"create_included_product":
{ Args: { "p_content": Json,"p_parent": string,"p_template": string }; Returns: string
                           },
"delete_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"delete_invitation":
{ Args: { "p_invitation": string }; Returns: undefined
                           },
"guest_access":
{ Args: { "p_invitation": string }; Returns: string
                           },
"invitation_context":
{ Args: { "p_invitation": string }; Returns: Json
                           },
"invitation_files":
{ Args: { "p_invitation": string }; Returns: {
              "id": string,"photos": (string)[],"slugs": (string)[]
            }[]
                           },
"join_waitlist":
{ Args: { "p_consent": boolean,"p_locale": string,"p_month": number,"p_name": string,"p_year": number }; Returns: string
                           },
"log_admin_action":
{ Args: { "p_action": string,"p_details"?: Json,"p_target_id": string,"p_target_table": string }; Returns: undefined
                           },
"mark_published":
{ Args: { "p_invitation": string,"p_slug": string }; Returns: string
                           },
"my_gift_link":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"friends": number,"waitlisted": boolean
            }[]
                           },
"my_studio_invitations":
{ Args: Record<PropertyKey, never>; Returns: {
              "access_id": string,"approved": boolean,"invitation_id": string,"mode": Database["public"]['Enums']["access_mode"],"replies": boolean,"sent": boolean,"studio": string
            }[]
                           },
"redeem_gift_code":
{ Args: { "p_code": string,"p_invitation": string }; Returns: string
                           },
"review_approve":
{ Args: { "p_token": string }; Returns: string
                           },
"review_comment":
{ Args: { "p_author": string,"p_body": string,"p_section": string,"p_token": string }; Returns: string
                           },
"review_open":
{ Args: { "p_count"?: boolean,"p_token": string }; Returns: Json
                           },
"set_auto_translate":
{ Args: { "p_invitation": string,"p_wanted": boolean }; Returns: boolean
                           },
"studio_create_code":
{ Args: { "p_studio": string }; Returns: string
                           },
"studio_invite":
{ Args: { "p_email": string,"p_role": Database["public"]['Enums']["studio_member_role"],"p_studio": string }; Returns: undefined
                           },
"studio_send_review":
{ Args: { "p_access": string,"p_again": boolean,"p_token_hash": string }; Returns: {
              "email": string,"mode": Database["public"]['Enums']["access_mode"]
            }[]
                           },
"studio_set_couple":
{ Args: { "p_email": string,"p_invitation": string,"p_mode": Database["public"]['Enums']["access_mode"] }; Returns: string
                           },
"studio_team":
{ Args: { "p_studio": string }; Returns: {
              "email": string,"name": string,"role": Database["public"]['Enums']["studio_member_role"],"user_id": string
            }[]
                           },
"studio_unlock":
{ Args: { "p_invitation": string }; Returns: undefined
                           },
"upgrade_with_gift_code":
{ Args: { "p_code": string,"p_invitation": string }; Returns: string
                           }
          }
          Enums: {
            "access_mode": "review"|"edit","comment_status": "open"|"resolved","gift_code_source": "waitlist"|"referral"|"partner","invitation_status": "draft"|"in_review"|"published"|"archived","product": "invitation"|"save_the_date"|"save_the_date_popup","profile_role": "couple"|"planner"|"collaborator"|"admin","referral_status": "pending"|"confirmed"|"rewarded"|"rejected","review_kind": "text"|"video","review_status": "pending"|"approved"|"rejected","studio_member_role": "owner"|"editor"|"viewer","studio_status": "pending"|"partner"|"suspended","tier": "essential"|"complete"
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
            "access_mode": ["review", "edit"],"comment_status": ["open", "resolved"],"gift_code_source": ["waitlist", "referral", "partner"],"invitation_status": ["draft", "in_review", "published", "archived"],"product": ["invitation", "save_the_date", "save_the_date_popup"],"profile_role": ["couple", "planner", "collaborator", "admin"],"referral_status": ["pending", "confirmed", "rewarded", "rejected"],"review_kind": ["text", "video"],"review_status": ["pending", "approved", "rejected"],"studio_member_role": ["owner", "editor", "viewer"],"studio_status": ["pending", "partner", "suspended"],"tier": ["essential", "complete"]
          }
        }
} as const
