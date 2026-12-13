import { createClient } from '@supabase/supabase-js'
import type { Database, Enums as E, Tables as T } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY (ver .env.example)')

export const supabase = createClient<Database>(url, key, { auth: { flowType: 'pkce' } })

export type EventRow = T<'events'>
export type Item = T<'items'>
export type Contribution = T<'contributions'>
export type EventMedia = T<'event_media'>
export type WorkStage = T<'work_stages'>
export type Room = E<'item_room'>
export type StageStatus = E<'stage_status'>
export type Role = E<'member_role'>
