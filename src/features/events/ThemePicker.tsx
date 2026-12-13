import { Check } from 'lucide-react'
import { THEMES, THEME_IDS, ThemeContext, type ThemeId } from '@/lib/themes'
import { Tile } from '@/ui/Tile'

/** Cada opción se muestra con sus propios colores, letra y dibujo. */
export function ThemePicker({ value, onChange, disabled }: { value: ThemeId; onChange: (id: ThemeId) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Plantilla" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {THEME_IDS.map((id) => (
        <label key={id} data-theme={id} className="relative block overflow-hidden rounded-xl border-3 border-line bg-paper text-ink has-checked:border-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          <input type="radio" name="theme" value={id} checked={value === id} disabled={disabled} onChange={() => onChange(id)} className="sr-only" />
          <ThemeContext value={THEMES[id]}>
            <span className="grid grid-cols-4 gap-px bg-line">{[1, 1, 1, 1, 1, 0.5, 0, 0].map((fill, i) => <Tile key={i} fill={fill} seed={i + Math.floor(i / 4)} className="block" />)}</span>
          </ThemeContext>
          <span className="block p-3">
            <span className="block font-display text-lg leading-tight font-bold">{THEMES[id].name}</span>
            <span className="mt-1 block text-sm leading-snug text-soft">{THEMES[id].summary}</span>
          </span>
          {value === id && <span aria-hidden="true" className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-brand text-white ring-2 ring-white"><Check size={20} /></span>}
        </label>
      ))}
    </div>
  )
}
