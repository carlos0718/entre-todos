import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { anonymous, board, fails, filesServer, join, money, newEvent, newItem, newUser, ok, poolMoney, type TestUser } from './helpers'

let admin: TestUser, ana: TestUser, beto: TestUser, outsider: TestUser, otherAdmin: TestUser
let event: Awaited<ReturnType<typeof newEvent>>, otherEvent: typeof event

beforeAll(async () => {
  ;[admin, ana, beto, outsider, otherAdmin] = await Promise.all(['Olga', 'Ana', 'Beto', 'Ajeno', 'Otra'].map(newUser))
  event = await newEvent(admin)
  otherEvent = await newEvent(otherAdmin)
  await ok(join(ana, event))
  await ok(join(beto, event))
})

const TABLES = ['events', 'event_secrets', 'event_members', 'items', 'contributions', 'pool_allocations', 'work_stages', 'work_updates', 'files']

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
    expect(await fails(money(otherAdmin, event.id, 10))).toBe('NOT_ALLOWED')
  })

  test('cada uno ve solo perfiles de su evento', async () => {
    const names = (await ok(ana.db.from('profiles').select('full_name'))).map((p) => p.full_name).sort()
    expect(names).toEqual(['Ana', 'Beto', 'Olga'])
  })
})

describe('link del evento', () => {
  test('no se puede repetir, y al editarlo llega el código que espera la app', async () => {
    const e = await newEvent(otherAdmin)
    const { error } = await otherAdmin.db.from('events').update({ slug: event.slug }).eq('id', e.id)
    expect(error?.code).toBe('WRITE_CONFLICT')
    expect(await fails(otherAdmin.db.rpc('create_event', { p_name: 'X', p_family_name: 'Y', p_slug: event.slug, p_family_slug: event.familySlug }))).toBe('EVENT_LINK_TAKEN')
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

  test('los contactos los elige un admin entre quienes entraron, y los ven solo los miembros', async () => {
    const [owner, guest] = await Promise.all(['Olga', 'Invitado'].map(newUser))
    const e = await newEvent(owner)
    const other = await newEvent(owner)
    await ok(join(guest, e))
    const set = (user: TestUser, person: TestUser, p_phone?: string, p_event_id = e.id) => user.db.rpc('set_contact', { p_event_id, p_user_id: person.id, p_phone })
    const remove = (user: TestUser, person: TestUser) => user.db.rpc('remove_contact', { p_event_id: e.id, p_user_id: person.id })
    const seen = async (user: TestUser) =>
      (await ok<{ user_id: string; contact_phone: string | null }[]>(user.db.from('event_members').select('user_id, contact_phone').eq('is_contact', true))).map((m) => [m.user_id, m.contact_phone])

    for (const user of [guest, outsider]) {
      expect(await fails(set(user, guest, '51987654321'))).toBe('NOT_ALLOWED')
      expect(await fails(remove(user, guest))).toBe('NOT_ALLOWED')
    }
    expect(await fails(guest.db.from('event_members').update({ is_contact: true }).eq('user_id', guest.id))).toMatch(/permission denied/)
    expect(await fails(set(owner, outsider))).toBe('MEMBER_NOT_FOUND')
    for (const wrong of ['+51987654321', '987', 'hola']) expect(await fails(set(owner, guest, wrong))).toMatch(/event_members_phone_format/)
    expect(await seen(guest)).toEqual([])

    expect((await set(owner, guest)).error).toBeNull()
    expect(await seen(guest)).toEqual([[guest.id, null]])
    expect((await set(owner, guest, '51987654321')).error).toBeNull()
    expect((await set(owner, owner, '51911111111', other.id)).error).toBeNull()
    expect(await seen(guest)).toEqual([[guest.id, '51987654321']])
    expect(await seen(outsider)).toEqual([])
    expect((await anonymous().from('event_members').select('contact_phone')).error).not.toBeNull()

    for (const p_role of ['admin', 'member']) expect((await owner.db.rpc('set_member_role', { p_event_id: e.id, p_user_id: guest.id, p_role })).error).toBeNull()
    expect(await seen(guest)).toEqual([[guest.id, '51987654321']])
    expect((await remove(owner, guest)).error).toBeNull()
    expect(await seen(guest)).toEqual([])
    expect(await ok(guest.db.from('event_members').select('contact_phone').eq('user_id', guest.id))).toEqual([{ contact_phone: null }])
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

  test('solo quien organiza marca un producto como importante', async () => {
    const id = await newItem(admin, event.id, { name: 'Ventilador' })
    expect(await fails(ana.db.from('items').insert({ event_id: event.id, name: 'X', important: true }))).toMatch(/permission denied/)
    expect(await ok(ana.db.from('items').update({ important: true }).eq('id', id).select())).toEqual([])
    await ok(admin.db.from('items').update({ important: true }).eq('id', id).select())
    expect(await ok(beto.db.from('items').select('important').eq('id', id).single())).toEqual({ important: true })
  })

  test('no acepta links que no sean http(s)', async () => {
    expect(await fails(ana.db.from('items').insert({ event_id: event.id, name: 'X', link: 'javascript:alert(1)' }))).toMatch(/check constraint/)
  })

  test('al borrar un producto, lo que había puesto el pozo vuelve', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const item = await newItem(admin, e.id)
    await poolMoney(admin, ana, e.id, 400)
    await ok(admin.db.rpc('allocate_pool', { p_item_id: item, p_amount: 300 }))
    await ok(admin.db.rpc('delete_item', { p_item_id: item }))
    expect((await board(ana, e.id)).pool.balance).toBe(400)
  })
})

describe('aportes', () => {
  test('el resto ve quién aportó y el total, pero nunca el monto de cada uno ni su sugerencia', async () => {
    const admin = await newUser('Olga')
    const e = await newEvent(admin)
    await ok(join(ana, e))
    await ok(join(beto, e))
    await ok(money(ana, e.id, 300, ' La cocina '))
    await ok(money(beto, e.id, 200))

    expect(await ok(beto.db.from('contributions').select('user_id, wish').eq('event_id', e.id))).toEqual([{ user_id: beto.id, wish: null }])
    expect(await ok(admin.db.from('contributions').select('amount, wish').eq('event_id', e.id).order('amount'))).toEqual([{ amount: 200, wish: null }, { amount: 300, wish: 'La cocina' }])

    const { pool } = await board(beto, e.id)
    expect(pool).toMatchObject({ declared: 500, balance: 0 })
    expect(pool.contributors).toEqual([
      { name: 'Ana', avatar: null, mine: false },
      { name: 'Beto', avatar: null, mine: true },
    ])
  })

  test('no se escribe directo en la tabla de aportes', async () => {
    expect(await fails(ana.db.from('contributions').insert({ event_id: event.id, user_id: ana.id, kind: 'money', amount: 1, status: 'confirmed' }))).toMatch(/permission denied/)
    expect(await fails(ana.db.from('contributions').update({ status: 'confirmed' }).eq('user_id', ana.id))).toMatch(/permission denied/)
  })

  test('la plata va siempre al pozo, con montos válidos', async () => {
    const item = await newItem(admin, event.id)
    expect(await fails(money(beto, event.id, 0))).toBe('INVALID_AMOUNT')
    expect(await fails(money(beto, event.id, -5))).toBe('INVALID_AMOUNT')
    expect(await fails(money(beto, event.id, 5, 'x'.repeat(81)))).toMatch(/check constraint/)
    // Una pestaña vieja de la app todavía podría mandar el producto
    expect(await fails(beto.db.rpc('declare_money', { p_event_id: event.id, p_item_id: item, p_amount: 10 }))).toMatch(/declare_money/)
  })

  test('lo que se compra con el pozo no se puede regalar, ni al revés', async () => {
    const admin = await newUser('Olga')
    const e = await newEvent(admin)
    await ok(join(ana, e))
    await poolMoney(admin, ana, e.id, 1000)
    const bought = await newItem(admin, e.id)
    await ok(admin.db.rpc('allocate_pool', { p_item_id: bought, p_amount: 100 }))
    expect(await fails(ana.db.rpc('claim_gift', { p_item_id: bought }))).toBe('ITEM_HAS_MONEY')
    const gifted = await newItem(admin, e.id)
    await ok(ana.db.rpc('claim_gift', { p_item_id: gifted }))
    expect(await fails(admin.db.rpc('allocate_pool', { p_item_id: gifted, p_amount: 100 }))).toBe('ITEM_ALREADY_CLAIMED')
  })

  test('cada uno cancela lo suyo hasta que se confirma; confirmar es de admins', async () => {
    const admin = await newUser('Olga')
    const e = await newEvent(admin)
    await ok(join(ana, e))
    await ok(join(beto, e))
    const id = await ok<string>(money(ana, e.id, 100))
    expect(await fails(beto.db.rpc('cancel_contribution', { p_id: id }))).toBe('NOT_ALLOWED')
    expect(await fails(ana.db.rpc('confirm_contribution', { p_id: id }))).toBe('NOT_ALLOWED')
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    expect(await fails(ana.db.rpc('cancel_contribution', { p_id: id }))).toBe('ALREADY_CONFIRMED')
    const second = await ok<string>(money(ana, e.id, 50))
    await ok(ana.db.rpc('cancel_contribution', { p_id: second }))
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 100, declared: 0 })
  })

  test('al marcarlo comprado, el regalo queda confirmado y nadie más lo puede tomar', async () => {
    const item = await newItem(admin, event.id)
    await ok(ana.db.rpc('claim_gift', { p_item_id: item }))
    await ok(admin.db.from('items').update({ purchase: 'bought' }).eq('id', item).select())
    expect((await board(beto, event.id)).items[item].gift).toMatchObject({ name: 'Ana', status: 'confirmed' })
    expect(await fails(beto.db.rpc('claim_gift', { p_item_id: item }))).toBe('ITEM_ALREADY_SOLVED')
  })
})

describe('mensaje de WhatsApp', () => {
  test('solo lo cambia quien organiza, con un largo razonable', async () => {
    const owner = await newUser('Olga')
    const guest = await newUser('Ana')
    const e = await newEvent(owner)
    await ok(join(guest, e))
    const write = (user: TestUser, contact_message: string | null) => user.db.from('events').update({ contact_message }).eq('id', e.id).select('contact_message')

    expect(await ok(write(guest, 'Hola'))).toEqual([])
    expect(await ok(write(owner, 'Hola, Olga.'))).toEqual([{ contact_message: 'Hola, Olga.' }])
    expect(await ok(guest.db.from('events').select('contact_message').eq('id', e.id).single())).toEqual({ contact_message: 'Hola, Olga.' })
    for (const invalid of ['   ', 'a'.repeat(201)]) expect(await fails(write(owner, invalid))).toContain('events_contact_message_length')
    expect(await ok(write(owner, null))).toEqual([{ contact_message: null }])
  })
})

describe('pozo', () => {
  test('solo se usa plata confirmada, por un admin, una vez por producto y sin pasarse', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    const item = await newItem(admin, e.id, { price_estimate: null })
    const use = (user: TestUser, amount: number) => user.db.rpc('allocate_pool', { p_item_id: item, p_amount: amount })
    const id = await ok<string>(money(ana, e.id, 800))

    expect(await fails(use(admin, 100))).toBe('POOL_NOT_ENOUGH')
    await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
    expect(await fails(use(ana, 100))).toBe('NOT_ALLOWED')
    expect(await fails(use(admin, 801))).toBe('POOL_NOT_ENOUGH')
    const allocation = await ok<string>(use(admin, 500))
    expect(await fails(use(admin, 100))).toBe('ITEM_HAS_MONEY')
    const after = await board(ana, e.id)
    expect(after.pool).toMatchObject({ balance: 300, used: 500 })
    expect(after.items[item].fromPool).toBe(500)
    expect(await fails(admin.db.rpc('cancel_contribution', { p_id: id }))).toBe('POOL_ALREADY_USED')
    await ok(admin.db.rpc('remove_allocation', { p_id: allocation }))
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 800, used: 0 })
  })

  test('al quitarlo no entran aportes nuevos, pero lo juntado se sigue viendo y usando', async () => {
    const owner = await newUser('Olga')
    const e = await newEvent(owner)
    await ok(join(ana, e))
    const setPool = (user: TestUser, has_pool: boolean) => ok(user.db.from('events').update({ has_pool }).eq('id', e.id).select('id'))
    await poolMoney(owner, ana, e.id, 500)
    const waiting = await ok<string>(money(ana, e.id, 100))

    expect(await setPool(ana, false)).toEqual([])
    expect(await setPool(owner, false)).toHaveLength(1)
    for (const user of [ana, owner]) expect(await fails(money(user, e.id, 50))).toBe('POOL_CLOSED')
    expect(await fails(money(outsider, e.id, 50))).toBe('NOT_ALLOWED')
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 500, declared: 100 })
    await ok(owner.db.rpc('confirm_contribution', { p_id: waiting }))
    await ok(owner.db.rpc('allocate_pool', { p_item_id: await newItem(owner, e.id), p_amount: 600 }))
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 0, used: 600 })
    await ok(ana.db.rpc('claim_gift', { p_item_id: await newItem(owner, e.id) }))

    await setPool(owner, true)
    await ok(money(ana, e.id, 50))
  })

  test('un evento se puede crear sin pozo, y si no se dice nada lo tiene', async () => {
    const owner = await newUser('Olga')
    const hasPool = async (overrides?: object) => (await ok<{ has_pool: boolean }>(owner.db.from('events').select('has_pool').eq('id', (await newEvent(owner, { ...overrides })).id).single())).has_pool
    expect(await hasPool()).toBe(true)
    expect(await hasPool({ p_has_pool: false })).toBe(false)
  })
})

