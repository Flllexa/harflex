import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useT } from '../i18n'
import { spaces, type Space, type SpaceName } from './navigation'

type Props = {
  current: SpaceName
  onSelect: (space: Space) => void
  onNewWork: () => void
  /** The spaces where something waits for the person, and what it is. */
  attention?: Partial<Record<SpaceName, string>>
  /** The window's own controls (update, theme, side panel), at the foot of the rail. */
  actions?: ReactNode
}

/** The six spaces of the app: a column beside the work on wide windows, a bar under it on narrow ones. */
export function Rail({ current, onSelect, onNewWork, attention = {}, actions }: Props) {
  const t = useT()
  return <div className="rail">
    <button type="button" className="touch-target rail-new" aria-label={t('Novo trabalho')} title={t('Novo trabalho')} onClick={onNewWork}><Plus aria-hidden="true" /></button>
    <nav className="rail-spaces" aria-label={t('Navegação principal')}>
      {spaces.map(space => {
        const waiting = attention[space.space]
        return <button key={space.space} type="button" className="touch-target rail-item" aria-current={space.space === current ? (space.items.length === 1 ? 'page' : 'true') : undefined} aria-describedby={waiting ? `rail-waiting-${space.space}` : undefined} title={waiting} onClick={() => onSelect(space)}>
          <space.Icon aria-hidden="true" /><span>{t(space.space)}</span>
          {waiting && <i className="rail-attention" aria-hidden="true" />}
        </button>
      })}
    </nav>
    {spaces.map(({ space }) => attention[space] && <span key={space} id={`rail-waiting-${space}`} hidden>{attention[space]}</span>)}
    {actions && <div className="rail-actions">{actions}</div>}
  </div>
}
