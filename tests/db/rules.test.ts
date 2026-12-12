import { beforeAll, describe, expect, test } from 'vitest'
import { anonymous, board, fails, join, money, newEvent, newItem, newUser, ok, type TestUser } from './helpers'

let admin: TestUser, ana: TestUser, beto: TestUser, outsider: TestUser, otherAdmin: TestUser
let event: Awaited<ReturnType<typeof newEvent>>, otherEvent: typeof event

beforeAll(async () => {
  ;[admin, ana, beto, outsider, otherAdmin] = await Promise.all(['Olga', 'Ana', 'Beto', 'Ajeno', 'Otra'].map(newUser))
  event = await newEvent(admin)
  otherEvent = await newEvent(otherAdmin)
  await ok(join(ana, event))
  await ok(join(beto, event))
})

const TABLES = ['events', 'event_secrets', 'event_members', 'items', 'contributions', 'pool_allocations', 'work_stages', 'work_updates']

describe('aislamiento entre eventos', () => {
  test.each(TABLES)('alguien ajeno no lee nada de %s', async (table) => {
    expect(await ok(outsider.db.from(table).select('*'))).toEqual([])
  })

  test.each([...TABLES, 'profiles'])('sin sesión no se puede leer %s', async (table) => {
    expect(await fails(anonymous().from(table).select('*'))).toMatch(/permission denied/)
  })

  test('sin sesión no se puede llamar a las funciones', async () => {
    expect(await fails(anonymous().rpc('join_event', { p_slug: event.slug, p_family_slug: event.familySlug, p_code: event.code }))).toMatch(/permission denied/)
  })

  test('el admin de otro evento no puede tocar este', async () => {
    const item = await newItem(admin, event.id)
    expect(await ok(otherAdmin.db.from('items').update({ name: 'hackeado' }).eq('id', item).select())).toEqual([])
    expect(await ok(otherAdmin.db.from('events').update({ payment_alias: 'alias.trucho' }).eq('id', event.id).select())).toEqual([])
    expect(await fails(otherAdmin.db.rpc('delete_item', { p_item_id: item }))).toBe('NOT_ALLOWED')
    expect(await fails(otherAdmin.db.rpc('rotate_invite', { p_event_id: event.id }))).toBe('NOT_ALLOWED')
    expect(await fails(otherAdmin.db.rpc('get_event_board', { p_event_id: event.id }))).toBe('NOT_ALLOWED')
    expect(await fails(otherAdmin.db.rpc('claim_gift', { p_item_id: item }))).toBe('ITEM_NOT_FOUND')
    expect(await fails(money(otherAdmin, otherEvent.id, item, 10))).toBe('ITEM_NOT_FOUND')
  })

  test('cada uno ve solo perfiles de su evento', async () => {
    const names = (await ok(ana.db.from('profiles').select('full_name'))).map((p) => p.full_name).sort()
    expect(names).toEqual(['Ana', 'Beto', 'Olga'])
  })
})

describe('invitación', () => {
  test('una clave incorrecta no deja entrar y no revela si el evento existe', async () => {
    expect(await fails(join(outsider, { ...event, code: 'incorrecta' }))).toBe('INVALID_INVITE')
    expect(await fails(join(outsider, { ...event, slug: 'no-existe' }))).toBe('INVALID_INVITE')
  })

  test('la clave solo la ve un admin', async () => {
    expect(await ok(ana.db.from('event_secrets').select('*'))).toEqual([])
    expect(event.code).toMatch(/^[a-z0-9]{10}$/)
  })

  test('al regenerarla, la anterior deja de servir y los miembros siguen entrando', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const code = await ok<string>(admin.db.rpc('rotate_invite', { p_event_id: e.id }))
    expect(await fails(join(outsider, e))).toBe('INVALID_INVITE')
    expect(await ok(join(ana, { ...e, code: '' }))).toBe(e.id)
    const late = await newUser('Tarde')
    expect(await ok(join(late, { ...e, code }))).toBe(e.id)
  })

  test('no se repite la combinación evento + familia, pero sí el nombre en otra familia', async () => {
    const again = (family: string) =>
      ana.db.rpc('create_event', { p_name: 'Casa', p_family_name: 'X', p_slug: event.slug, p_family_slug: family })
    expect(await fails(again('perez-gil'))).toBe('EVENT_LINK_TAKEN')
    expect(await ok(again('gomez-nunez'))).toBeTruthy()
  })

  test('las palabras reservadas no se pueden usar como evento', async () => {
    expect(await fails(ana.db.rpc('create_event', { p_name: 'Auth', p_family_name: 'X', p_slug: 'auth', p_family_slug: 'callback' }))).toMatch(/events_slug_reserved/)
  })
})

