import { useCallback, useEffect, useState } from 'react'
import { Folder, FolderOpen, Plus, RefreshCw, X } from 'lucide-react'
import type { Backend, WorkspaceSummary } from '../lib/backend'
import { useT } from '../i18n'

type Props = { backend?: Backend; currentId?: string; /** Moves when the page changes the list (a folder archived, added or read again). */ revision?: number; drawer: boolean; onOpen: (path: string) => void; onAdd: () => void; onClose: () => void }

/** The folders the person authorized, one click from any page of the space. */
export function ProjectsPane({ backend, currentId, revision = 0, drawer, onOpen, onAdd, onClose }: Props) {
  const t = useT()
  const [items, setItems] = useState<WorkspaceSummary[]>([])
  const load = useCallback(async () => {
    if (!backend) return
    try { setItems((await backend.listWorkspaces()).filter(item => !item.archived)) } catch { /* The page says what went wrong; the pane keeps what it had. */ }
  }, [backend])
  useEffect(() => { void load() }, [load, currentId, revision])
  return <nav className="pane-scroll" aria-label={t('Projetos recentes')}>
    <div className="pane-heading">
      <h2 className="pane-title">{t('Projetos')}</h2>
      <button type="button" className="touch-target icon-button" aria-label={t('Atualizar lista')} title={t('Atualizar lista')} onClick={() => void load()}><RefreshCw aria-hidden="true" /></button>
      <button type="button" className="touch-target icon-button is-raised" aria-label={t('Adicionar projeto')} title={t('Adicionar projeto')} onClick={onAdd}><Plus aria-hidden="true" /></button>
      {drawer && <button type="button" data-drawer-close className="touch-target icon-button" aria-label={t('Fechar navegação')} onClick={onClose}><X aria-hidden="true" /></button>}
    </div>
    {items.length === 0 ? <p className="pane-empty">{t('As pastas que você abrir aparecem aqui.')}</p> : <ul className="pane-list">{items.map(item => {
      const current = item.id === currentId
      const Icon = current ? FolderOpen : Folder
      return <li key={item.id}><button type="button" className="touch-target pane-row" aria-current={current ? 'true' : undefined} disabled={!item.available && !current} title={item.path} onClick={() => { if (!current) onOpen(item.path) }}>
        <span className={`pane-row-icon${current ? ' is-current' : ''}`}><Icon aria-hidden="true" /></span>
        <span className="pane-row-text"><strong>{item.path.split(/[\\/]/).filter(Boolean).pop() ?? item.path}</strong><span>{current ? t('Aberto') : item.available ? t('Disponível') : t('Pasta não encontrada')}</span></span>
      </button></li>
    })}</ul>}
  </nav>
}
