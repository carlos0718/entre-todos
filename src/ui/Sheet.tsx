import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

/** Ventana que sube desde abajo en el celular y se centra en pantallas grandes. Se monta abierta. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    // showModal enfoca «Cerrar», que es lo primero que encuentra: un Enter cerraría la ventana
    dialog.querySelector<HTMLElement>(dialog.querySelector('[data-autofocus]') ? '[data-autofocus]' : 'h2')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-porcelain p-0 text-ink sm:my-auto sm:rounded-2xl">
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={titleId} tabIndex={-1} className="pt-1.5 text-2xl outline-none">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-soft hover:bg-mist"><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
