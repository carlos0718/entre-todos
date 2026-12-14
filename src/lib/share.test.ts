import { expect, test, vi } from 'vitest'
import { productMessage, shareOrCopy } from './share'

const data = { title: 'Refrigeradora', text: 'Mira esto:', url: 'https://app.test/casa/familia/lista/1?clave=abc' }
const clipboard = () => ({ writeText: vi.fn(async () => {}) })
const fails = (name: string) => async () => { throw Object.assign(new Error(name), { name }) }

test('usa el menú de compartir del celular', async () => {
  const device = { share: vi.fn(async () => {}), clipboard: clipboard() }
  expect(await shareOrCopy(data, device)).toBe('shared')
  expect(device.share).toHaveBeenCalledWith(data)
  expect(device.clipboard.writeText).not.toHaveBeenCalled()
})

test('sin menú de compartir copia el mensaje con el link', async () => {
  const device = { clipboard: clipboard() }
  expect(await shareOrCopy(data, device)).toBe('copied')
  expect(device.clipboard.writeText).toHaveBeenCalledWith(`Mira esto: ${data.url}`)
})

test('si la persona cierra el menú no hace nada más, y si el menú falla copia', async () => {
  const closed = { share: fails('AbortError'), clipboard: clipboard() }
  expect(await shareOrCopy(data, closed)).toBe('cancelled')
  expect(closed.clipboard.writeText).not.toHaveBeenCalled()
  expect(await shareOrCopy(data, { share: fails('NotAllowedError'), clipboard: clipboard() })).toBe('copied')
})

test('si tampoco puede copiar, avisa para mostrar el texto', async () => {
  expect(await shareOrCopy(data, {})).toBe('manual')
  expect(await shareOrCopy(data, { clipboard: { writeText: fails('NotAllowedError') } })).toBe('manual')
})

test('el mensaje nombra el producto, invita a sumarse y cuida la sorpresa', () => {
  const values = { item: 'Refrigeradora', event: 'Casa abuela', surprise: false, join: false }
  expect(productMessage(values)).toBe('Mira «Refrigeradora» en la lista de Casa abuela:')
  expect(productMessage({ ...values, surprise: true, join: true })).toBe('¡Shh, es sorpresa! ¿Te sumas? Vamos a regalar «Refrigeradora» entre varios para Casa abuela. Entra y toca «Me sumo»:')
})
