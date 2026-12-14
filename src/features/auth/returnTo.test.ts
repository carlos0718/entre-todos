import { afterEach, expect, test, vi } from 'vitest'
import { clearReturnTo, readReturnTo, saveReturnTo } from './returnTo'

afterEach(() => { vi.useRealTimers() })

test('recupera la invitación completa después de entrar, hasta que se usa', () => {
  saveReturnTo('/casa-abuela/perez-gil?clave=abc123')
  expect(readReturnTo()).toBe('/casa-abuela/perez-gil?clave=abc123')
  clearReturnTo()
  expect(readReturnTo()).toBe('/')
})

test('el link de un producto vuelve a ese producto, con la clave', () => {
  saveReturnTo('/casa-abuela/perez-gil/lista/0b7c2a10-1d2e-4f3a-9b4c-5d6e7f8a9b0c?clave=abc123')
  expect(readReturnTo()).toBe('/casa-abuela/perez-gil/lista/0b7c2a10-1d2e-4f3a-9b4c-5d6e7f8a9b0c?clave=abc123')
})

test.each(['https://malo.test/x', '//malo.test/x', '/\\malo.test', 'javascript:alert(1)', '/auth/callback'])('ignora %s', (path) => {
  saveReturnTo(path)
  expect(readReturnTo()).toBe('/')
})

test('una invitación vieja no lleva a ningún lado', () => {
  vi.useFakeTimers({ now: 0 })
  saveReturnTo('/casa/familia')
  vi.setSystemTime(31 * 60 * 1000)
  expect(readReturnTo()).toBe('/')
})

test('tolera datos rotos', () => {
  localStorage.setItem('entre-todos:volver-a', '{')
  expect(readReturnTo()).toBe('/')
})