describe('roles', () => {
  test('nadie se hace admin por su cuenta', async () => {
    expect(await fails(ana.db.rpc('set_member_role', { p_event_id: event.id, p_user_id: ana.id, p_role: 'admin' }))).toBe('NOT_ALLOWED')
    expect(await fails(ana.db.from('event_members').update({ role: 'admin' }).eq('user_id', ana.id))).toMatch(/permission denied/)
    expect(await fails(outsider.db.from('event_members').insert({ event_id: event.id, user_id: outsider.id, role: 'admin' }))).toMatch(/permission denied/)
  })

  test('el último admin no se puede quitar el rol', async () => {
    expect(await fails(admin.db.rpc('set_member_role', { p_event_id: event.id, p_user_id: admin.id, p_role: 'member' }))).toBe('LAST_ADMIN')
  })

  test('sacar a alguien le corta el acceso y libera sus regalos', async () => {
    const e = await newEvent(admin)
    const guest = await newUser('Invitado')
    await ok(join(guest, e))
    const item = await newItem(admin, e.id)
    await ok(guest.db.rpc('claim_gift', { p_item_id: item }))
    await ok(admin.db.rpc('remove_member', { p_event_id: e.id, p_user_id: guest.id }))
    expect(await ok(guest.db.from('events').select('*'))).toEqual([])
    expect((await board(admin, e.id)).items[item].gift).toBeNull()
  })
})

describe('productos', () => {
  test('un miembro sugiere; no publica, edita ni se hace pasar por otro', async () => {
    const base = { event_id: event.id, name: 'Cortinas' }
    expect(await fails(ana.db.from('items').insert({ ...base, approval: 'published' }))).toMatch(/row-level security/)
    expect(await fails(ana.db.from('items').insert({ ...base, created_by: beto.id }))).toMatch(/permission denied/)
    const { id } = await ok(ana.db.from('items').insert(base).select('id').single())
    expect(await ok(ana.db.from('items').update({ approval: 'published' }).eq('id', id).select())).toEqual([])
    expect(await ok(beto.db.from('items').select('id').eq('id', id))).toEqual([])
    expect(await fails(beto.db.rpc('claim_gift', { p_item_id: id }))).toBe('ITEM_NOT_FOUND')
    await ok(admin.db.from('items').update({ approval: 'published' }).eq('id', id).select())
    expect(await ok(beto.db.from('items').select('id').eq('id', id))).toHaveLength(1)
  })

  test('no acepta links que no sean http(s)', async () => {
    expect(await fails(ana.db.from('items').insert({ event_id: event.id, name: 'X', link: 'javascript:alert(1)' }))).toMatch(/check constraint/)
  })

  test('borrar un producto manda la plata al pozo', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const item = await newItem(admin, e.id)
    const id = await ok<string>(money(ana, e.id, item, 400))
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    await ok(admin.db.rpc('delete_item', { p_item_id: item }))
    expect((await board(ana, e.id)).pool.balance).toBe(400)
  })
})

describe('aportes', () => {
  test('el resto ve quién colaboró y el total, pero nunca el monto de cada uno', async () => {
    const item = await newItem(admin, event.id)
    await ok(money(ana, event.id, item, 300))
    await ok(money(beto, event.id, item, 200))

    expect((await ok(beto.db.from('contributions').select('user_id'))).every((c) => c.user_id === beto.id)).toBe(true)
    expect(await ok(admin.db.from('contributions').select('amount').eq('item_id', item))).toHaveLength(2)

    const row = (await board(beto, event.id)).items[item]
    expect(row).toMatchObject({ declared: 500, confirmed: 0, gift: null })
    expect(row.contributors).toEqual([
      { name: 'Ana', avatar: null, mine: false },
      { name: 'Beto', avatar: null, mine: true },
    ])
  })

  test('no se escribe directo en la tabla de aportes', async () => {
    expect(await fails(ana.db.from('contributions').insert({ event_id: event.id, user_id: ana.id, kind: 'money', amount: 1, status: 'confirmed' }))).toMatch(/permission denied/)
    expect(await fails(ana.db.from('contributions').update({ status: 'confirmed' }).eq('user_id', ana.id))).toMatch(/permission denied/)
  })

  test('no se puede aportar de más ni con montos inválidos', async () => {
    const item = await newItem(admin, event.id)
    await ok(money(ana, event.id, item, 700))
    expect(await fails(money(beto, event.id, item, 301))).toBe('AMOUNT_EXCEEDS_REMAINING')
    expect(await fails(money(beto, event.id, item, 0))).toBe('INVALID_AMOUNT')
    expect(await fails(money(beto, event.id, null, -5))).toBe('INVALID_AMOUNT')
    await ok(money(beto, event.id, item, 300))
  })

  test('regalar entero y poner una parte se excluyen', async () => {
    const shared = await newItem(admin, event.id)
    await ok(money(ana, event.id, shared, 100))
    expect(await fails(beto.db.rpc('claim_gift', { p_item_id: shared }))).toBe('ITEM_HAS_MONEY')
    const gifted = await newItem(admin, event.id)
    await ok(ana.db.rpc('claim_gift', { p_item_id: gifted }))
    expect(await fails(money(beto, event.id, gifted, 100))).toBe('ITEM_ALREADY_CLAIMED')
  })

  test('cada uno cancela lo suyo hasta que se confirma; confirmar es de admins', async () => {
    const item = await newItem(admin, event.id)
    const id = await ok<string>(money(ana, event.id, item, 100))
    expect(await fails(beto.db.rpc('cancel_contribution', { p_id: id }))).toBe('NOT_ALLOWED')
    expect(await fails(ana.db.rpc('confirm_contribution', { p_id: id }))).toBe('NOT_ALLOWED')
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    expect(await fails(ana.db.rpc('cancel_contribution', { p_id: id }))).toBe('ALREADY_CONFIRMED')
    const second = await ok<string>(money(ana, event.id, item, 50))
    await ok(ana.db.rpc('cancel_contribution', { p_id: second }))
    expect((await board(ana, event.id)).items[item]).toMatchObject({ confirmed: 100, declared: 0 })
  })

  test('al marcarlo comprado, el regalo queda confirmado y no admite más aportes', async () => {
    const item = await newItem(admin, event.id)
    await ok(ana.db.rpc('claim_gift', { p_item_id: item }))
    await ok(admin.db.from('items').update({ purchase: 'bought' }).eq('id', item).select())
    expect((await board(beto, event.id)).items[item].gift).toMatchObject({ name: 'Ana', status: 'confirmed' })
    expect(await fails(money(beto, event.id, item, 10))).toBe('ITEM_ALREADY_SOLVED')
  })
})

