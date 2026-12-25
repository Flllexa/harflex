import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useT } from '../i18n'

/**
 * Creation forms stay open while a page has nothing to show, then step aside for the list
 * once items exist. An explicit choice (or starting an edit) always wins over that default,
 * and takes the person to the form's first field, wherever the page places it.
 */
export function useCreateForm(ready: boolean, itemCount: number) {
  const [choice, setChoice] = useState<boolean>()
  const [asked, setAsked] = useState(0)
  const form = useRef<HTMLFormElement>(null)
  const open = choice ?? (ready ? itemCount === 0 : true)
  const setOpen = useCallback((next: boolean) => { setChoice(next); if (next) setAsked(current => current + 1) }, [])
  useEffect(() => { if (asked) form.current?.querySelector<HTMLElement>('input:not([type="checkbox"]), textarea')?.focus() }, [asked])
  return { open, setOpen, ref: form, collapsible: ready && itemCount > 0 }
}

export function CreateToggle({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  const t = useT()
  return <button type="button" className={`touch-target ${open ? 'secondary-button' : 'primary-button'}`} aria-expanded={open} onClick={onToggle}>
    {open ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}{open ? t('Fechar formulário') : label}
  </button>
}
