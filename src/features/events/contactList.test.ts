import { expect, test } from 'vitest'
import { contactsOf } from './contactList'

const member = (id: string, role: string, is_contact = false) => ({ id, role, is_contact })
const ids = (members: ReturnType<typeof member>[]) => contactsOf(members).map((m) => m.id)

test('sin elegir a nadie, aparecen quienes organizan', () => expect(ids([member('a', 'admin'), member('b', 'member'), member('c', 'admin')])).toEqual(['a', 'c']))
test('al elegir, aparecen solo esas personas, organicen o no', () => expect(ids([member('a', 'admin'), member('b', 'member', true), member('c', 'admin', true)])).toEqual(['b', 'c']))
