import { expect, test } from 'vitest'
import { countdown, THEMES } from './themes'

test.each([
  ['2026-12-24', '12 días'], ['2026-12-13', '¡Mañana!'], ['2026-12-12', '¡Es hoy!'], ['2026-12-11', '11 de diciembre'], [null, '¿Cuándo?'],
])('cuenta regresiva para %s', (date, big) => expect(countdown(date, THEMES.casa, new Date(2026, 11, 12, 20)).big).toBe(big))
