import type { Room, StageStatus } from './supabase'

export const ROOMS: Record<Room, string> = {
  cocina: 'Cocina', living: 'Living', comedor: 'Comedor', dormitorio: 'Dormitorio', bano: 'Baño', lavadero: 'Lavadero', general: 'Toda la casa',
}
export const ROOM_KEYS = Object.keys(ROOMS) as Room[]

export const STAGES: Record<StageStatus, string> = { pending: 'Falta', in_progress: 'En marcha', done: 'Listo' }
