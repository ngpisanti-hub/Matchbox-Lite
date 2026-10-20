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
      grading_policies: {
        Row: { id: string; school_id: string; academic_year_id: string; version: number; rounding_enabled: boolean; decimal_places: number; rounding_mode: "ROUND_HALF_UP"; created_by: string | null; created_at: string }
        Insert: { school_id: string; academic_year_id: string; version: number; rounding_enabled?: boolean; decimal_places?: number; created_by?: string | null }
        Update: never
        Relationships: []
      }

      score_templates: {
        Row: { id: string; school_id: string; course_offering_id: string; created_by: string; manifest: Json; created_at: string }
        Insert: { id?: string; school_id: string; course_offering_id: string; created_by?: string; manifest: Json; created_at?: string }
        Update: { manifest?: Json }
        Relationships: []
      }

      academic_years: {
        Row: {
          created_at: string
          end_date: string
          id: string
          name: string
          school_id: string
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          name: string
          school_id: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          school_id?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_years_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_categories: {
        Row: {
          course_offering_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          school_id: string
          sort_order: number
          updated_at: string
          weight_percent: number
        }
        Insert: {
          course_offering_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          school_id: string
          sort_order?: number
          updated_at?: string
          weight_percent: number
        }
        Update: {
          course_offering_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          school_id?: string
          sort_order?: number
          updated_at?: string
          weight_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessment_categories_course_offering_id_school_id_fkey"
            columns: ["course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_offerings"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      assessments: {
        Row: {
          assessment_date: string | null
          category_id: string | null
          course_offering_id: string
          created_at: string
          id: string
          max_score: number
          school_id: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assessment_date: string | null
          category_id?: string | null
          course_offering_id: string
          created_at?: string
          id?: string
          max_score: number
          school_id: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assessment_date?: string | null
          category_id?: string | null
          course_offering_id?: string
          created_at?: string
          id?: string
          max_score?: number
          school_id?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_category_id_course_offering_id_school_id_fkey"
            columns: ["category_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "assessment_categories"
            referencedColumns: ["id", "course_offering_id", "school_id"]
          },
          {
            foreignKeyName: "assessments_course_offering_id_school_id_fkey"
            columns: ["course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_offerings"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          school_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          school_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          school_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      course_enrollments: {
        Row: {
          attendance_percentage: number | null
          course_offering_id: string
          created_at: string
          enrollment_id: string
          id: string
          school_id: string
          status: string
          updated_at: string
        }
        Insert: {
          attendance_percentage?: number | null
          course_offering_id: string
          created_at?: string
          enrollment_id: string
          id?: string
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attendance_percentage?: number | null
          course_offering_id?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_offering_id_school_id_fkey"
            columns: ["course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_offerings"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "course_enrollments_enrollment_id_school_id_fkey"
            columns: ["enrollment_id", "school_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      course_offerings: {
        Row: {
          created_at: string
          id: string
          school_id: string
          section_id: string
          status: string
          subject_id: string
          teacher_id: string
          teacher_user_id: string | null
          term_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          school_id: string
          section_id: string
          status?: string
          subject_id: string
          teacher_id: string
          teacher_user_id?: string | null
          term_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          school_id?: string
          section_id?: string
          status?: string
          subject_id?: string
          teacher_id?: string
          teacher_user_id?: string | null
          term_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_offerings_section_id_school_id_fkey"
            columns: ["section_id", "school_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "course_offerings_subject_id_school_id_fkey"
            columns: ["subject_id", "school_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "course_offerings_teacher_school_fkey"
            columns: ["teacher_id", "school_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "course_offerings_teacher_user_id_fkey"
            columns: ["teacher_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_offerings_term_id_school_id_fkey"
            columns: ["term_id", "school_id"]
            isOneToOne: false
            referencedRelation: "terms"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      enrollment_history: {
        Row: {
          academic_year_id: string
          change_type: string
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string
          enrollment_id: string
          enrollment_number: number | null
          id: string
          school_id: string
          section_id: string
          status: string
          student_id: string
        }
        Insert: {
          academic_year_id: string
          change_type: string
          created_at?: string
          created_by?: string | null
          effective_from: string
          effective_to: string
          enrollment_id: string
          enrollment_number?: number | null
          id?: string
          school_id: string
          section_id: string
          status: string
          student_id: string
        }
        Update: {
          academic_year_id?: string
          change_type?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string
          enrollment_id?: string
          enrollment_number?: number | null
          id?: string
          school_id?: string
          section_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_history_academic_year_id_school_id_fkey"
            columns: ["academic_year_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollment_history_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_history_enrollment_id_school_id_fkey"
            columns: ["enrollment_id", "school_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollment_history_section_id_school_id_fkey"
            columns: ["section_id", "school_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollment_history_student_id_school_id_fkey"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      enrollments: {
        Row: {
          academic_year_id: string
          created_at: string
          enrolled_on: string
          enrollment_number: number | null
          id: string
          school_id: string
          section_id: string
          status: string
          student_id: string
          updated_at: string
          withdrawn_on: string | null
        }
        Insert: {
          academic_year_id: string
          created_at?: string
          enrolled_on: string
          enrollment_number?: number | null
          id?: string
          school_id: string
          section_id: string
          status?: string
          student_id: string
          updated_at?: string
          withdrawn_on?: string | null
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          enrolled_on?: string
          enrollment_number?: number | null
          id?: string
          school_id?: string
          section_id?: string
          status?: string
          student_id?: string
          updated_at?: string
          withdrawn_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_academic_year_id_school_id_fkey"
            columns: ["academic_year_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollments_section_id_school_id_fkey"
            columns: ["section_id", "school_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "enrollments_student_id_school_id_fkey"
            columns: ["student_id", "school_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      final_results: {
        Row: {
          calculated_at: string | null
          calculation_snapshot: Json
          course_enrollment_id: string
          course_offering_id: string
          created_at: string
          grade_value: number | null
          id: string
          raw_score: number | null
          grading_policy_id: string | null
          normalized_score: number | null
          school_id: string
          special_result: string | null
          updated_at: string
        }
        Insert: {
          calculated_at?: string | null
          calculation_snapshot?: Json
          course_enrollment_id: string
          course_offering_id: string
          created_at?: string
          grade_value?: number | null
          id?: string
          raw_score?: number | null
          grading_policy_id?: string | null
          normalized_score?: number | null
          school_id: string
          special_result?: string | null
          updated_at?: string
        }
        Update: {
          calculated_at?: string | null
          calculation_snapshot?: Json
          course_enrollment_id?: string
          course_offering_id?: string
          created_at?: string
          grade_value?: number | null
          id?: string
          raw_score?: number | null
          grading_policy_id?: string | null
          normalized_score?: number | null
          school_id?: string
          special_result?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "final_results_course_enrollment_id_course_offering_id_scho_fkey"
            columns: ["course_enrollment_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id", "course_offering_id", "school_id"]
          },
          {
            foreignKeyName: "final_results_course_enrollment_id_course_offering_id_scho_fkey"
            columns: ["course_enrollment_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_grade_calculations"
            referencedColumns: [
              "course_enrollment_id",
              "course_offering_id",
              "school_id",
            ]
          },
        ]
      }
      grade_levels: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name_en: string | null
          name_th: string
          school_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th: string
          school_id: string
          sort_order: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th?: string
          school_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grade_levels_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      gradebook_status_history: {
        Row: {
          actor_user_id: string | null
          created_at: string
          from_status: string | null
          gradebook_id: string
          id: string
          note: string | null
          school_id: string
          to_status: string
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          from_status?: string | null
          gradebook_id: string
          id?: string
          note?: string | null
          school_id: string
          to_status: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          from_status?: string | null
          gradebook_id?: string
          id?: string
          note?: string | null
          school_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gradebook_status_history_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gradebook_status_history_gradebook_id_school_id_fkey"
            columns: ["gradebook_id", "school_id"]
            isOneToOne: false
            referencedRelation: "gradebooks"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      gradebooks: {
        Row: {
          correction_note: string | null
          course_offering_id: string
          created_at: string
          finalized_at: string | null
          finalized_by: string | null
          id: string
          locked_at: string | null
          locked_by: string | null
          school_id: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string
          version: number
        }
        Insert: {
          correction_note?: string | null
          course_offering_id: string
          created_at?: string
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          school_id: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          correction_note?: string | null
          course_offering_id?: string
          created_at?: string
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          school_id?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "gradebooks_course_offering_id_school_id_fkey"
            columns: ["course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_offerings"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "gradebooks_finalized_by_fkey"
            columns: ["finalized_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gradebooks_locked_by_fkey"
            columns: ["locked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gradebooks_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          first_name: string | null
          id: string
          last_name: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      school_memberships: {
        Row: {
          created_at: string
          is_active: boolean
          role: string
          school_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          is_active?: boolean
          role: string
          school_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          role?: string
          school_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_memberships_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name_en: string | null
          name_th: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th?: string
          updated_at?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          academic_year_id: string
          code: string
          created_at: string
          grade_level_id: string
          id: string
          is_active: boolean
          name_th: string
          school_id: string
          updated_at: string
        }
        Insert: {
          academic_year_id: string
          code: string
          created_at?: string
          grade_level_id: string
          id?: string
          is_active?: boolean
          name_th: string
          school_id: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          code?: string
          created_at?: string
          grade_level_id?: string
          id?: string
          is_active?: boolean
          name_th?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sections_academic_year_school_fkey"
            columns: ["academic_year_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "school_id"]
          },
          {
            foreignKeyName: "sections_grade_level_id_school_id_fkey"
            columns: ["grade_level_id", "school_id"]
            isOneToOne: false
            referencedRelation: "grade_levels"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
      student_scores: {
        Row: {
          assessment_id: string
          course_enrollment_id: string
          course_offering_id: string
          created_at: string
          id: string
          school_id: string
          score: number | null
          score_status: string
          teacher_note: string | null
          updated_at: string
        }
        Insert: {
          assessment_id: string
          course_enrollment_id: string
          course_offering_id: string
          created_at?: string
          id?: string
          school_id: string
          score?: number | null
          score_status?: string
          teacher_note?: string | null
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          course_enrollment_id?: string
          course_offering_id?: string
          created_at?: string
          id?: string
          school_id?: string
          score?: number | null
          score_status?: string
          teacher_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_scores_assessment_id_course_offering_id_school_id_fkey"
            columns: ["assessment_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id", "course_offering_id", "school_id"]
          },
          {
            foreignKeyName: "student_scores_course_enrollment_id_course_offering_id_sch_fkey"
            columns: ["course_enrollment_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id", "course_offering_id", "school_id"]
          },
          {
            foreignKeyName: "student_scores_course_enrollment_id_course_offering_id_sch_fkey"
            columns: ["course_enrollment_id", "course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_grade_calculations"
            referencedColumns: [
              "course_enrollment_id",
              "course_offering_id",
              "school_id",
            ]
          },
        ]
      }
      students: {
        Row: {
          created_at: string
          first_name_th: string
          gender: string | null
          id: string
          last_name_th: string
          nickname_th: string | null
          school_id: string
          status: string
          student_code: string
          title_th: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          first_name_th: string
          gender?: string | null
          id?: string
          last_name_th: string
          nickname_th?: string | null
          school_id: string
          status?: string
          student_code: string
          title_th?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          first_name_th?: string
          gender?: string | null
          id?: string
          last_name_th?: string
          nickname_th?: string | null
          school_id?: string
          status?: string
          student_code?: string
          title_th?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          grading_scheme: string
          id: string
          is_active: boolean
          name_en: string | null
          name_th: string
          school_id: string
          subject_code: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          grading_scheme?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th: string
          school_id: string
          subject_code: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          grading_scheme?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th?: string
          school_id?: string
          subject_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          created_at: string
          display_name: string | null
          first_name_th: string
          id: string
          is_active: boolean
          last_name_th: string
          profile_id: string | null
          school_id: string
          teacher_code: string
          title_th: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          first_name_th: string
          id?: string
          is_active?: boolean
          last_name_th: string
          profile_id?: string | null
          school_id: string
          teacher_code: string
          title_th?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          first_name_th?: string
          id?: string
          is_active?: boolean
          last_name_th?: string
          profile_id?: string | null
          school_id?: string
          teacher_code?: string
          title_th?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teachers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teachers_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      terms: {
        Row: {
          academic_year_id: string
          created_at: string
          end_date: string
          id: string
          name: string
          school_id: string
          start_date: string
          status: string
          term_number: number
          updated_at: string
        }
        Insert: {
          academic_year_id: string
          created_at?: string
          end_date: string
          id?: string
          name: string
          school_id: string
          start_date: string
          status?: string
          term_number: number
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          school_id?: string
          start_date?: string
          status?: string
          term_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "terms_academic_year_id_school_id_fkey"
            columns: ["academic_year_id", "school_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
    }
    Views: {
      course_grade_calculations: {
        Row: {
          available_score: number | null
          course_enrollment_id: string | null
          course_offering_id: string | null
          earned_score: number | null
          grade_value: number | null
          normalized_score: number | null
          school_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_offering_id_school_id_fkey"
            columns: ["course_offering_id", "school_id"]
            isOneToOne: false
            referencedRelation: "course_offerings"
            referencedColumns: ["id", "school_id"]
          },
        ]
      }
    }
    Functions: {
      review_course_results: { Args: { p_course_offering_id: string }; Returns: Json }
      preview_grading_policy: { Args: { p_academic_year_id: string; p_rounding_enabled: boolean; p_decimal_places: number }; Returns: Json }
      save_grading_policy: { Args: { p_academic_year_id: string; p_rounding_enabled: boolean; p_decimal_places: number; p_fingerprint: string; p_acknowledge: boolean }; Returns: string }

      ensure_classwork_category: { Args: { p_course_offering_id: string }; Returns: string }
      quick_add_assessment: { Args: { p_course_offering_id: string; p_category_id: string; p_title: string; p_max_score: number }; Returns: string }
      import_score_cells: { Args: { p_course_offering_id: string; p_entries: Json }; Returns: number }

      can_edit_course: {
        Args: { p_course_offering_id: string }
        Returns: boolean
      }
      can_view_student: { Args: { p_student_id: string }; Returns: boolean }
      close_student_enrollment: {
        Args: {
          p_effective_date: string
          p_enrollment_id: string
          p_target_status: string
        }
        Returns: string
      }
      has_school_role: {
        Args: { p_roles: string[]; p_school_id: string }
        Returns: boolean
      }
      is_course_teacher: {
        Args: { p_course_offering_id: string }
        Returns: boolean
      }
      is_school_member: { Args: { p_school_id: string }; Returns: boolean }
      refresh_course_results: {
        Args: { p_course_offering_id: string }
        Returns: undefined
      }
      save_score_grid: {
        Args: { p_course_offering_id: string; p_entries: Json }
        Returns: number
      }
      set_special_result: {
        Args: {
          p_attendance_percentage?: number
          p_course_enrollment_id: string
          p_special_result: string
        }
        Returns: {
          calculated_at: string | null
          calculation_snapshot: Json
          course_enrollment_id: string
          course_offering_id: string
          created_at: string
          grade_value: number | null
          id: string
          normalized_score: number | null
          school_id: string
          special_result: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "final_results"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      transfer_student_enrollment: {
        Args: {
          p_effective_date: string
          p_enrollment_id: string
          p_new_section_id: string
        }
        Returns: string
      }
      transition_gradebook: {
        Args: {
          p_course_offering_id: string
          p_note?: string
          p_target_status: string
        }
        Returns: {
          correction_note: string | null
          course_offering_id: string
          created_at: string
          finalized_at: string | null
          finalized_by: string | null
          id: string
          locked_at: string | null
          locked_by: string | null
          school_id: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "gradebooks"
          isOneToOne: true
          isSetofReturn: false
        }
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
