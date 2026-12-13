import { ALL_FORMATS, BlobSource, BufferTarget, CanvasSink, Conversion, Input, Mp4OutputFormat, Output } from 'mediabunny'

// Límites del bucket event-videos, con margen para el audio y el contenedor
const MAX_BYTES = 50 * 1024 * 1024
const TARGET_BYTES = 44 * 1024 * 1024
const SHORT_SIDE = 720
const BEST_BITRATE = 2_200_000
const LOWEST_BITRATE = 900_000
const AUDIO_BITRATE = 128_000
const ACCEPTED = ['video/mp4', 'video/quicktime', 'video/webm']

export interface PreparedVideo { video: Blob; type: string; poster: Blob | null }

/** Bits por segundo para que un video de esta duración entre en el límite. null si quedaría con mala calidad. */
export function bitrateFor(seconds: number): number | null {
  const fits = (TARGET_BYTES * 8) / Math.max(seconds, 1) - AUDIO_BITRATE
  return fits < LOWEST_BITRATE ? null : Math.round(Math.min(BEST_BITRATE, fits))
}

/** Lleva el lado más corto a 720, en medidas pares como pide H.264. No agranda. */
export function fitSize(width: number, height: number) {
  const scale = Math.min(1, SHORT_SIDE / Math.min(width, height))
  const even = (side: number) => Math.round((side * scale) / 2) * 2
  return { width: even(width), height: even(height) }
}

/**
 * Pasa el video a MP4 H.264 de 720p en el mismo teléfono. Un minuto de cámara pesa más de 50 MB y en iPhone sale en HEVC,
 * que no todos los celulares reproducen. Si el navegador no puede convertirlo se sube el original, mientras entre.
 */
export async function prepareVideo(file: File, onProgress?: (done: number) => void): Promise<PreparedVideo> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  let poster: Blob | null = null
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null)
    if (track) {
      const seconds = await input.computeDuration()
      const size = fitSize(await track.getDisplayWidth(), await track.getDisplayHeight())
      poster = await posterOf(new CanvasSink(track, { ...size, fit: 'fill' }), Math.min(1, seconds / 2)).catch(() => null)
      const bitrate = bitrateFor(seconds)
      if (bitrate === null) throw new Error('VIDEO_TOO_LONG')

      const target = new BufferTarget()
      const conversion = await Conversion.init({
        input,
        output: new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }),
        tracks: 'primary',
        video: { ...size, fit: 'fill', codec: 'avc', bitrate, forceTranscode: true },
        audio: { codec: 'aac', bitrate: AUDIO_BITRATE },
        showWarnings: false,
      })
      // Que no se pierda el sonido por el camino: en ese caso conviene el original
      if (conversion.isValid && conversion.discardedTracks.every((dropped) => dropped.track.type !== 'audio')) {
        conversion.onProgress = onProgress
        await conversion.execute()
        if (target.buffer && target.buffer.byteLength <= MAX_BYTES) return { video: new Blob([target.buffer], { type: 'video/mp4' }), type: 'video/mp4', poster }
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'VIDEO_TOO_LONG') throw error
  } finally {
    input.dispose()
  }

  if (!ACCEPTED.includes(file.type) || file.size > MAX_BYTES) throw new Error('VIDEO_UNSUPPORTED')
  return { video: file, type: file.type, poster }
}

async function posterOf(sink: CanvasSink, second: number): Promise<Blob | null> {
  const frame = (await sink.getCanvas(second)) ?? (await sink.getCanvas(0))
  if (!frame) return null
  const { canvas } = frame
  if (canvas instanceof HTMLCanvasElement) return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
}
