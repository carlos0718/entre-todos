import { expect, test } from 'vitest'
import { inviteLink, isReservedSlug, productLink, slugify } from './slug'

test.each([
  ['Casa abuela', 'casa-abuela'],
  ['Perez Gil', 'perez-gil'],
  ['Gómez Núñez', 'gomez-nunez'],
  ['  Depto   de Sofi! ', 'depto-de-sofi'],
  ['Los pibes (2026)', 'los-pibes-2026'],
  ['🏠', ''],
])('slugify(%j)', (input, expected) => expect(slugify(input)).toBe(expected))

test('al recortar un texto largo no queda un guion al final', () => {
  expect(slugify(`${'a'.repeat(59)} b`)).toBe('a'.repeat(59))
})

test('reconoce las palabras reservadas', () => {
  expect(isReservedSlug(slugify('Nuevo'))).toBe(true)
  expect(isReservedSlug('casa-abuela')).toBe(false)
})

test('arma el link evento / familia / clave', () => {
  expect(inviteLink('https://app.test', { slug: 'casa-abuela', family_slug: 'perez-gil' }, 'abc')).toBe(
    'https://app.test/casa-abuela/perez-gil?clave=abc',
  )
})

test('el link de un producto va al producto y lleva la clave', () => {
  expect(productLink('https://app.test', { slug: 'casa-abuela', family_slug: 'perez-gil' }, 'p1', 'a b')).toBe(
    'https://app.test/casa-abuela/perez-gil/lista/p1?clave=a%20b',
  )
})
