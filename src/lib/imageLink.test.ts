import { afterEach, expect, test, vi } from 'vitest'
import { imageAddress, readImageLink } from './imageLink'

test.each([
  ['https://tienda.com/heladera.jpg?w=800', 'https://tienda.com/heladera.jpg?w=800'],
  ['  http://tienda.com/a b.png ', 'https://tienda.com/a%20b.png'],
  ['tienda.com/heladera.webp', 'https://tienda.com/heladera.webp'],
  ['https://www.google.com/imgres?imgurl=https%3A%2F%2Ftienda.com%2Fx.jpg&imgrefurl=https%3A%2F%2Ftienda.com', 'https://tienda.com/x.jpg'],
  ['https://www.google.com.ar/imgres?imgurl=http%3A%2F%2Ftienda.com%2Fx.jpg', 'https://tienda.com/x.jpg'],
  ['https://www.bing.com/images/search?view=detailV2&mediaurl=https%3A%2F%2Ftienda.com%2Fy.jpg', 'https://tienda.com/y.jpg'],
  ['data:image/png;base64,AAAA', 'data:image/png;base64,AAAA'],
])('de «%s» saca la imagen', (text, address) => expect(imageAddress(text)).toBe(address))

test.each(['', 'heladera', 'javascript:alert(1)', 'data:text/html;base64,AAAA', 'data:image/svg+xml;base64,AAAA', 'file:///etc/hosts', 'blob:https://x.com/1', 'https://localhost/a.jpg', 'https://192.168.0.1/a.jpg', 'https://ana:clave@tienda.com/a.jpg', `https://tienda.com/${'a'.repeat(2000)}`])(
  '«%s» no sirve', (text) => expect(imageAddress(text)).toBeNull())

afterEach(() => { vi.unstubAllGlobals() })

const stub = (response: () => Promise<Response>, width: number) => {
  vi.stubGlobal('fetch', vi.fn(response))
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ close() {} })))
  vi.stubGlobal('Image', class { onload?: () => void; onerror?: () => void; naturalWidth = width; set src(_: string) { queueMicrotask(() => (width ? this.onload?.() : this.onerror?.())) } })
}
const image = async () => new Response('x', { headers: { 'content-type': 'image/jpeg' } })
const page = async () => new Response('<html>', { headers: { 'content-type': 'text/html' } })
const blocked = async () => { throw new TypeError('CORS') }

test('si el sitio deja, se queda con una copia', async () => {
  stub(image, 500)
  expect(await readImageLink('https://tienda.com/a.jpg')).not.toBeTypeOf('string')
})
test('si el sitio no deja copiarla, se queda con la dirección', async () => {
  stub(blocked, 500)
  expect(await readImageLink('https://tienda.com/a.jpg')).toBe('https://tienda.com/a.jpg')
})
test('el link de la página del producto no sirve', async () => {
  stub(page, 0)
  await expect(readImageLink('https://tienda.com/heladera')).rejects.toThrow('IMAGE_LINK_INVALID')
})