describe('moneda', () => {
  test('cada evento tiene la suya, la cambia solo un admin y no acepta cualquiera', async () => {
    const e = await newEvent(admin, { p_currency: 'PEN' })
    await ok(join(ana, e))
    const read = async () => (await ok<{ currency: string }>(ana.db.from('events').select('currency').eq('id', e.id).single())).currency
    expect(await read()).toBe('PEN')
    const change = (user: TestUser, p_to: string) => user.db.rpc('change_currency', { p_event_id: e.id, p_from: 'PEN', p_to })
    expect(await fails(change(ana, 'USD'))).toBe('NOT_ALLOWED')
    expect(await fails(change(otherAdmin, 'USD'))).toBe('NOT_ALLOWED')
    expect(await fails(change(admin, 'XXX'))).toMatch(/events_currency_supported/)
    // Solo por la función: escribir la columna directo no está permitido
    expect(await fails(admin.db.from('events').update({ currency: 'USD' }).eq('id', e.id))).toMatch(/permission denied/)
    await ok(change(admin, 'USD'))
    expect(await read()).toBe('USD')
  })

  describe('al cambiarla', () => {
    async function setup(currency: string, prices: (number | null)[]) {
      // Cada persona puede crear hasta 10 eventos: uno nuevo por prueba
      const owner = await newUser('Dueña')
      const e = await newEvent(owner, { p_currency: currency })
      await ok(join(ana, e))
      const items: string[] = []
      for (const price_estimate of prices) items.push(await newItem(owner, e.id, { price_estimate }))
      const read = async () => {
        const rows = await ok<{ id: string; price_estimate: number | null }[]>(owner.db.from('items').select('id, price_estimate').eq('event_id', e.id))
        return items.map((id) => rows.find((row) => row.id === id)!.price_estimate)
      }
      const change = (values: Record<string, unknown>) => owner.db.rpc('change_currency', { p_event_id: e.id, p_from: currency, ...values })
      return { owner, e, items, read, change }
    }

    test('convierte los precios y deja los aportes como estaban', async () => {
      const { e, read, change } = await setup('ARS', [600000, 100000, 1, null])
      await ok(money(ana, e.id, 5000))
      const other = await newItem(otherAdmin, otherEvent.id, { price_estimate: 777 })
      await ok(change({ p_to: 'PEN', p_rate: 412.5, p_divide: true }))
      expect(await read()).toEqual([1454.55, 242.42, 0.01, null])
      expect((await board(ana, e.id)).pool.declared).toBe(5000)
      expect(await ok(otherAdmin.db.from('items').select('price_estimate').eq('id', other).single())).toEqual({ price_estimate: 777 })
    })

    test('en monedas sin centavos redondea al entero', async () => {
      const { read, change } = await setup('PEN', [25.5, 1.5, 0.01])
      await ok(change({ p_to: 'ARS', p_rate: 1 }))
      expect(await read()).toEqual([26, 2, 1])
    })

    test('sin tipo de cambio los precios conservan el número', async () => {
      const { read, change } = await setup('ARS', [1500])
      await ok(change({ p_to: 'PEN' }))
      expect(await read()).toEqual([1500])
    })

    test('repetir el cambio no convierte dos veces', async () => {
      const { read, change } = await setup('ARS', [600000])
      const twice = await Promise.all([1, 2].map(() => change({ p_to: 'PEN', p_rate: 400, p_divide: true })))
      expect(twice.map((r) => r.error?.message ?? 'ok').sort()).toEqual(['CURRENCY_ALREADY_CHANGED', 'ok'])
      expect(await read()).toEqual([1500])
    })

    test('con un tipo de cambio imposible no cambia nada', async () => {
      const { owner, e, read, change } = await setup('PEN', [400, 900000000])
      expect(await fails(change({ p_to: 'ARS', p_rate: 0 }))).toBe('INVALID_RATE')
      expect(await fails(change({ p_to: 'ARS', p_rate: -5 }))).toBe('INVALID_RATE')
      expect(await fails(change({ p_to: 'ARS', p_rate: 'NaN' }))).toBe('INVALID_RATE')
      expect(await fails(change({ p_to: 'ARS', p_rate: 2 }))).toBe('RATE_TOO_HIGH')
      expect(await fails(change({ p_to: 'ARS', p_rate: 400 }))).toBe('RATE_TOO_HIGH')
      expect(await read()).toEqual([400, 900000000])
      expect(await ok(owner.db.from('events').select('currency').eq('id', e.id).single())).toEqual({ currency: 'PEN' })
    })
  })

  test('los centavos se guardan y se suman exactos', async () => {
    const e = await newEvent(admin, { p_currency: 'PEN' })
    await ok(join(ana, e))
    await ok(money(ana, e.id, 0.1))
    await ok(money(ana, e.id, 0.2))
    expect((await board(ana, e.id)).pool.declared).toBe(0.3)
    expect(await fails(money(ana, e.id, 0.004))).toBe('INVALID_AMOUNT')
  })
})

