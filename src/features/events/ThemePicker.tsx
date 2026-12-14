import { Check } from 'lucide-react'
import { THEMES, THEME_IDS, ThemeContext, type ThemeId } from '@/lib/themes'
import { Tile } from '@/ui/Tile'

/** «Casa nueva» y «Casa para Navidad» tienen los mismos productos y palabras: se ofrecen como una sola, con dos estilos. */
const HOME_STYLES: { id: ThemeId; name: string }[] = [{ id: 'casa', name: 'Clásico' }, { id: 'navidad', name: 'Navidad' }]
const isHome = (id: ThemeId) => HOME_STYLES.some((style) => style.id === id)
const CARDS = THEME_IDS.filter((id) => id !== 'navidad')

interface OptionProps { group: string; look: ThemeId; title: string; summary: string; checked: boolean; disabled?: boolean; onSelect: () => void }

/** Cada opción se muestra con sus propios colores, letra y dibujo. */
function Option({ group, look, title, summary, checked, disabled, onSelect }: OptionProps) {
  return (
    <label data-theme={look} className="relative block overflow-hidden rounded-xl border-3 border-line bg-paper text-ink has-checked:border-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
      <input type="radio" name={group} value={look} checked={checked} disabled={disabled} onChange={onSelect} className="sr-only" />
      <ThemeContext value={THEMES[look]}>
        <span className="grid grid-cols-4 gap-px bg-line">{[1, 1, 1, 1, 1, 0.5, 0, 0].map((fill, i) => <Tile key={i} fill={fill} seed={i + Math.floor(i / 4)} className="block" />)}</span>
      </ThemeContext>
      <span className="block p-3">
        <span className="block font-display text-lg leading-tight font-bold">{title}</span>
        <span className="mt-1 block text-sm leading-snug text-soft">{summary}</span>
      </span>
      {checked && <span aria-hidden="true" className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-brand text-white ring-2 ring-white"><Check size={20} /></span>}
    </label>
  )
}

export function ThemePicker({ value, onChange, disabled }: { value: ThemeId; onChange: (id: ThemeId) => void; disabled?: boolean }) {
  return (
    <>
      <div role="radiogroup" aria-label="Plantilla" className="grid grid-cols-2 gap-3">
        {CARDS.map((id) => {
          const home = id === 'casa'
          const checked = home ? isHome(value) : value === id
          // La tarjeta de la casa se viste con el estilo elegido
          const look = home && checked ? value : id
          return <Option key={id} group="theme" look={look} title={THEMES[id].name} summary={THEMES[look].summary} checked={checked} disabled={disabled} onSelect={() => onChange(id)} />
        })}
      </div>
      {isHome(value) && (
        <fieldset className="mt-4">
          <legend className="mb-2 font-semibold">Estilo de la casa</legend>
          <div className="grid grid-cols-2 gap-3">
            {HOME_STYLES.map((style) => <Option key={style.id} group="theme-style" look={style.id} title={style.name} summary={THEMES[style.id].summary} checked={value === style.id} disabled={disabled} onSelect={() => onChange(style.id)} />)}
          </div>
        </fieldset>
      )}
    </>
  )
}
