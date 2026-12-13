const MAX_BYTES = 20 * 1024 * 1024

/** Dirección de imagen que hay detrás de lo que alguien pegó, o null si no puede ser una. */
export function imageAddress(text: string): string | null {
  const value = text.trim()
  // Las miniaturas de Google se copian así, con la imagen entera adentro del texto
  if (/^data:image\/(png|jpeg|webp|gif|avif);base64,/i.test(value)) return value
  let url: URL
  try { url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`) } catch { return null }
  // En los resultados de Google y de Bing la imagen de verdad viene como parámetro
  const inner = /(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname === '/imgres' ? url.searchParams.get('imgurl')
    : /(^|\.)bing\.com$/.test(url.hostname) ? url.searchParams.get('mediaurl') : null
  if (inner) return imageAddress(inner)
  // La app va por https y el navegador no muestra imágenes sin él
  if (url.protocol === 'http:') url.protocol = 'https:'
  const valid = url.protocol === 'https:' && !url.username && /\.[a-z]{2,}$/i.test(url.hostname) && url.href.length <= 2000
  return valid ? url.href : null
}

/** Baja la imagen para guardar una copia. Muchas tiendas no lo permiten: en ese caso devuelve null. */
async function download(address: string): Promise<Blob | null> {
  try {
    const response = await fetch(address, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
    const blob = await response.blob()
    if (!response.ok || !blob.type.startsWith('image/') || blob.size > MAX_BYTES) return null
    ;(await createImageBitmap(blob)).close()
    return blob
  } catch {
    return null
  }
}

function opensAsImage(address: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image()
    const finish = (ok: boolean) => { clearTimeout(timer); resolve(ok) }
    const timer = setTimeout(() => { image.src = ''; resolve(false) }, 10_000)
    image.referrerPolicy = 'no-referrer'
    image.onload = () => finish(image.naturalWidth > 1) // 1×1 es lo que devuelven algunos sitios cuando bloquean
    image.onerror = () => finish(false)
    image.src = address
  })
}

/** La copia de la imagen si se pudo bajar; si no, su dirección. Falla con IMAGE_LINK_INVALID si el link no abre una imagen. */
export async function readImageLink(text: string): Promise<Blob | string> {
  const address = imageAddress(text)
  if (!address) throw new Error('IMAGE_LINK_INVALID')
  const copy = await download(address)
  if (copy) return copy
  if (address.startsWith('https:') && (await opensAsImage(address))) return address
  throw new Error('IMAGE_LINK_INVALID')
}