describe('dibujo de un producto', () => {
  test('lo elige solo un admin y con una clave válida', async () => {
    const item = await newItem(admin, event.id)
    expect(await ok(ana.db.from('items').update({ icon: 'regalo' }).eq('id', item).select())).toEqual([])
    expect(await fails(admin.db.from('items').update({ icon: '<svg>' }).eq('id', item))).toMatch(/items_icon_format/)
    await ok(admin.db.from('items').update({ icon: 'cama-chica' }).eq('id', item).select())
    expect(await ok(ana.db.from('items').select('icon').eq('id', item).single())).toEqual({ icon: 'cama-chica' })
  })
})

test('la imagen por link tiene que ser https y no se junta con una foto subida', async () => {
  const item = await newItem(admin, event.id, { photo_url: 'https://tienda.example/heladera.jpg' })
  expect(await ok(ana.db.from('items').select('photo_url').eq('id', item).single())).toEqual({ photo_url: 'https://tienda.example/heladera.jpg' })
  const set = (values: Record<string, unknown>) => admin.db.from('items').update(values).eq('id', item)
  expect(await fails(set({ photo_url: 'http://tienda.example/a.jpg' }))).toMatch(/items_photo_url_https/)
  expect(await fails(set({ photo_url: 'javascript:alert(1)' }))).toMatch(/items_photo_url_https/)
  expect(await fails(set({ photo_path: `${event.id}/x.jpg` }))).toMatch(/items_one_photo/)
  await ok(set({ photo_path: `${event.id}/x.jpg`, photo_url: null }).select())
})

