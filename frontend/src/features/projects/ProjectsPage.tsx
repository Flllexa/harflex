import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Archive, ArchiveRestore, ArrowRight, Folder, FolderOpen, RefreshCw, ShieldCheck } from 'lucide-react'
import { errorMessage, type Backend, type WorkspaceSummary } from '../../lib/backend'
import { ProjectMemoryLine } from './ProjectMemory'
import { t, useT } from '../../i18n'

type Props = {
  backend: Backend
  currentWorkspaceId?: string
  busy: boolean
  onOpen: (path: string) => Promise<void>
  /** The list changed here, so whoever shows it elsewhere reads it again. */
  onChanged?: () => void
}

const basename = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() ?? path
const profileLabel = (profile: string) => profile === 'ask' ? t('perguntar') : profile === 'trusted_workspace' ? t('confiável') : profile === 'full_access' ? t('acesso total') : profile

export function ProjectsPage({ backend, currentWorkspaceId, busy, onOpen, onChanged }: Props) {
  const t = useT()
  const [items, setItems] = useState<WorkspaceSummary[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [path, setPath] = useState('')
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string>()
  const [showArchived, setShowArchived] = useState(false)
  const [archiving, setArchiving] = useState<string>()
  const generation = useRef(0)

  async function refresh() {
    const current = ++generation.current
    setState('loading')
    try {
      const result = await backend.listWorkspaces()
      if (current === generation.current) { setItems(result); setState('ready') }
    } catch {
      if (current === generation.current) setState('error')
    }
  }

  useEffect(() => {
    void refresh()
    return () => { generation.current++ }
  }, [backend])

  async function open(candidate: string) {
    if (!candidate.trim() || busy || opening) return
    setOpening(true)
    setError(undefined)
    try { await onOpen(candidate.trim()) }
    catch (failure) { setError(errorMessage(failure)) }
    finally { setOpening(false) }
  }

  async function chooseDirectory() {
    try {
      const selected = await backend.pickDirectory()
      if (selected) await open(selected)
    } catch (failure) { setError(errorMessage(failure)) }
  }

  // Archiving keeps everything the project owns; it only moves the card to the archived list.
  async function setArchived(item: WorkspaceSummary, archived: boolean) {
    if (archiving) return
    setArchiving(item.id)
    setError(undefined)
    try {
      const updated = await backend.setWorkspaceArchived(item.id, archived)
      setItems(current => current.map(candidate => candidate.id === updated.id ? updated : candidate))
      onChanged?.()
    } catch (failure) { setError(errorMessage(failure)) }
    finally { setArchiving(undefined) }
  }

  const active = items.filter(item => !item.archived)
  const archivedItems = items.filter(item => item.archived)

  function submit(event: FormEvent) {
    event.preventDefault()
    void open(path)
  }

  return <div className="projects-page">
    <div className="destination-heading">
      <div><h2>{t('Projetos locais')}</h2><p className="muted">{t('Pastas autorizadas para trabalho com agentes.')}</p></div>
      <button type="button" className="touch-target secondary-button" onClick={() => { void refresh(); onChanged?.() }} disabled={state === 'loading'}><RefreshCw aria-hidden="true" />{t('Atualizar')}</button>
    </div>
    <form className="project-open-form" onSubmit={submit}>
      <div className="project-open-copy"><h3>{t('Adicionar pasta')}</h3><p className="muted">{t('Escolha um diretório existente para criar ou continuar um trabalho.')}</p></div>
      <label className="field">{t('Caminho da pasta')}<input className="mono" value={path} onChange={event => setPath(event.target.value)} autoComplete="off" spellCheck={false} /></label>
      <div className="project-open-actions">
        <button type="button" className="touch-target secondary-button" onClick={() => void chooseDirectory()} disabled={busy || opening}><FolderOpen aria-hidden="true" />{t('Escolher pasta')}</button>
        <button type="submit" className="touch-target primary-button" disabled={busy || opening || !path.trim()}><ArrowRight aria-hidden="true" />{t('Abrir projeto')}</button>
      </div>
    </form>
    {busy && <p className="project-warning" role="status">{t('Cancele ou conclua a execução atual antes de trocar de projeto.')}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="project-catalog" aria-labelledby="saved-projects-heading">
      <div className="destination-heading"><div><h3 id="saved-projects-heading">{t('Pastas recentes')}</h3><p className="muted">{t('Salvas somente nesta máquina.')}</p></div><span className="muted">{active.length} {active.length === 1 ? t('pasta') : t('pastas')}</span></div>
      {state === 'loading' && <p className="muted" role="status">{t('Carregando projetos…')}</p>}
      {state === 'error' && <div className="inline-error" role="alert"><p>{t('Não foi possível carregar os projetos.')}</p><button type="button" className="touch-target secondary-button" onClick={() => { void refresh(); onChanged?.() }}>{t('Tentar novamente')}</button></div>}
      {state === 'ready' && (active.length === 0
        ? <div className="catalog-empty"><FolderOpen aria-hidden="true" /><strong>{archivedItems.length ? t('Nenhuma pasta ativa') : t('Nenhuma pasta adicionada')}</strong><span className="muted">{archivedItems.length ? t('Reative uma pasta arquivada abaixo ou escolha outra acima.') : t('Escolha uma pasta acima para começar.')}</span></div>
        : <ul className="page-rows project-list">{active.map(item => {
          const current = item.id === currentWorkspaceId
          return <li key={item.id} className="project-row">
            <span className={`project-row-icon${current ? ' is-current' : ''}`}>{current ? <FolderOpen aria-hidden="true" /> : <Folder aria-hidden="true" />}</span>
            <div className="project-row-text">
              <div className="project-row-name"><strong>{basename(item.path)}</strong><span className={`status-chip${current ? ' status-ready' : item.available ? '' : ' status-unavailable'}`}>{item.available ? current ? t('Aberto') : t('Disponível') : t('Indisponível')}</span></div>
              <span className="project-row-path mono">{item.path}</span>
              <div className="project-row-facts"><span className="project-fact"><ShieldCheck aria-hidden="true" />{t('Permissões: {profile}', { profile: profileLabel(item.profile) })}</span>
                {!item.available ? <span className="project-fact">{t('A pasta mudou de lugar. Adicione o novo caminho acima.')}</span> : <ProjectMemoryLine backend={backend} workspaceId={item.id} name={basename(item.path)} />}</div>
            </div>
            <div className="project-row-actions">
              <button type="button" className="touch-target text-button" disabled={archiving !== undefined} onClick={() => void setArchived(item, true)} aria-label={t('Arquivar {name}', { name: basename(item.path) })}><Archive aria-hidden="true" />{t('Arquivar')}</button>
              <button type="button" className="touch-target secondary-button" disabled={!item.available || busy || opening} onClick={() => void open(item.path)} aria-label={t('Abrir {name}', { name: basename(item.path) })}>{t('Abrir')}</button>
            </div>
          </li>
        })}</ul>)}
      {state === 'ready' && archivedItems.length > 0 && <div className="project-archived-toggle">
        <button type="button" className="touch-target text-button" aria-expanded={showArchived} aria-controls="archived-projects" onClick={() => setShowArchived(current => !current)}><Archive aria-hidden="true" />{showArchived ? t('Ocultar arquivados') : t('Mostrar arquivados')} ({archivedItems.length})</button>
      </div>}
      {state === 'ready' && showArchived && archivedItems.length > 0 && <section id="archived-projects" className="project-catalog" aria-labelledby="archived-projects-heading">
        <div><h3 id="archived-projects-heading">{t('Arquivados')}</h3><p className="muted">{t('Conversas, pipelines e configurações continuam guardados. Reative ou adicione a mesma pasta de novo para trazer de volta.')}</p></div>
        <ul className="page-rows project-list">{archivedItems.map(item => <li key={item.id} className="project-row is-archived">
          <span className="project-row-icon"><Archive aria-hidden="true" /></span>
          <div className="project-row-text"><div className="project-row-name"><strong>{basename(item.path)}</strong><span className="status-chip">{t('Arquivado')}</span></div><span className="project-row-path mono">{item.path}</span>
            <div className="project-row-facts"><span className="project-fact"><ShieldCheck aria-hidden="true" />{t('Permissões: {profile}', { profile: profileLabel(item.profile) })}</span>{!item.available && <span className="project-fact">{t('A pasta não está mais neste caminho.')}</span>}</div></div>
          <div className="project-row-actions"><button type="button" className="touch-target secondary-button" disabled={archiving !== undefined} onClick={() => void setArchived(item, false)} aria-label={t('Reativar {name}', { name: basename(item.path) })}><ArchiveRestore aria-hidden="true" />{t('Reativar')}</button></div>
        </li>)}</ul>
      </section>}
    </section>
  </div>
}