describe('pozo', () => {
  test('solo se usa plata confirmada, por un admin y sin pasarse', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const item = await newItem(admin, e.id, { price_estimate: 500 })
    const use = (user: TestUser, amount: number) => user.db.rpc('allocate_pool', { p_item_id: item, p_amount: amount })
    const id = await ok<string>(money(ana, e.id, null, 800))

    expect(await fails(use(admin, 100))).toBe('POOL_NOT_ENOUGH')
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    expect(await fails(use(ana, 100))).toBe('NOT_ALLOWED')
    expect(await fails(use(admin, 501))).toBe('AMOUNT_EXCEEDS_REMAINING')
    const allocation = await ok<string>(use(admin, 500))
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 300, used: 500 })
    expect(await fails(admin.db.rpc('cancel_contribution', { p_id: id }))).toBe('POOL_ALREADY_USED')
    await ok(admin.db.rpc('remove_allocation', { p_id: allocation }))
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 800, used: 0 })
  })
})

describe('dos personas al mismo tiempo', () => {
  test('un solo "lo regalo yo" gana', async () => {
    for (let round = 0; round < 10; round++) {
      const item = await newItem(admin, event.id)
      const results = await Promise.all([admin, ana, beto].map((u) => u.db.rpc('claim_gift', { p_item_id: item })))
      expect(results.filter((r) => !r.error)).toHaveLength(1)
      expect(results.filter((r) => r.error).map((r) => r.error!.message)).toEqual(['ITEM_ALREADY_CLAIMED', 'ITEM_ALREADY_CLAIMED'])
    }
  })

  test('los aportes simultáneos no superan el precio', async () => {
    for (let round = 0; round < 10; round++) {
      const item = await newItem(admin, event.id)
      await Promise.all([admin, ana, beto].map((u) => money(u, event.id, item, 600)))
      expect((await board(ana, event.id)).items[item].declared).toBe(600)
    }
  })

  test('el pozo no se gasta dos veces ni se traban las acciones cruzadas', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const id = await ok<string>(money(ana, e.id, null, 1000))
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    const items = await Promise.all([1, 2, 3, 4].map(() => newItem(admin, e.id)))
    const results = await Promise.all(
      items.flatMap((i) => [admin.db.rpc('allocate_pool', { p_item_id: i, p_amount: 400 }), money(ana, e.id, i, 100)]),
    )
    expect(results.filter((r) => r.error && r.error.message !== 'POOL_NOT_ENOUGH')).toEqual([])
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 200, used: 800 })
  })
})

describe('fotos', () => {
  const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' })

  test('solo los miembros suben y ven las fotos del evento', async () => {
    const path = `${event.id}/${crypto.randomUUID()}.jpg`
    expect((await ana.db.storage.from('event-media').upload(path, photo)).error).toBeNull()
    expect((await beto.db.storage.from('event-media').createSignedUrl(path, 60)).error).toBeNull()
    expect((await outsider.db.storage.from('event-media').createSignedUrl(path, 60)).error).not.toBeNull()
    expect((await outsider.db.storage.from('event-media').upload(`${event.id}/x.jpg`, photo)).error).not.toBeNull()
    expect((await ana.db.storage.from('event-media').upload('suelta.jpg', photo)).error).not.toBeNull()
  })
})
