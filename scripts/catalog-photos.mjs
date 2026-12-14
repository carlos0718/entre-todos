// Fotos de los productos precargados, desde Pixabay. Se usa a mano cuando se suma un producto al catálogo; la app no lo necesita.
//   node scripts/catalog-photos.mjs buscar [producto…]   deja candidatas para mirar en .files.local/catalogo/index.html
//   node scripts/catalog-photos.mjs guardar torta=123 …  baja las elegidas a public/catalogo (usa «sips», de macOS)
// La clave de Pixabay se lee de .secrets/pixabay.txt, que no se sube a GitHub.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

const root = new URL('..', import.meta.url).pathname
const work = `${root}.files.local/catalogo`
const list = `${root}src/features/items/catalogPhotos.json`
const queries = JSON.parse(readFileSync(`${root}scripts/catalog-queries.json`, 'utf8'))
const [action, ...args] = process.argv.slice(2)
mkdirSync(work, { recursive: true })

const readJson = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return {} } }

async function ask(params) {
  const key = readFileSync(`${root}.secrets/pixabay.txt`, 'utf8').trim()
  const response = await fetch(`https://pixabay.com/api/?${new URLSearchParams({ key, image_type: 'photo', safesearch: 'true', ...params })}`)
  if (!response.ok) throw new Error(`Pixabay respondió ${response.status}: ${(await response.text()).slice(0, 120)}`)
  await wait(700) // El límite es de 100 pedidos por minuto
  return (await response.json()).hits
}

if (action === 'buscar') {
  const found = readJson(`${work}/candidatas.json`)
  for (const slug of args.length > 0 ? args : Object.keys(queries)) {
    // «producto=otra búsqueda» prueba otras palabras sin tocar la lista
    const [name, query = queries[name]] = slug.split('=')
    const hits = await ask({ q: query, per_page: '12' })
    found[name] = hits.map((hit) => ({ id: hit.id, page: hit.pageURL, preview: hit.previewURL, tags: hit.tags }))
    console.log(name, hits.length)
  }
  writeFileSync(`${work}/candidatas.json`, JSON.stringify(found, null, 1))
  writeFileSync(`${work}/index.html`, `<meta charset="utf-8"><style>body{font:13px sans-serif;margin:6px}section{display:flex;gap:4px;align-items:center;margin-bottom:4px}b{width:120px}figure{margin:0;width:110px}img{width:110px;height:90px;object-fit:cover;display:block}</style>${Object.entries(found)
    .map(([name, hits]) => `<section id="${name}"><b>${name}</b>${hits.map((hit) => `<figure><img src="${hit.preview}">${hit.id}</figure>`).join('')}</section>`).join('')}`)
} else if (action === 'guardar') {
  const photos = readJson(list)
  mkdirSync(`${root}public/catalogo`, { recursive: true })
  for (const pick of args) {
    const [slug, id] = pick.split('=')
    const [hit] = await ask({ id })
    const response = await fetch(hit.webformatURL)
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`No se pudo bajar ${pick}`)
    const original = `${work}/${slug}.original`
    writeFileSync(original, Buffer.from(await response.arrayBuffer()))
    execFileSync('sips', ['-Z', '420', '-s', 'format', 'jpeg', '-s', 'formatOptions', '62', original, '--out', `${root}public/catalogo/${slug}.jpg`], { stdio: 'ignore' })
    rmSync(original)
    photos[slug] = hit.pageURL
    // Se guarda en cada vuelta: si se corta la red, se sigue desde ahí
    writeFileSync(list, `${JSON.stringify(Object.fromEntries(Object.entries(photos).sort()), null, 2)}\n`)
    console.log(slug)
  }
} else {
  console.error('Uso: node scripts/catalog-photos.mjs buscar|guardar …')
  process.exit(1)
}
