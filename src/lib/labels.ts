import type { Room, StageStatus } from './supabase'
import type { Theme } from './themes'

const ROOMS: Record<Room, string> = {
  cocina: 'Cocina', living: 'Sala', comedor: 'Comedor', dormitorio: 'Dormitorio', bano: 'Baño', lavadero: 'Lavandería', general: 'General',
  ropa: 'Ropa', paseo: 'Paseo', comida: 'Comida y bebida', decoracion: 'Decoración', musica: 'Música', regalos: 'Regalos', viaje: 'Viaje',
}
export const ROOM_KEYS = Object.keys(ROOMS) as [Room, ...Room[]]
export const roomName = (room: Room, theme: Theme) => theme.roomNames?.[room] ?? ROOMS[room]

export const STAGES: Record<StageStatus, string> = { pending: 'Falta', in_progress: 'En marcha', done: 'Listo' }
