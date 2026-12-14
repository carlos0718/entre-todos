import { expect, test } from 'vitest'
import { contactMessage, contactsOf } from './contactList'

const member = (id: string, role: string, is_contact = false) => ({ id, role, is_contact })
const ids = (members: ReturnType<typeof member>[]) => contactsOf(members).map((m) => m.id)

test('sin elegir a nadie, aparecen quienes organizan', () => expect(ids([member('a', 'admin'), member('b', 'member'), member('c', 'admin')])).toEqual(['a', 'c']))
test('al elegir, aparecen solo esas personas, organicen o no', () => expect(ids([member('a', 'admin'), member('b', 'member', true), member('c', 'admin', true)])).toEqual(['b', 'c']))

test('el mensaje usa el saludo de quien organiza y, si no hay, nombra el evento', () => {
  expect(contactMessage({ name: 'Casa nueva', contact_message: null })).toBe('Hola, te escribo por Casa nueva. ')
  expect(contactMessage({ name: 'Casa nueva', contact_message: '  ' }, 'Cortinas')).toBe('Hola, te escribo por Casa nueva. Tengo una consulta sobre «Cortinas»: ')
  expect(contactMessage({ name: 'Casa nueva', contact_message: ' ¡Hola, Ana! ' }, 'Cortinas')).toBe('¡Hola, Ana! Tengo una consulta sobre «Cortinas»: ')
})