describe('página', () => {
  test('la plantilla y las secciones las cambia solo un admin, y con valores conocidos', async () => {
    const e = await newEvent(admin, { p_theme: 'cumple' })
    await ok(join(ana, e))
    const stages = await ok<{ name: string }[]>(ana.db.from('work_stages').select('name').eq('event_id', e.id).order('position'))
    expect(stages.map((s) => s.name)).toContain('Encargar la torta')
    expect(await ok(ana.db.from('events').update({ theme: 'casa' }).eq('id', e.id).select())).toEqual([])
    expect(await fails(admin.db.from('events').update({ theme: 'otra' }).eq('id', e.id))).toMatch(/events_theme_supported/)
    expect(await fails(admin.db.from('events').update({ sections: ['items', 'otra'] }).eq('id', e.id))).toMatch(/events_sections_supported/)
    expect(await ok(ana.db.from('events').update({ show_cover: false }).eq('id', e.id).select())).toEqual([])
    await ok(admin.db.from('events').update({ theme: 'navidad', sections: ['works', 'done', 'items'], show_cover: false, show_decor: false }).eq('id', e.id).select())
  })

  test('la galería la ven los miembros y la arman los admins', async () => {
    const row = { event_id: event.id, youtube_id: 'dQw4w9WgXcQ' }
    expect(await fails(ana.db.from('event_media').insert(row))).toMatch(/row-level security/)
    const { id } = await ok<{ id: string }>(admin.db.from('event_media').insert(row).select('id').single())
    expect(await ok(ana.db.from('event_media').select('id').eq('id', id))).toHaveLength(1)
    expect(await ok(outsider.db.from('event_media').select('id').eq('id', id))).toHaveLength(0)
    expect(await ok(ana.db.from('event_media').delete().eq('id', id).select())).toEqual([])
    expect(await fails(admin.db.from('event_media').insert({ event_id: event.id }))).toMatch(/event_media_not_empty/)
    expect(await fails(admin.db.from('event_media').insert({ event_id: event.id, photo_path: `${crypto.randomUUID()}/x.jpg` }))).toMatch(/event_media_in_event/)
  })

  test('la portada es de la galería del mismo evento, y al borrarla el evento queda sin portada', async () => {
    const other = await newEvent(admin)
    const { id } = await ok<{ id: string }>(admin.db.from('event_media').insert({ event_id: other.id, youtube_id: 'dQw4w9WgXcQ' }).select('id').single())
    expect(await fails(admin.db.from('events').update({ cover_id: id }).eq('id', event.id))).toMatch(/write was refused/)
    await ok(admin.db.from('events').update({ cover_id: id }).eq('id', other.id).select())
    await ok(admin.db.from('event_media').delete().eq('id', id).select())
    expect((await ok<{ cover_id: string | null }>(admin.db.from('events').select('cover_id').eq('id', other.id).single())).cover_id).toBeNull()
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

  test('regalarlo y comprarlo con el pozo a la vez: gana uno solo', async () => {
    const admin = await newUser('Olga')
    const e = await newEvent(admin)
    await ok(join(ana, e))
    await poolMoney(admin, ana, e.id, 10000)
    for (let round = 0; round < 10; round++) {
      const item = await newItem(admin, e.id)
      const results = await Promise.all([
        ana.db.rpc('claim_gift', { p_item_id: item }),
        ...[1, 2].map(() => admin.db.rpc('allocate_pool', { p_item_id: item, p_amount: 100 })),
      ])
      expect(results.filter((r) => !r.error)).toHaveLength(1)
    }
  })

  test('el pozo no se gasta dos veces ni se traban las acciones cruzadas', async () => {
    const e = await newEvent(admin)
    await ok(join(ana, e))
    await poolMoney(admin, ana, e.id, 1000)
    const items = await Promise.all([1, 2, 3, 4].map(() => newItem(admin, e.id)))
    const results = await Promise.all(
      items.flatMap((i) => [admin.db.rpc('allocate_pool', { p_item_id: i, p_amount: 400 }), money(ana, e.id, 100)]),
    )
    expect(results.filter((r) => r.error && r.error.message !== 'POOL_NOT_ENOUGH')).toEqual([])
    expect((await board(ana, e.id)).pool).toMatchObject({ balance: 200, used: 800 })
  })
})

describe('perfil', () => {
  test('toma el nombre de la sesión y solo acepta fotos de Google', async () => {
    const photo = 'https://lh3.googleusercontent.com/a/foto=s96-c'
    expect(await fails(ana.db.rpc('save_avatar', { p_url: 'https://espia.example/foto.png' }))).toBe('INVALID_AVATAR')
    expect(await fails(ana.db.rpc('save_avatar', { p_url: 'https://lh3.googleusercontent.com.espia.example/a' }))).toBe('INVALID_AVATAR')
    expect((await ana.db.rpc('save_avatar', { p_url: photo })).error).toBeNull()
    expect(await ok(beto.db.from('profiles').select('full_name, avatar_url').eq('id', ana.id).single())).toEqual({ full_name: 'Ana', avatar_url: photo })
    expect(await fails(ana.db.from('profiles').update({ full_name: 'Otra' }).eq('id', ana.id))).toMatch(/permission denied/)
  })
})

describe('fotos y videos', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'entre-todos-'))
  let files: Awaited<ReturnType<typeof filesServer>>
  const at = (extension: string, id = event.id) => `${id}/${crypto.randomUUID()}.${extension}`
  beforeAll(async () => { files = await filesServer(root) })
  afterAll(() => { files.close(); rmSync(root, { recursive: true }) })

  test('solo los miembros suben y ven las fotos del evento', async () => {
    const photo = at('jpg')
    expect(await files.upload(ana, photo, 10)).toBe(204)
    const seen = await files.call(beto, { action: 'view', paths: [photo] })
    expect((await (await fetch(seen.body.urls[photo])).arrayBuffer()).byteLength).toBe(10)
    expect((await files.call(outsider, { action: 'view', paths: [photo] })).body.urls).toEqual({})
    expect((await files.call(null, { action: 'view', paths: [photo] })).status).toBe(401)
    expect(await files.upload(outsider, at('jpg'), 10)).toBe(403)
    expect(await files.upload(null, at('jpg'), 10)).toBe(401)
  })

  test('los videos los suben solo los admins', async () => {
    const video = at('mp4')
    expect(await files.upload(ana, video, 10)).toBe(403)
    expect(await files.upload(admin, video, 10)).toBe(204)
    expect((await files.call(ana, { action: 'view', paths: [video] })).body.urls[video]).toMatch(/^http/)
  })

  test('no se puede pisar un archivo, pasarse de tamaño ni inventar rutas', async () => {
    const photo = at('jpg')
    expect(await files.upload(ana, photo, 10)).toBe(204)
    expect(await files.upload(beto, photo, 20)).toBe(403)
    expect(await files.upload(ana, at('jpg'), 5 * 1024 * 1024 + 1)).toBe(400)
    for (const bad of ['suelta.jpg', at('html'), `${event.id}/../${otherEvent.id}/x.jpg`, `${at('jpg')},${photo}`, null]) {
      expect((await files.call(ana, { action: 'upload', path: bad })).status).toBe(400)
      expect((await files.call(ana, { action: 'view', paths: [bad] })).status).toBe(400)
    }
    expect((await files.call(ana, { action: 'constructor', path: photo })).status).toBe(400)
  })

  test('borran su autor o un admin, y el archivo desaparece', async () => {
    const [own, other] = [at('jpg'), at('jpg')]
    await files.upload(ana, own, 10)
    await files.upload(ana, other, 10)
    const { url } = { url: (await files.call(ana, { action: 'view', paths: [own] })).body.urls[own] }
    expect((await files.call(beto, { action: 'delete', path: own })).status).toBe(403)
    expect((await files.call(outsider, { action: 'delete', path: own })).status).toBe(403)
    expect((await fetch(url)).status).toBe(200)
    expect((await files.call(ana, { action: 'delete', path: own })).status).toBe(200)
    expect((await fetch(url)).status).toBe(404)
    expect((await files.call(admin, { action: 'delete', path: other })).status).toBe(200)
  })
})

