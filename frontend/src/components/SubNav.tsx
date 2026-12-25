import { useT } from '../i18n'
import type { Destination, Space } from './navigation'

/** The destinations of a space that has several: a column in the pane, a row above the page on narrow windows. */
export function SubNav({ space, selected, onSelect }: { space: Space; selected: Destination; onSelect: (name: Destination) => void }) {
  const t = useT()
  return <nav className="subnav" aria-label={t(space.space)}>
    <h2 className="pane-title">{t(space.space)}</h2>
    <div className="subnav-items">
      {space.items.map(([name, Icon]) => <button key={name} type="button" className="touch-target pane-link" aria-current={selected === name ? 'page' : undefined} onClick={() => onSelect(name)}>
        <Icon aria-hidden="true" /><span>{t(name)}</span>
      </button>)}
    </div>
  </nav>
}
