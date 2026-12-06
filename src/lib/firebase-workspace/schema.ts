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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      battle_dnd_cormyr_monsters: {
        Row: {
          ac: number
          catalog_version: number
          challenge_rating: number
          group_name: string
          hp: number
          id: string
          inserted_at: string
          melee: Json | null
          name: string
          ranged: Json | null
          size: string
          source: string
          speed_ft: number
        }
        Insert: {
          ac: number
          catalog_version?: number
          challenge_rating: number
          group_name: string
          hp: number
          id: string
          inserted_at?: string
          melee?: Json | null
          name: string
          ranged?: Json | null
          size: string
          source: string
          speed_ft: number
        }
        Update: {
          ac?: number
          catalog_version?: number
          challenge_rating?: number
          group_name?: string
          hp?: number
          id?: string
          inserted_at?: string
          melee?: Json | null
          name?: string
          ranged?: Json | null
          size?: string
          source?: string
          speed_ft?: number
        }
        Relationships: []
      }
      battle_dnd_custom_monsters: {
        Row: {
          catalog_version: number
          created_by: string
          id: string
          payload: Json
          updated_at: string
        }
        Insert: {
          catalog_version?: number
          created_by?: string
          id: string
          payload: Json
          updated_at?: string
        }
        Update: {
          catalog_version?: number
          created_by?: string
          id?: string
          payload?: Json
          updated_at?: string
        }
        Relationships: []
      }
      battle_dnd_monster_overrides: {
        Row: {
          combat_patch: Json
          monster_id: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          combat_patch?: Json
          monster_id: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          combat_patch?: Json
          monster_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_dnd_monster_overrides_monster_id_fkey"
            columns: ["monster_id"]
            isOneToOne: true
            referencedRelation: "battle_dnd_cormyr_monsters"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_dnd_sessions: {
        Row: {
          battle_id: string
          owner_id: string
          replay: Json
          report: Json | null
          updated_at: string
        }
        Insert: {
          battle_id: string
          owner_id?: string
          replay: Json
          report?: Json | null
          updated_at?: string
        }
        Update: {
          battle_id?: string
          owner_id?: string
          replay?: Json
          report?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      battle_dnd_verified_sources: {
        Row: {
          combat_defaults: Json
          monster_id: string
          source_filename: string
          verified_at: string
        }
        Insert: {
          combat_defaults: Json
          monster_id: string
          source_filename: string
          verified_at?: string
        }
        Update: {
          combat_defaults?: Json
          monster_id?: string
          source_filename?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_dnd_verified_sources_monster_id_fkey"
            columns: ["monster_id"]
            isOneToOne: true
            referencedRelation: "battle_dnd_cormyr_monsters"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_access_profiles: {
        Row: {
          active: boolean
          assigned_at: string
          profile: string
          user_id: string
        }
        Insert: {
          active?: boolean
          assigned_at?: string
          profile: string
          user_id: string
        }
        Update: {
          active?: boolean
          assigned_at?: string
          profile?: string
          user_id?: string
        }
        Relationships: []
      }
      campaign_calendar: {
        Row: {
          auto_advance: boolean
          day: number
          festival: string | null
          id: boolean
          last_round: number | null
          month: number
          published_at: string | null
          published_week: number
          updated_at: string
          updated_by: string | null
          version: number
          year: number
        }
        Insert: {
          auto_advance?: boolean
          day?: number
          festival?: string | null
          id?: boolean
          last_round?: number | null
          month?: number
          published_at?: string | null
          published_week?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
          year?: number
        }
        Update: {
          auto_advance?: boolean
          day?: number
          festival?: string | null
          id?: boolean
          last_round?: number | null
          month?: number
          published_at?: string | null
          published_week?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
          year?: number
        }
        Relationships: []
      }
      campaign_houses: {
        Row: {
          active: boolean
          archive_house_id: string | null
          castle: string | null
          crest: string | null
          details: string
          folder_id: string | null
          id: string
          lord_name: string | null
          name: string
          region: string | null
          review_note: string | null
          season: number
          source: string
        }
        Insert: {
          active?: boolean
          archive_house_id?: string | null
          castle?: string | null
          crest?: string | null
          details?: string
          folder_id?: string | null
          id: string
          lord_name?: string | null
          name: string
          region?: string | null
          review_note?: string | null
          season?: number
          source?: string
        }
        Update: {
          active?: boolean
          archive_house_id?: string | null
          castle?: string | null
          crest?: string | null
          details?: string
          folder_id?: string | null
          id?: string
          lord_name?: string | null
          name?: string
          region?: string | null
          review_note?: string | null
          season?: number
          source?: string
        }
        Relationships: []
      }
      campaign_letter_consequences: {
        Row: {
          active: boolean
          changes: Json
          created_at: string
          created_by: string
          explanation: string
          house_id: string
          id: string
          letter_id: string
          operation_key: string
          reversal_key: string | null
          reversal_reason: string | null
          reversed_at: string | null
          reversed_by: string | null
        }
        Insert: {
          active?: boolean
          changes: Json
          created_at?: string
          created_by: string
          explanation: string
          house_id: string
          id?: string
          letter_id: string
          operation_key: string
          reversal_key?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
        }
        Update: {
          active?: boolean
          changes?: Json
          created_at?: string
          created_by?: string
          explanation?: string
          house_id?: string
          id?: string
          letter_id?: string
          operation_key?: string
          reversal_key?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_letter_consequences_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_letter_consequences_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "campaign_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_letters: {
        Row: {
          administrative_actor: string | null
          batch_key: string | null
          campaign_date: string | null
          content: string
          conversation_id: string | null
          court_assignment: string | null
          court_member_id: string | null
          created_at: string
          creation_week: number | null
          deleted_at: string | null
          deleted_by: string | null
          delivered_at: string | null
          delivery_week: number | null
          historical_recipient_name: string | null
          historical_source: string | null
          house_sheet_version: number | null
          id: string
          last_synced_at: string | null
          letter_kind: string
          letter_number: number | null
          military_unit_id: string | null
          origin_house_id: string | null
          publication_state: string
          recipient_house_id: string | null
          recipient_player_id: string | null
          reply_to_id: string | null
          sender_name: string
          sender_player_id: string | null
          sender_user_id: string
          subject: string
          sync_state: string
          updated_at: string
          version: number
        }
        Insert: {
          administrative_actor?: string | null
          batch_key?: string | null
          campaign_date?: string | null
          content: string
          conversation_id?: string | null
          court_assignment?: string | null
          court_member_id?: string | null
          created_at?: string
          creation_week?: number | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivered_at?: string | null
          delivery_week?: number | null
          historical_recipient_name?: string | null
          historical_source?: string | null
          house_sheet_version?: number | null
          id?: string
          last_synced_at?: string | null
          letter_kind?: string
          letter_number?: number | null
          military_unit_id?: string | null
          origin_house_id?: string | null
          publication_state?: string
          recipient_house_id?: string | null
          recipient_player_id?: string | null
          reply_to_id?: string | null
          sender_name: string
          sender_player_id?: string | null
          sender_user_id?: string
          subject: string
          sync_state?: string
          updated_at?: string
          version?: number
        }
        Update: {
          administrative_actor?: string | null
          batch_key?: string | null
          campaign_date?: string | null
          content?: string
          conversation_id?: string | null
          court_assignment?: string | null
          court_member_id?: string | null
          created_at?: string
          creation_week?: number | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivered_at?: string | null
          delivery_week?: number | null
          historical_recipient_name?: string | null
          historical_source?: string | null
          house_sheet_version?: number | null
          id?: string
          last_synced_at?: string | null
          letter_kind?: string
          letter_number?: number | null
          military_unit_id?: string | null
          origin_house_id?: string | null
          publication_state?: string
          recipient_house_id?: string | null
          recipient_player_id?: string | null
          reply_to_id?: string | null
          sender_name?: string
          sender_player_id?: string | null
          sender_user_id?: string
          subject?: string
          sync_state?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_letters_origin_house_id_fkey"
            columns: ["origin_house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_letters_recipient_house_id_fkey"
            columns: ["recipient_house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_letters_recipient_player_id_fkey"
            columns: ["recipient_player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_letters_sender_player_id_fkey"
            columns: ["sender_player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_newspaper_commissions: {
        Row: {
          body: string
          cost_wealth: number
          created_at: string
          house_id: string
          id: string
          image_path: string | null
          newspaper_id: string | null
          published_at: string | null
          rejected_at: string | null
          rejected_by: string | null
          rejection_note: string | null
          request_key: string
          requested_by: string
          seen_at: string | null
          state: string
          title: string
        }
        Insert: {
          body: string
          cost_wealth?: number
          created_at?: string
          house_id: string
          id?: string
          image_path?: string | null
          newspaper_id?: string | null
          published_at?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_note?: string | null
          request_key: string
          requested_by: string
          seen_at?: string | null
          state?: string
          title: string
        }
        Update: {
          body?: string
          cost_wealth?: number
          created_at?: string
          house_id?: string
          id?: string
          image_path?: string | null
          newspaper_id?: string | null
          published_at?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_note?: string | null
          request_key?: string
          requested_by?: string
          seen_at?: string | null
          state?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_newspaper_commissions_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_newspaper_commissions_newspaper_id_fkey"
            columns: ["newspaper_id"]
            isOneToOne: false
            referencedRelation: "campaign_newspapers"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_newspaper_engravings: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          image_path: string | null
          in_collection: boolean
          name: string
          public_src: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_path?: string | null
          in_collection?: boolean
          name: string
          public_src?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_path?: string | null
          in_collection?: boolean
          name?: string
          public_src?: string | null
        }
        Relationships: []
      }
      campaign_newspaper_reads: {
        Row: {
          newspaper_id: string
          read_at: string
          read_version: number
          user_id: string
        }
        Insert: {
          newspaper_id: string
          read_at?: string
          read_version: number
          user_id: string
        }
        Update: {
          newspaper_id?: string
          read_at?: string
          read_version?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_newspaper_reads_newspaper_id_fkey"
            columns: ["newspaper_id"]
            isOneToOne: false
            referencedRelation: "campaign_newspapers"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_newspaper_revisions: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: number
          newspaper_id: string
          previous_version: number
          snapshot: Json
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          newspaper_id: string
          previous_version: number
          snapshot: Json
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          newspaper_id?: string
          previous_version?: number
          snapshot?: Json
        }
        Relationships: [
          {
            foreignKeyName: "campaign_newspaper_revisions_newspaper_id_fkey"
            columns: ["newspaper_id"]
            isOneToOne: false
            referencedRelation: "campaign_newspapers"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_newspaper_settings: {
        Row: {
          font_style: string
          id: boolean
          subtitle: string
          template: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          font_style?: string
          id?: boolean
          subtitle?: string
          template?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          font_style?: string
          id?: boolean
          subtitle?: string
          template?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      campaign_newspaper_staff: {
        Row: {
          bio: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          photo_path: string | null
          sort_order: number
          specialty: string
          updated_at: string
        }
        Insert: {
          bio?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          photo_path?: string | null
          sort_order?: number
          specialty?: string
          updated_at?: string
        }
        Update: {
          bio?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          photo_path?: string | null
          sort_order?: number
          specialty?: string
          updated_at?: string
        }
        Relationships: []
      }
      campaign_newspaper_story_models: {
        Row: {
          blocks: Json
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          blocks?: Json
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          blocks?: Json
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      campaign_newspapers: {
        Row: {
          archived_at: string | null
          blocks: Json
          campaign_date: string
          cancelled_at: string | null
          created_at: string
          created_by: string
          edition_no: number
          font_style: string
          id: string
          pdf_path: string | null
          publication_revision: number
          publish_on: string | null
          published_at: string | null
          state: string
          subtitle: string
          template: string
          title: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        Insert: {
          archived_at?: string | null
          blocks?: Json
          campaign_date: string
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          edition_no?: number
          font_style?: string
          id?: string
          pdf_path?: string | null
          publication_revision?: number
          publish_on?: string | null
          published_at?: string | null
          state?: string
          subtitle?: string
          template?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          archived_at?: string | null
          blocks?: Json
          campaign_date?: string
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          edition_no?: number
          font_style?: string
          id?: string
          pdf_path?: string | null
          publication_revision?: number
          publish_on?: string | null
          published_at?: string | null
          state?: string
          subtitle?: string
          template?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: []
      }
      campaign_players: {
        Row: {
          active: boolean
          created_at: string
          details: string
          folder_id: string | null
          id: string
          lord_name: string | null
          name: string
          require_password_change: boolean
          roster_house_id: string | null
          roster_source: string | null
          user_id: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          details?: string
          folder_id?: string | null
          id?: string
          lord_name?: string | null
          name: string
          require_password_change?: boolean
          roster_house_id?: string | null
          roster_source?: string | null
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          details?: string
          folder_id?: string | null
          id?: string
          lord_name?: string | null
          name?: string
          require_password_change?: boolean
          roster_house_id?: string | null
          roster_source?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_players_roster_house_id_fkey"
            columns: ["roster_house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_records: {
        Row: {
          content: string
          created_at: string
          created_by: string
          house_id: string | null
          id: string
          kind: string
          last_synced_at: string | null
          player_id: string | null
          source_file_id: string | null
          source_modified_at: string | null
          sync_state: string
          title: string
          updated_at: string
          updated_by: string
          version: number
          visibility: string
        }
        Insert: {
          content?: string
          created_at?: string
          created_by?: string
          house_id?: string | null
          id?: string
          kind: string
          last_synced_at?: string | null
          player_id?: string | null
          source_file_id?: string | null
          source_modified_at?: string | null
          sync_state?: string
          title: string
          updated_at?: string
          updated_by?: string
          version?: number
          visibility: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string
          house_id?: string | null
          id?: string
          kind?: string
          last_synced_at?: string | null
          player_id?: string | null
          source_file_id?: string | null
          source_modified_at?: string | null
          sync_state?: string
          title?: string
          updated_at?: string
          updated_by?: string
          version?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_records_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_records_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_public_translations: {
        Row: {
          id: string
          entity_type: string
          entity_id: string
          field_name: string
          locale: string
          translated_text: string
          review_state: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          entity_type: string
          entity_id: string
          field_name: string
          locale: string
          translated_text: string
          review_state: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          entity_type?: string
          entity_id?: string
          field_name?: string
          locale?: string
          translated_text?: string
          review_state?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      campaign_translations: {
        Row: {
          entity_id: string
          entity_type: string
          field_name: string
          id: string
          locale: string
          translated_text: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          entity_id: string
          entity_type: string
          field_name: string
          id?: string
          locale: string
          translated_text: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          entity_id?: string
          entity_type?: string
          field_name?: string
          id?: string
          locale?: string
          translated_text?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      house_catalog: {
        Row: {
          archive_data: Json
          classification: string
          gallery: Json
          id: string
          name: string
          narrative_text: string | null
          public_reviewed: boolean
          region: string
          source_folder_id: string | null
          source_modified_at: string | null
          updated_at: string
        }
        Insert: {
          archive_data: Json
          classification?: string
          gallery?: Json
          id: string
          name: string
          narrative_text?: string | null
          public_reviewed?: boolean
          region: string
          source_folder_id?: string | null
          source_modified_at?: string | null
          updated_at?: string
        }
        Update: {
          archive_data?: Json
          classification?: string
          gallery?: Json
          id?: string
          name?: string
          narrative_text?: string | null
          public_reviewed?: boolean
          region?: string
          source_folder_id?: string | null
          source_modified_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      house_memberships: {
        Row: {
          authorized_at: string
          authorized_by: string
          can_edit: boolean
          can_edit_attributes: boolean
          house_id: string
          player_id: string
        }
        Insert: {
          authorized_at?: string
          authorized_by?: string
          can_edit?: boolean
          can_edit_attributes?: boolean
          house_id: string
          player_id: string
        }
        Update: {
          authorized_at?: string
          authorized_by?: string
          can_edit?: boolean
          can_edit_attributes?: boolean
          house_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_memberships_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "house_memberships_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_receipts: {
        Row: {
          letter_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          letter_id: string
          read_at?: string
          user_id?: string
        }
        Update: {
          letter_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "letter_receipts_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "campaign_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_replies: {
        Row: {
          administrative_actor: string | null
          author_name: string
          author_player_id: string | null
          author_user_id: string
          campaign_date: string | null
          content: string
          conversation_id: string | null
          created_at: string
          creation_week: number | null
          deleted_at: string | null
          delivered_at: string | null
          delivery_week: number | null
          house_id: string | null
          id: string
          idempotency_key: string
          last_synced_at: string | null
          letter_id: string
          publication_state: string
          recipient_user_id: string
          reply_to_id: string | null
          sync_state: string
          updated_at: string
          version: number
        }
        Insert: {
          administrative_actor?: string | null
          author_name: string
          author_player_id?: string | null
          author_user_id?: string
          campaign_date?: string | null
          content: string
          conversation_id?: string | null
          created_at?: string
          creation_week?: number | null
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_week?: number | null
          house_id?: string | null
          id?: string
          idempotency_key: string
          last_synced_at?: string | null
          letter_id: string
          publication_state?: string
          recipient_user_id: string
          reply_to_id?: string | null
          sync_state?: string
          updated_at?: string
          version?: number
        }
        Update: {
          administrative_actor?: string | null
          author_name?: string
          author_player_id?: string | null
          author_user_id?: string
          campaign_date?: string | null
          content?: string
          conversation_id?: string | null
          created_at?: string
          creation_week?: number | null
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_week?: number | null
          house_id?: string | null
          id?: string
          idempotency_key?: string
          last_synced_at?: string | null
          letter_id?: string
          publication_state?: string
          recipient_user_id?: string
          reply_to_id?: string | null
          sync_state?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "letter_replies_author_player_id_fkey"
            columns: ["author_player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_replies_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_replies_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "campaign_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_reply_versions: {
        Row: {
          author: string
          created_at: string
          id: string
          reply_id: string
          snapshot: Json
          version: number
        }
        Insert: {
          author: string
          created_at?: string
          id?: string
          reply_id: string
          snapshot: Json
          version: number
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          reply_id?: string
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "letter_reply_versions_reply_id_fkey"
            columns: ["reply_id"]
            isOneToOne: false
            referencedRelation: "letter_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_rounds: {
        Row: {
          closed: boolean
          closed_at: string | null
          closed_by: string | null
          harptos_period: string | null
          number: number
          opened_at: string | null
          opened_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          closed?: boolean
          closed_at?: string | null
          closed_by?: string | null
          harptos_period?: string | null
          number: number
          opened_at?: string | null
          opened_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          closed?: boolean
          closed_at?: string | null
          closed_by?: string | null
          harptos_period?: string | null
          number?: number
          opened_at?: string | null
          opened_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      letter_versions: {
        Row: {
          author: string
          created_at: string
          id: string
          letter_id: string
          snapshot: Json
          version: number
        }
        Insert: {
          author: string
          created_at?: string
          id?: string
          letter_id: string
          snapshot: Json
          version: number
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          letter_id?: string
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "letter_versions_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "campaign_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      narrator_mail_notes: {
        Row: {
          id: string
          letter_id: string | null
          notes: Json
          reply_id: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          id: string
          letter_id?: string | null
          notes?: Json
          reply_id?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          id?: string
          letter_id?: string | null
          notes?: Json
          reply_id?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "narrator_mail_notes_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "campaign_letters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "narrator_mail_notes_reply_id_fkey"
            columns: ["reply_id"]
            isOneToOne: false
            referencedRelation: "letter_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      noble_house_gm_notes: {
        Row: {
          house_id: string
          notes: string
          secret_state: Json
          updated_at: string
        }
        Insert: {
          house_id: string
          notes?: string
          secret_state?: Json
          updated_at?: string
        }
        Update: {
          house_id?: string
          notes?: string
          secret_state?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "noble_house_gm_notes_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: true
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      noble_house_ledger: {
        Row: {
          action: string
          actor: string
          after_state: Json
          before_state: Json
          campaign_month: number
          created_at: string
          explanation: string
          house_id: string
          id: string
          operation_key: string
          rule: string
          version: number
        }
        Insert: {
          action: string
          actor: string
          after_state: Json
          before_state: Json
          campaign_month: number
          created_at?: string
          explanation?: string
          house_id: string
          id?: string
          operation_key: string
          rule?: string
          version: number
        }
        Update: {
          action?: string
          actor?: string
          after_state?: Json
          before_state?: Json
          campaign_month?: number
          created_at?: string
          explanation?: string
          house_id?: string
          id?: string
          operation_key?: string
          rule?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "noble_house_ledger_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      noble_house_rule_overrides: {
        Row: {
          definition: Json
          id: string
          updated_at: string
          updated_by: string
          version: number
        }
        Insert: {
          definition: Json
          id: string
          updated_at?: string
          updated_by: string
          version?: number
        }
        Update: {
          definition?: Json
          id?: string
          updated_at?: string
          updated_by?: string
          version?: number
        }
        Relationships: []
      }
      noble_house_sheets: {
        Row: {
          house_id: string
          state: Json
          sync_state: string
          updated_at: string
          updated_by: string
          version: number
        }
        Insert: {
          house_id: string
          state?: Json
          sync_state?: string
          updated_at?: string
          updated_by: string
          version?: number
        }
        Update: {
          house_id?: string
          state?: Json
          sync_state?: string
          updated_at?: string
          updated_by?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "noble_house_sheets_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: true
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      noble_house_source_links: {
        Row: {
          actor: string
          after_version: number
          before_state: Json
          confirmed_totals: Json
          created_at: string
          house_id: string
          record_id: string
          source_file_id: string | null
          source_modified_at: string | null
          source_snapshot: Json
          source_version: number
        }
        Insert: {
          actor: string
          after_version: number
          before_state: Json
          confirmed_totals: Json
          created_at?: string
          house_id: string
          record_id: string
          source_file_id?: string | null
          source_modified_at?: string | null
          source_snapshot: Json
          source_version: number
        }
        Update: {
          actor?: string
          after_version?: number
          before_state?: Json
          confirmed_totals?: Json
          created_at?: string
          house_id?: string
          record_id?: string
          source_file_id?: string | null
          source_modified_at?: string | null
          source_snapshot?: Json
          source_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "noble_house_source_links_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: true
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noble_house_source_links_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "campaign_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_versions: {
        Row: {
          author: string | null
          created_at: string
          id: string
          record_id: string | null
          snapshot: Json
          version: number
        }
        Insert: {
          author?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          snapshot: Json
          version: number
        }
        Update: {
          author?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "record_versions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "campaign_records"
            referencedColumns: ["id"]
          },
        ]
      }
      spy_agent_removals: {
        Row: {
          agent_id: string
          codename: string
          owner_house_id: string
          portrait_id: string | null
          refunded_wealth: number
          removed_at: string
          removed_by: string
          request_key: string
        }
        Insert: {
          agent_id: string
          codename: string
          owner_house_id: string
          portrait_id?: string | null
          refunded_wealth: number
          removed_at?: string
          removed_by: string
          request_key: string
        }
        Update: {
          agent_id?: string
          codename?: string
          owner_house_id?: string
          portrait_id?: string | null
          refunded_wealth?: number
          removed_at?: string
          removed_by?: string
          request_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "spy_agent_removals_agent_id_owner_house_id_fkey"
            columns: ["agent_id", "owner_house_id"]
            isOneToOne: false
            referencedRelation: "spy_assets"
            referencedColumns: ["id", "owner_house_id"]
          },
          {
            foreignKeyName: "spy_agent_removals_owner_house_id_fkey"
            columns: ["owner_house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      spy_agent_upgrades: {
        Row: {
          agent_id: string
          cost_wealth: number
          owner_house_id: string
          purchased_at: string
          purchased_by: string
          request_key: string
          upgrade_code: string
        }
        Insert: {
          agent_id: string
          cost_wealth?: number
          owner_house_id: string
          purchased_at?: string
          purchased_by: string
          request_key: string
          upgrade_code: string
        }
        Update: {
          agent_id?: string
          cost_wealth?: number
          owner_house_id?: string
          purchased_at?: string
          purchased_by?: string
          request_key?: string
          upgrade_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "spy_agent_upgrades_agent_id_owner_house_id_fkey"
            columns: ["agent_id", "owner_house_id"]
            isOneToOne: false
            referencedRelation: "spy_assets"
            referencedColumns: ["id", "owner_house_id"]
          },
          {
            foreignKeyName: "spy_agent_upgrades_owner_house_id_fkey"
            columns: ["owner_house_id"]
            isOneToOne: false
            referencedRelation: "campaign_houses"
            referencedColumns: ["id"]
          },
        ]
      }
      spy_intelligence_admin_audit: {
        Row: {
          action: string
          actor: string
          after_snapshot: Json | null
          before_snapshot: Json | null
          campaign_date_key: string
          created_at: string
          dossier_id: string
          id: string
          objective: string
          reason: string
          subject_key: string
        }
        Insert: {
          action: string
          actor: string
          after_snapshot?: Json | null
          before_snapshot?: Json | null
          campaign_date_key: string
          created_at?: string
          dossier_id: string
          id?: string
          objective: string
          reason: string
          subject_key: string
        }
        Update: {
          action?: string
          actor?: string
          after_snapshot?: Json | null
          before_snapshot?: Json | null
          campaign_date_key?: string
          created_at?: string
          dossier_id?: string
          id?: string
          objective?: string
          reason?: string
          subject_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "spy_intelligence_admin_audit_dossier_id_fkey"
            columns: ["dossier_id"]
            isOneToOne: false
            referencedRelation: "spy_intelligence_dossiers"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_outbox: {
        Row: {
          attempts: number
          created_at: string
          entity_id: string
          entity_type: string
          error: string | null
          id: string
          last_attempt_at: string | null
          next_attempt_at: string
          payload: Json
          state: string
          version: number
        }
        Insert: {
          attempts?: number
          created_at?: string
          entity_id: string
          entity_type: string
          error?: string | null
          id?: string
          last_attempt_at?: string | null
          next_attempt_at?: string
          payload: Json
          state?: string
          version?: number
        }
        Update: {
          attempts?: number
          created_at?: string
          entity_id?: string
          entity_type?: string
          error?: string | null
          id?: string
          last_attempt_at?: string | null
          next_attempt_at?: string
          payload?: Json
          state?: string
          version?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: string
          user_id: string
        }
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_letter_consequence: {
        Args: {
          p_changes: Json
          p_expected_version: number
          p_explanation: string
          p_house: string
          p_key: string
          p_letter: string
        }
        Returns: Json
      }
      calendar_mail_events: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      campaign_access_active: { Args: never; Returns: boolean }
      campaign_representation_action: {
        Args: { p_action: string; p_args: Json }
        Returns: Json
      }
      commit_noble_house_operation: {
        Args: {
          p_action: string
          p_actor: string
          p_explanation: string
          p_house: string
          p_key: string
          p_rule: string
          p_state: Json
          p_version: number
        }
        Returns: Json
      }
      current_campaign_profile: { Args: never; Returns: string }
      dated_mail_action: {
        Args: { p_action: string; p_args: Json; p_date: string }
        Returns: Json
      }
      delete_campaign_letter: { Args: { p_id: string }; Returns: undefined }
      delete_campaign_newspaper: {
        Args: { p_newspaper: string }
        Returns: undefined
      }
      delete_campaign_newspaper_draft: {
        Args: { p_newspaper: string }
        Returns: undefined
      }
      delete_letter_reply: {
        Args: { p_id: string; p_version: number }
        Returns: undefined
      }
      edit_campaign_letter: {
        Args: {
          p_content: string
          p_id: string
          p_subject: string
          p_version: number
        }
        Returns: Json
      }
      edit_letter_reply: {
        Args: { p_content: string; p_id: string; p_version: number }
        Returns: Json
      }
      edit_linked_mail_draft: {
        Args: {
          p_content: string
          p_court: string
          p_id: string
          p_origin: string
          p_role: string
          p_subject: string
          p_unit: string
          p_version: number
        }
        Returns: Json
      }
      get_campaign_calendar: { Args: never; Returns: Json }
      get_campaign_chronology: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      get_campaign_schedule_drafts: { Args: never; Returns: Json }
      get_campaign_schedule_events: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      get_campaign_time_history: { Args: { p_limit?: number }; Returns: Json }
      get_character_age_dashboard: {
        Args: { p_limit?: number; p_target_year?: number; p_year?: number }
        Returns: Json
      }
      get_character_registry_hub: { Args: { p_limit?: number }; Returns: Json }
      get_character_year_transitions: {
        Args: { p_limit?: number }
        Returns: Json
      }
      get_house_character_ages: { Args: { p_house: string }; Returns: Json }
      get_newspaper_calendar_events: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      get_public_campaign_time: { Args: never; Returns: Json }
      get_temporal_consumer_dashboard: {
        Args: { p_limit?: number }
        Returns: Json
      }
      get_temporal_release_preflight: { Args: never; Returns: Json }
      house_gallery_mail_images: { Args: { p_house: string }; Returns: Json }
      in_campaign_house: {
        Args: { edit_required?: boolean; h: string }
        Returns: boolean
      }
      is_campaign_admin: { Args: never; Returns: boolean }
      mail_compose_options: { Args: never; Returns: Json }
      mail_insights: { Args: never; Returns: Json }
      mail_insights_grouped: { Args: { p_house_ids: string[] }; Returns: Json }
      mail_overview_grouped: { Args: { p_house_ids: string[] }; Returns: Json }
      mail_page: {
        Args: { p_filters?: Json; p_page?: number; p_size?: number }
        Returns: Json
      }
      mail_trash_page: {
        Args: { p_filters?: Json; p_page?: number; p_size?: number }
        Returns: Json
      }
      mark_campaign_newspaper_read: {
        Args: { p_newspaper: string }
        Returns: number
      }
      mark_campaign_newspaper_unread: {
        Args: { p_newspaper: string }
        Returns: undefined
      }
      mark_letter_read: { Args: { p_id: string }; Returns: undefined }
      mark_newspaper_commissions_seen: {
        Args: { p_house: string }
        Returns: number
      }
      newspaper_commission_story: {
        Args: {
          p_body: string
          p_house: string
          p_image_path: string
          p_key: string
          p_title: string
        }
        Returns: Json
      }
      newspaper_reject_commission: {
        Args: { p_commission: string; p_note: string }
        Returns: Json
      }
      player_send_letter: {
        Args: { p_content: string; p_key: string; p_subject: string }
        Returns: string
      }
      player_send_letter_to: {
        Args: {
          p_content: string
          p_house: string
          p_key: string
          p_subject: string
        }
        Returns: string
      }
      preview_campaign_time_change: {
        Args: {
          p_allow_backdate?: boolean
          p_count?: number
          p_date?: string
          p_mode: string
          p_version: number
        }
        Returns: Json
      }
      preview_house_time_impacts: {
        Args: { p_target_date: string; p_version: number }
        Returns: Json
      }
      public_player_houses: {
        Args: never
        Returns: {
          house_id: string
        }[]
      }
      publish_campaign_time_change: {
        Args: {
          p_allow_backdate?: boolean
          p_count?: number
          p_date?: string
          p_key: string
          p_mode: string
          p_reason?: string
          p_version: number
        }
        Returns: Json
      }
      publish_due_campaign_newspapers: { Args: never; Returns: number }
      replay_temporal_delivery: { Args: { p_id: string }; Returns: Json }
      reply_campaign_letter: {
        Args: { p_content: string; p_key: string; p_letter: string }
        Returns: string
      }
      reply_delivery_week: { Args: { p_recipient: string }; Returns: number }
      reply_weekly_message: {
        Args: {
          p_content: string
          p_draft?: boolean
          p_key: string
          p_letter: string
          p_reply: string
        }
        Returns: string
      }
      resolve_temporal_delivery: {
        Args: {
          p_id: string
          p_note: string
          p_request_key: string
          p_status: string
        }
        Returns: Json
      }
      restore_campaign_letter: { Args: { p_id: string }; Returns: undefined }
      restore_letter_reply: {
        Args: { p_id: string; p_version: number }
        Returns: undefined
      }
      reverse_letter_consequence: {
        Args: {
          p_expected_version: number
          p_id: string
          p_key: string
          p_reason: string
        }
        Returns: Json
      }
      save_campaign_record: {
        Args: {
          p_content: string
          p_id: string
          p_title: string
          p_version: number
        }
        Returns: Json
      }
      save_campaign_schedule_event: { Args: { p_payload: Json }; Returns: Json }
      save_weekly_reply_draft: {
        Args: {
          p_content: string
          p_id: string
          p_letter: string
          p_reply: string
        }
        Returns: string
      }
      schedule_letter_draft: {
        Args: { p_id: string; p_week: number }
        Returns: undefined
      }
      schedule_weekly_reply_draft: {
        Args: { p_id: string }
        Returns: undefined
      }
      send_campaign_letter_batch: {
        Args: {
          p_content: string
          p_key: string
          p_kind: string
          p_number: number
          p_recipients: string[]
          p_subject: string
        }
        Returns: number
      }
      send_campaign_message: {
        Args: {
          p_content: string
          p_key: string
          p_recipient: string
          p_subject: string
        }
        Returns: string
      }
      send_linked_mail: {
        Args: {
          p_content: string
          p_court?: string
          p_draft?: boolean
          p_key: string
          p_origin: string
          p_role?: string
          p_subject: string
          p_targets: string[]
          p_unit?: string
          p_week?: number
        }
        Returns: Json
      }
      set_letter_round: {
        Args: { p_closed: boolean; p_number: number }
        Returns: undefined
      }
      spy_assign_agent_portrait: {
        Args: {
          p_agent: string
          p_expected_version: number
          p_house: string
          p_portrait: string
        }
        Returns: Json
      }
      spy_buy_agent_upgrade: {
        Args: {
          p_agent: string
          p_code: string
          p_expected_agent_version: number
          p_expected_house_version: number
          p_house: string
          p_key: string
        }
        Returns: Json
      }
      spy_cancel_house_mission: {
        Args: {
          p_expected_version: number
          p_house: string
          p_operation: string
          p_request_key: string
        }
        Returns: Json
      }
      spy_create_agent: {
        Args: {
          p_codename: string
          p_house: string
          p_portrait: string
          p_request_key: string
          p_source_holding: string
          p_upgrades: string[]
        }
        Returns: Json
      }
      spy_get_regional_strategy: { Args: { p_house: string }; Returns: Json }
      spy_house_counterintelligence: {
        Args: { p_house: string }
        Returns: Json
      }
      spy_house_management: { Args: { p_house: string }; Returns: Json }
      spy_house_mission_timeline: { Args: { p_house: string }; Returns: Json }
      spy_intelligence_admin_action: {
        Args: {
          p_action: string
          p_dossier: string
          p_objective: string
          p_reason: string
          p_resources?: Json
          p_subject_key: string
        }
        Returns: Json
      }
      spy_intelligence_admin_options: {
        Args: { p_dossier: string }
        Returns: Json
      }
      spy_intelligence_admin_pending: { Args: never; Returns: Json }
      spy_intelligence_finalize: {
        Args: { p_operation: string; p_resources?: Json }
        Returns: Json
      }
      spy_intelligence_operation_status: {
        Args: { p_operation: string }
        Returns: Json
      }
      spy_intelligence_read: { Args: { p_house?: string }; Returns: Json }
      spy_intelligence_source_items: {
        Args: { p_objective: string; p_resources?: Json; p_target: string }
        Returns: Json
      }
      spy_narrator_incident_history: { Args: never; Returns: Json }
      spy_narrator_noble_defense_source: {
        Args: { p_house: string }
        Returns: Json
      }
      spy_narrator_operations_dashboard: { Args: never; Returns: Json }
      spy_player_mission_preview: {
        Args: { p_agent: string; p_house: string; p_target: string }
        Returns: Json
      }
      spy_public_noble_targets: {
        Args: never
        Returns: {
          id: string
          name: string
          region: string
        }[]
      }
      spy_recruit_agent: {
        Args: {
          p_codename: string
          p_house: string
          p_request_key: string
          p_source_holding: string
        }
        Returns: Json
      }
      spy_recruitment_options: { Args: { p_house: string }; Returns: Json }
      spy_remove_agent: {
        Args: {
          p_agent: string
          p_expected_agent_version: number
          p_expected_house_version: number
          p_house: string
          p_request_key: string
        }
        Returns: Json
      }
      spy_rename_agent: {
        Args: {
          p_agent: string
          p_expected_version: number
          p_house: string
          p_name: string
          p_request_key: string
        }
        Returns: Json
      }
      spy_resolve_agent_mission: {
        Args: {
          p_discovered: boolean
          p_expected_version: number
          p_guard_override: boolean
          p_modifier: number
          p_operation: string
          p_prison_override: boolean
          p_reason: string
          p_request_key: string
          p_roll: number
        }
        Returns: Json
      }
      spy_review_region_link: {
        Args: {
          p_approved: boolean
          p_bidirectional: boolean
          p_blocked: boolean
          p_expected_version: number
          p_from: string
          p_id: string
          p_passage: string
          p_reason: string
          p_request_key: string
          p_source: string
          p_to: string
          p_visibility: string
        }
        Returns: Json
      }
      spy_submit_house_mission:
        | {
            Args: {
              p_agent: string
              p_destination: string
              p_expected_agent_version: number
              p_expected_calendar_version: number
              p_house: string
              p_request_key: string
              p_target: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_agent: string
              p_destination: string
              p_expected_agent_version: number
              p_expected_calendar_version: number
              p_house: string
              p_objective: string
              p_request_key: string
              p_target: string
            }
            Returns: Json
          }
      start_campaign_representation: {
        Args: { p_player: string }
        Returns: undefined
      }
      stop_campaign_representation: { Args: never; Returns: undefined }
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
