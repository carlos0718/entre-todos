import { describe, expect, test, vi } from 'vitest'
import { youtubeId } from './media'
import { bitrateFor, fitSize } from './video'

vi.mock('./supabase', () => ({ supabase: {} }))

test.each([
  ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s', 'dQw4w9WgXcQ'],
  ['youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ['https://m.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ['https://youtube.com.malo.example/watch?v=dQw4w9WgXcQ', null],
  ['https://vimeo.com/123', null],
  ['https://youtu.be/corto', null],
  ['', null],
])('youtubeId(%j)', (text, id) => expect(youtubeId(text)).toBe(id))

describe('video', () => {
  test('acostado o parado, el lado corto queda en 720 y con medidas pares', () => {
    expect(fitSize(1920, 1080)).toEqual({ width: 1280, height: 720 })
    expect(fitSize(1080, 1920)).toEqual({ width: 720, height: 1280 })
    expect(fitSize(640, 361)).toEqual({ width: 640, height: 362 })
  })

  test('un video largo baja la calidad para entrar, y si quedaría feo se rechaza', () => {
    expect(bitrateFor(30)).toBe(2_200_000)
    const fiveMinutes = bitrateFor(300)!
    expect((fiveMinutes + 128_000) * 300 / 8).toBeLessThanOrEqual(50 * 1024 * 1024)
    expect(bitrateFor(1200)).toBeNull()
  })
})
