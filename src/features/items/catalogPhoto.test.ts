/// <reference types="node" />
import { existsSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { slugify } from '@/lib/slug'
import { catalogItems, THEME_IDS, THEMES } from '@/lib/themes'
import { catalogPhoto } from './catalogPhoto'
import photos from './catalogPhotos.json'

const slugs = Object.keys(photos)

test('cada foto es de un producto del catálogo y tiene su archivo', () => {
  const known = new Set(THEME_IDS.flatMap((id) => catalogItems(THEMES[id]).map((item) => slugify(item.name))))
  expect(slugs.filter((slug) => !known.has(slug))).toEqual([])
  const files = existsSync('public/catalogo') ? readdirSync('public/catalogo') : []
  expect(files.sort()).toEqual(slugs.map((slug) => `${slug}.jpg`).sort())
})

test('un producto que no está en el catálogo no tiene foto', () => {
  expect(catalogPhoto({ name: 'Algo raro' })).toBeUndefined()
  expect(catalogPhoto({ name: 'constructor' })).toBeUndefined()
})

test.runIf(slugs.length > 0)('un dibujo elegido a mano le gana a la foto', () => {
  expect(catalogPhoto({ name: slugs[0]! })).toBe(`/catalogo/${slugs[0]}.jpg`)
  expect(catalogPhoto({ name: slugs[0]!, icon: 'regalo' })).toBeUndefined()
})