describe('regalo entre varios', () => {
  let owner: TestUser, e: Awaited<ReturnType<typeof newEvent>>
  const item = () => newItem(owner, e.id)
  const start = (user: TestUser, p_item_id: string) => user.db.rpc('start_shared_gift', { p_item_id })
  const joinGift = (user: TestUser, p_item_id: string) => user.db.rpc('join_gift', { p_item_id })
  const open = (user: TestUser, p_item_id: string) => user.db.rpc('open_gift', { p_item_id })
  const release = (user: TestUser, p_item_id: string) => user.db.rpc('release_gift', { p_item_id })
  const leave = (user: TestUser, p_id: string) => user.db.rpc('cancel_contribution', { p_id })
  const giftOf = async (user: TestUser, id: string) => (await board(user, e.id)).items[id].gift
  const names = async (user: TestUser, id: string) => (await giftOf(user, id))?.people?.map((p) => p.name)
  const results = async (queries: PromiseLike<{ error: { message: string } | null }>[]) => (await Promise.all(queries)).map((r) => r.error?.message ?? 'ok').sort()

  beforeAll(async () => {
    owner = await newUser('Olga')
    e = await newEvent(owner)
    await ok(join(ana, e))
    await ok(join(beto, e))
  })

  test('otros se suman, todos ven quiénes participan y el tablero sigue sirviendo a la versión anterior', async () => {
    const id = await item()
    await ok(start(ana, id))
    // La foto de cada quien viaja igual que el nombre; la de Ana la cargó una prueba anterior
    expect(await giftOf(beto, id)).toMatchObject({ name: 'Ana', mine: false, status: 'reserved', shared: true, people: [{ name: 'Ana', mine: false }] })
    await ok(joinGift(beto, id))
    // Los campos de siempre son los de quien mira, si participa
    expect(await giftOf(beto, id)).toMatchObject({ name: 'Beto', mine: true, people: [{ name: 'Ana', mine: false }, { name: 'Beto', mine: true }] })
    expect(await giftOf(owner, id)).toMatchObject({ name: 'Ana', mine: false })
    expect(await ok(beto.db.from('contributions').select('user_id, shared, amount').eq('item_id', id))).toEqual([{ user_id: beto.id, shared: true, amount: null }])
  })

  test('no se entra dos veces, ni a un regalo que no es entre varios', async () => {
    const [shared, solo, free] = [await item(), await item(), await item()]
    await ok(start(ana, shared))
    expect(await fails(joinGift(ana, shared))).toBe('ALREADY_IN_GIFT')
    await ok(joinGift(beto, shared))
    expect(await fails(joinGift(beto, shared))).toBe('ALREADY_IN_GIFT')
    await ok(ana.db.rpc('claim_gift', { p_item_id: solo }))
    expect(await fails(joinGift(beto, solo))).toBe('GIFT_NOT_SHARED')
    expect(await fails(joinGift(beto, free))).toBe('GIFT_NOT_SHARED')
    expect(await fails(beto.db.rpc('claim_gift', { p_item_id: shared }))).toBe('ITEM_ALREADY_CLAIMED')
    expect(await fails(start(owner, shared))).toBe('ITEM_ALREADY_CLAIMED')
    expect(await fails(start(owner, solo))).toBe('ITEM_ALREADY_CLAIMED')
  })

  test('quien regala solo lo puede abrir, y nadie más', async () => {
    const id = await item()
    expect(await fails(open(ana, id))).toBe('GIFT_NOT_YOURS')
    await ok(ana.db.rpc('claim_gift', { p_item_id: id }))
    expect((await giftOf(beto, id))?.shared).toBe(false)
    expect(await fails(open(beto, id))).toBe('GIFT_NOT_YOURS')
    expect(await fails(open(owner, id))).toBe('GIFT_NOT_YOURS')
    expect((await open(ana, id)).error).toBeNull()
    await ok(joinGift(beto, id))
    expect(await names(owner, id)).toEqual(['Ana', 'Beto'])
  })

  test('cada uno se sale por su cuenta; si queda alguien sigue, y si no, el producto vuelve a faltar', async () => {
    const id = await item()
    const first = await ok<string>(start(ana, id))
    const second = await ok<string>(joinGift(beto, id))
    expect(await fails(leave(beto, first))).toBe('NOT_ALLOWED')
    await ok(leave(ana, first))
    expect(await giftOf(ana, id)).toMatchObject({ name: 'Beto', mine: false, shared: true, people: [{ name: 'Beto' }] })
    await ok(joinGift(ana, id))
    expect(await names(ana, id)).toEqual(['Beto', 'Ana'])
    await ok(leave(owner, second))
    expect(await names(ana, id)).toEqual(['Ana'])
    const [again] = await ok<{ id: string }[]>(ana.db.from('contributions').select('id').eq('item_id', id).eq('status', 'reserved'))
    await ok(leave(ana, again.id))
    expect(await giftOf(ana, id)).toBeNull()
    await ok(beto.db.rpc('claim_gift', { p_item_id: id }))
    expect((await giftOf(ana, id))?.shared).toBe(false)
  })

  test('solo quien organiza lo libera de una vez', async () => {
    const id = await item()
    await ok(start(ana, id))
    await ok(joinGift(beto, id))
    for (const user of [ana, outsider, otherAdmin]) expect(await fails(release(user, id))).toBe('NOT_ALLOWED')
    expect((await release(owner, id)).error).toBeNull()
    expect(await giftOf(ana, id)).toBeNull()
  })

  test('solo miembros, en productos publicados y sin comprar', async () => {
    const id = await item()
    await ok(start(ana, id))
    for (const user of [outsider, otherAdmin]) {
      expect(await fails(start(user, id))).toBe('ITEM_NOT_FOUND')
      expect(await fails(joinGift(user, id))).toBe('ITEM_NOT_FOUND')
      expect(await fails(open(user, id))).toBe('ITEM_NOT_FOUND')
    }
    for (const rpc of ['start_shared_gift', 'join_gift', 'open_gift', 'release_gift']) {
      expect(await fails(anonymous().rpc(rpc, { p_item_id: id }))).toMatch(/permission denied/)
    }
    const { id: suggested } = await ok<{ id: string }>(ana.db.from('items').insert({ event_id: e.id, name: 'Cortinas' }).select('id').single())
    expect(await fails(start(ana, suggested))).toBe('ITEM_NOT_FOUND')

    const second = await ok<string>(joinGift(beto, id))
    await ok(owner.db.from('items').update({ purchase: 'bought' }).eq('id', id).select())
    // La compra confirma a todos, y ya no se entra ni se sale
    expect(await ok(owner.db.from('contributions').select('status').eq('item_id', id))).toEqual([{ status: 'confirmed' }, { status: 'confirmed' }])
    expect(await fails(joinGift(owner, id))).toBe('ITEM_ALREADY_SOLVED')
    expect(await fails(open(ana, id))).toBe('ITEM_ALREADY_SOLVED')
    expect(await fails(leave(beto, second))).toBe('ALREADY_CONFIRMED')
    expect(await names(owner, id)).toEqual(['Ana', 'Beto'])
  })

  test('el pozo no compra lo que se regala entre varios, ni al revés', async () => {
    const [gifted, bought] = [await item(), await item()]
    await poolMoney(owner, ana, e.id, 500)
    await ok(start(ana, gifted))
    expect(await fails(owner.db.rpc('allocate_pool', { p_item_id: gifted, p_amount: 100 }))).toBe('ITEM_ALREADY_CLAIMED')
    await ok(owner.db.rpc('allocate_pool', { p_item_id: bought, p_amount: 100 }))
    expect(await fails(start(ana, bought))).toBe('ITEM_HAS_MONEY')
    expect(await fails(joinGift(ana, bought))).toBe('GIFT_NOT_SHARED')
  })

  test('al sacar a alguien o borrar el producto, no queda colgado', async () => {
    const guest = await newUser('Invitado')
    await ok(join(guest, e))
    const id = await item()
    await ok(start(guest, id))
    await ok(joinGift(ana, id))
    await ok(owner.db.rpc('remove_member', { p_event_id: e.id, p_user_id: guest.id }))
    expect(await names(ana, id)).toEqual(['Ana'])
    expect(await fails(joinGift(guest, id))).toBe('ITEM_NOT_FOUND')
    await ok(joinGift(beto, id))
    await ok(owner.db.rpc('delete_item', { p_item_id: id }))
    expect(await ok(owner.db.from('contributions').select('id').eq('event_id', e.id).eq('user_id', beto.id).eq('item_id', id))).toEqual([])
  })

  test('dos toques a la vez no duplican ni mezclan', async () => {
    const [raced, mixed, twice] = [await item(), await item(), await item()]
    expect(await results([start(ana, raced), start(beto, raced)])).toEqual(['ITEM_ALREADY_CLAIMED', 'ok'])
    expect(await results([start(ana, mixed), beto.db.rpc('claim_gift', { p_item_id: mixed })])).toEqual(['ITEM_ALREADY_CLAIMED', 'ok'])
    await ok(start(ana, twice))
    expect(await results([joinGift(beto, twice), joinGift(beto, twice)])).toEqual(['ALREADY_IN_GIFT', 'ok'])
    expect(await names(owner, twice)).toEqual(['Ana', 'Beto'])
  })
})

describe('clave para compartir un producto', () => {
  test('la obtienen solo los miembros, y al renovarla el link viejo deja de sumar gente', async () => {
    const owner = await newUser('Olga')
    const e = await newEvent(owner)
    await ok(join(ana, e))
    const code = (user: TestUser) => user.db.rpc('get_invite_code', { p_event_id: e.id })
    expect(await ok(code(ana))).toBe(e.code)
    for (const user of [outsider, otherAdmin]) expect(await fails(code(user))).toBe('NOT_ALLOWED')
    expect(await fails(anonymous().rpc('get_invite_code', { p_event_id: e.id }))).toMatch(/permission denied/)
    // La tabla sigue siendo solo de admins
    expect(await ok(ana.db.from('event_secrets').select('*').eq('event_id', e.id))).toEqual([])

    const fresh = await ok<string>(owner.db.rpc('rotate_invite', { p_event_id: e.id }))
    expect(await ok(code(ana))).toBe(fresh)
    expect(await fails(join(await newUser('Tarde'), e))).toBe('INVALID_INVITE')
    await ok(owner.db.rpc('remove_member', { p_event_id: e.id, p_user_id: ana.id }))
    expect(await fails(code(ana))).toBe('NOT_ALLOWED')
  })
})
