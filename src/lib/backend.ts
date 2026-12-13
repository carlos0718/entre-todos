import { createClient } from '@aws-amplifygen3/backend-client-js'
import type { Database, Enums as E, Tables as T } from './database.types'

// Amplify pone estas dos variables al publicar, y «aws amplifygen3 local run» al desarrollar (ver vite.config.ts)
const url = import.meta.env.AMPLIFY_BACKEND_URL
const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Faltan los datos de la base. En desarrollo, inicia la app con: npm run dev:all')

export const backend = createClient<Database>(url, key, { auth: { locale: 'es' } })

export type EventRow = T<'events'>
export type Item = T<'items'>
export type Contribution = T<'contributions'>
export type EventMedia = T<'event_media'>
export type WorkStage = T<'work_stages'>
export type Room = E<'item_room'>
export type StageStatus = E<'stage_status'>
export type Role = E<'member_role'>
