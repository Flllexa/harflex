import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Folder, FolderSearch, MessageSquare, MessageSquarePlus, Pin, PinOff, Plus, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react'
import type { AgentEvent, Backend, ChatProject, WorkCoordinator } from '../lib/backend'
import type { Session, Workspace } from '../lib/backend'
import { destinations, type Destination } from './navigation'
import { DoneSeal, StageSeal } from './StageSeal'
import { requestOf } from '../features/workbench/continuation'
import { plainTitle } from '../lib/chatTitle'
import { waitsForPerson, workProgressOf } from '../features/pipelines/RecentWork'
import { shortWhen } from '../lib/shortWhen'
import { t, useT } from '../i18n'

type ChatSummary = { session: Session; title: string; lastUserRequest: string }
type LoadState = 'loading' | 'ready' | 'error'
type Props = {
  backend?: Backend
  workspace?: Workspace
  activeSessionId?: string
  activeSessionUpdatedAt?: string
  historyHasUserMessage: boolean
  selected: Destination
  /** A new chat is being created: starting another one waits for it. */
  busy: boolean
  loadingHistory: boolean
    recoveryPrompt?: string
  mobileOpen: boolean
  onOpenSession: (sessionId: string, workspaceId: string, workspacePath?: string) => void
  /** Opens a work item of the project on the Pipelines screen. */
  onOpenPipeline?: (pipelineId: string, workspaceId: string) => void
  /** Changes when the open work item changes, so its stage here stays current. */
  pipelineRevision?: string
  /** Opens another project, from its group in the sidebar. */
  onOpenProject?: (path: string) => void
  onSelectDestination: (destination: Destination) => void
  onNewChat: (recoveryPrompt?: string) => void
  onProjects: () => void
  /** Casual has no rail, so the other destinations open from here. */
  tools?: boolean
  onClose: () => void
}

/** Which chats the list shows: all of them, the ones standing still for the person, or the pinned ones. */
type Filter = 'all' | 'waiting' | 'pinned'
const filters: { id: Filter; label: string }[] = [{ id: 'all', label: 'Todas' }, { id: 'waiting', label: 'Esperando você' }, { id: 'pinned', label: 'Fixadas' }]
const pageSize = 24
const otherProjectChats = 5
const data = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function basename(path: string) {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path
}

function titleFromEvents(events: AgentEvent[], session: Session): string {
  const saved = plainTitle(session.title)
  if (saved) return saved
  for (const event of events) {
    if (event.type !== 'message.user') continue
    const title = plainTitle(data(event.data).content)
    if (title) return title
  }
  return t('Conversa {id}', { id: session.id.slice(0, 12) })
}

function lastUserRequestFromEvents(events: AgentEvent[]) {
  for (let index = events.length - 1; index >= 0; index--) {
    if (events[index].type !== 'message.user') continue
    const content = data(events[index].data).content
    if (typeof content === 'string' && plainTitle(content)) return requestOf(content)
  }
  return ''
}
async function readChatSummary(backend: Backend, session: Session): Promise<ChatSummary> {
  const saved = plainTitle(session.title)
  if (saved && session.resumable) return { session, title: saved, lastUserRequest: '' }
  try {
    const events = await backend.listEvents(session.id, 0, 12)
    return { session, title: titleFromEvents(events, session), lastUserRequest: lastUserRequestFromEvents(events) }
  } catch { return { session, title: saved ?? t('Conversa {id}', { id: session.id.slice(0, 12) }), lastUserRequest: '' } }
}

function sessionState(session: Session) {
  if (session.status === 'running' || session.status === 'awaiting_approval') return 'Em execução'
  if (session.status === 'failed' && !session.resumable) return 'Somente leitura'
  if (session.resumable) return 'Retomável'
  return session.status === 'completed' ? 'Concluída' : 'Histórico'
}

/** The chat list, in both modes: this project's conversations and works, the pinned ones and the other projects'. */
export function ChatsPane({ backend, workspace, activeSessionId, activeSessionUpdatedAt, historyHasUserMessage, selected, busy, loadingHistory, recoveryPrompt, mobileOpen, onOpenSession, onOpenPipeline, pipelineRevision, onOpenProject, onSelectDestination, onNewChat, onProjects, tools = false, onClose }: Props) {
  const t = useT()
  // The chats that coordinate a work of this project, keyed by chat: their rows show the work's stage.
  const [coordinators, setCoordinators] = useState<Record<string, WorkCoordinator>>({})
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [totalSessions, setTotalSessions] = useState(0)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [moreState, setMoreState] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [openedChatId, setOpenedChatId] = useState<string>()
  const [projects, setProjects] = useState<ChatProject[]>([])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const generation = useRef(0)
  const projectsRequest = useRef(0)
  // The project whose chats the list shows: a refresh of the same project keeps them on screen while it reads.
  const chatsWorkspace = useRef<string>()
  const [refreshing, setRefreshing] = useState(false)
  // The chat being opened is marked at once, so the click answers before its history arrives.
  const currentChatId = loadingHistory && openedChatId ? openedChatId : activeSessionId ?? openedChatId
  const shownChats = useRef(0)
  shownChats.current = chats.length

  // Every project's recent conversations and the pinned ones; the open project keeps its own fuller list below.
  const loadProjects = useCallback(async () => {
    if (!backend) { setProjects([]); return }
    const request = ++projectsRequest.current
    try {
      const next = await backend.listChatProjects(otherProjectChats)
      if (request === projectsRequest.current) setProjects(next)
    } catch { if (request === projectsRequest.current) setProjects([]) }
  }, [backend])
  useEffect(() => { void loadProjects() }, [loadProjects, workspace?.id, activeSessionId, activeSessionUpdatedAt])
  const pinnedIds = new Set(projects.flatMap(project => project.chats.filter(chat => chat.pinned).map(chat => chat.id)))
  const pinned = projects.flatMap(project => project.chats.filter(chat => chat.pinned).map(chat => ({ chat, project })))
  const others = projects.filter(project => project.workspace.id !== workspace?.id && project.workspace.available)
  async function togglePin(sessionId: string, value: boolean) {
    if (!backend) return
    try { await backend.setSessionPinned(sessionId, value) } finally { void loadProjects() }
  }
  function reveal(workspaceId: string) { if (backend) void backend.revealWorkspace(workspaceId).catch(() => undefined) }

  // Every work has a chat as its main conversation: the ones that have none yet get one, and the list then shows them.
  const [workChatsRevision, setWorkChatsRevision] = useState(0)
  // A chat's first message opens its work: the list reads the works again to show it as that chat.
  const [worksRevision, setWorksRevision] = useState(0)
  useEffect(() => backend?.onPipelineCreated(change => { if (change.workspaceId === workspace?.id) setWorksRevision(value => value + 1) }), [backend, workspace?.id])
  useEffect(() => {
    if (!backend || !workspace) { setCoordinators({}); return }
    let live = true
    const read = (items: WorkCoordinator[]) => setCoordinators(Object.fromEntries(items.map(item => [item.sessionId, item])))
    backend.ensureWorkChats(workspace.id).then(
      result => { if (!live) return; read(result.coordinators); if (result.created > 0) setWorkChatsRevision(value => value + 1) },
      () => { backend.listWorkCoordinators(workspace.id).then(items => { if (live) read(items) }, () => { if (live) setCoordinators({}) }) },
    )
    return () => { live = false }
  }, [backend, workspace?.id, pipelineRevision, activeSessionId, worksRevision])

  const loadHistory = useCallback(async () => {
    const request = ++generation.current
    if (!workspace || !backend) {
      setChats([])
      setTotalSessions(0)
      setLoadError(false)
      setLoadState('ready')
      return
    }
    // Only a project shown for the first time waits on a blank list; switching chats refreshes the list in place.
    const background = chatsWorkspace.current === workspace.id
    if (background) setRefreshing(true)
    else setLoadState('loading')
    setLoadError(false)
    setMoreState(false)
    try {
      const sessions = (await backend.listSessions(workspace.id)).filter(session => session.workspaceId === workspace.id && (!session.purpose || session.purpose === 'chat'))
      if (generation.current !== request) return
      const summaries = await Promise.all(sessions.slice(0, pageSize).map(session => readChatSummary(backend, session)))
      if (generation.current !== request) return
      chatsWorkspace.current = workspace.id
      setChats(summaries)
      setTotalSessions(sessions.length)
      setLoadState('ready')
    } catch {
      if (generation.current !== request) return
      // A failed refresh keeps the chats already shown; with none on screen, it says it failed.
      if (!background || shownChats.current === 0) {
        setChats([])
        setLoadError(true)
        setLoadState('error')
      }
    } finally {
      if (generation.current === request) setRefreshing(false)
    }
  }, [backend, workspace])

  useEffect(() => {
    void loadHistory()
    return () => { generation.current++ }
  }, [loadHistory, activeSessionId, activeSessionUpdatedAt, historyHasUserMessage, workChatsRevision])
  useEffect(() => { setOpenedChatId(undefined) }, [workspace?.id])

  // A chat that was the work's and moved on (to another model) is part of the work's chat now, not a second row.
  const superseded = new Set(Object.values(coordinators).flatMap(item => item.previousSessionIds))
  const filtered = chats.filter(chat => !superseded.has(chat.session.id)).filter(chat => chat.title.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')))
  const waiting = (chat: Session) => chat.status === 'awaiting_approval' || !!coordinators[chat.id] && waitsForPerson(coordinators[chat.id])
  const shownChatsList = filtered.filter(chat => filter === 'all' || filter === 'waiting' && waiting(chat.session) || filter === 'pinned' && pinnedIds.has(chat.session.id))
  const canLoadMore = chats.length < totalSessions
  function startChat() {
    const active = chats.find(chat => chat.session.id === currentChatId)
    const terminalReadOnlyRequest = active && !active.session.resumable && active.session.status !== 'ready' ? active.lastUserRequest : ''
    setOpenedChatId(undefined)
    onNewChat(recoveryPrompt || terminalReadOnlyRequest || undefined)
  }

  async function loadMore() {
    if (!workspace || !backend || moreState) return
    setMoreState(true)
    const request = ++generation.current
    try {
      const sessions = (await backend.listSessions(workspace.id)).filter(session => session.workspaceId === workspace.id && (!session.purpose || session.purpose === 'chat'))
      if (generation.current !== request) return
      const start = chats.length
      setTotalSessions(sessions.length)
      const next = sessions.slice(start, start + pageSize)
      const summaries = await Promise.all(next.map(session => readChatSummary(backend, session)))
      if (generation.current !== request) return
      setChats(current => [...current, ...summaries])
    } catch {
      if (generation.current === request) setLoadError(true)
    } finally {
      if (generation.current === request) setMoreState(false)
    }
  }

  const matches = (title: string) => title.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR'))
  /** One chat: whose turn it is by its seal, what it is about, how it stands and when it last moved. */
  function row(key: string, chat: Session, title: string, meta: string, pinnedChat: boolean, open: () => void, current = false) {
    const work = coordinators[chat.id]
    return <li key={key} className="casual-chat-row">
      <button type="button" className="touch-target pane-row casual-chat-item" aria-current={current ? 'true' : undefined} onClick={open}>
        {work ? work.currentStage ? <StageSeal kind={work.currentStage} size={36} /> : <DoneSeal size={36} /> : <StageSeal kind="agent" size={36} />}
        <span className="pane-row-text"><span className="casual-chat-title">{title}</span>
          <span className="casual-chat-meta"><span className={waiting(chat) ? 'is-waiting' : undefined}>{meta}</span><time dateTime={chat.updatedAt}>{shortWhen(chat.updatedAt)}</time></span></span>
      </button>
      <button type="button" className={`casual-pin${pinnedChat ? ' is-on' : ''}`} aria-label={pinnedChat ? t('Desafixar conversa') : t('Fixar conversa')} title={pinnedChat ? t('Desafixar') : t('Fixar')} onClick={() => void togglePin(chat.id, !pinnedChat)}>{pinnedChat ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}</button>
    </li>
  }

  return <aside className={`pane-scroll chats-pane${mobileOpen ? ' is-open' : ''}`} aria-label={t('Histórico de conversas')}>
    <div className="chats-tools">
      {workspace ? <label className="casual-search"><Search aria-hidden="true" /><span className="visually-hidden">{t('Buscar conversas')}</span><input aria-label={t('Buscar conversas')} value={search} onChange={event => setSearch(event.target.value)} placeholder={t('Buscar conversas')} /></label> : <h2 className="pane-title">{t('Conversas')}</h2>}
      <button type="button" className="touch-target icon-button is-raised casual-new-chat" aria-label={t('Novo chat')} title={t('Novo chat')} onClick={startChat} disabled={busy || loadingHistory || loadState === 'loading'}><MessageSquarePlus aria-hidden="true" /></button>
      {mobileOpen && <button type="button" className="touch-target icon-button" aria-label={t('Fechar histórico')} onClick={onClose}><X aria-hidden="true" /></button>}
    </div>
    {workspace && <div className="chats-filter" role="group" aria-label={t('Quais conversas mostrar')}>{filters.map(item => <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{t(item.label)}</button>)}</div>}
    {/* Opening a chat shows as a thin bar over the list, so nothing below it moves. */}
    <div className={`casual-loading-bar${loadingHistory || refreshing ? ' is-active' : ''}`} aria-hidden="true" />
    {loadingHistory && <p className="visually-hidden" role="status">{t('Carregando conversa… escolha outro chat para cancelar esta abertura.')}</p>}

    <div className="casual-history-scroll">
    {filter !== 'waiting' && pinned.length > 0 && <section className="casual-group" aria-labelledby="casual-pinned-title">
      <h2 id="casual-pinned-title" className="casual-group-label">{t('Fixados')}</h2>
      <ul className="casual-chat-list" aria-label={t('Conversas fixadas')}>
        {pinned.filter(({ chat }) => matches(plainTitle(chat.title) ?? '')).map(({ chat, project }) => row(chat.id, chat, coordinators[chat.id]?.title || (plainTitle(chat.title) ?? t('Conversa {id}', { id: chat.id.slice(0, 12) })), basename(project.workspace.path), true,
          () => { setOpenedChatId(chat.id); onOpenSession(chat.id, chat.workspaceId, project.workspace.path) }, chat.id === currentChatId))}
      </ul>
    </section>}

    <section className="casual-group casual-history" aria-label={t('Projeto atual')}>
      <div className="casual-group-heading">
        <h2 className="casual-group-label">{workspace ? basename(workspace.path) : t('Nenhum projeto aberto')}</h2>
        <div className="casual-group-actions">
          {workspace && <button type="button" className="touch-target icon-button" aria-label={t('Abrir a pasta de {name}', { name: basename(workspace.path) })} title={t('Abrir a pasta')} onClick={() => reveal(workspace.id)}><FolderSearch aria-hidden="true" /></button>}
          <button type="button" className="touch-target icon-button" aria-label={t('Atualizar histórico')} title={t('Atualizar histórico')} onClick={() => { void loadHistory(); void loadProjects() }} disabled={loadState === 'loading' || !workspace}><RefreshCw aria-hidden="true" className={refreshing ? 'is-spinning' : undefined} /></button>
        </div>
      </div>
      {!workspace ? <div className="casual-history-empty"><MessageSquare aria-hidden="true" /><p>{t('Abra um projeto para ver o histórico de chats.')}</p><button type="button" className="touch-target secondary-button" onClick={onProjects} disabled={loadingHistory}>{t('Ver projetos')}</button></div>
        : loadState === 'loading' ? <p className="muted casual-history-state" role="status">{t('Carregando chats…')}</p>
          : loadState === 'error' ? <div className="casual-history-empty" role="alert"><p>{t('Não foi possível carregar o histórico.')}</p><button type="button" className="touch-target secondary-button" onClick={() => void loadHistory()}>{t('Tentar novamente')}</button></div>
            : chats.length === 0 ? <div className="casual-history-empty"><MessageSquare aria-hidden="true" /><p>{t('Nenhuma conversa neste projeto.')}</p></div>
              : <>{shownChatsList.length === 0 ? <p className="muted casual-history-state">{filter === 'waiting' && !search.trim() ? t('Nada esperando por você neste projeto.') : filter === 'pinned' && !search.trim() ? t('Nenhuma conversa fixada neste projeto.') : t('Nenhum chat corresponde à busca.')}</p> : <ul className="casual-chat-list" aria-label={t('Histórico de chats')}>
                  {/* The open chat stays reachable while it runs: clicking it only goes back to it. */}
                  {shownChatsList.map(chat => row(chat.session.id, chat.session, coordinators[chat.session.id]?.title || chat.title,
                    coordinators[chat.session.id] ? workProgressOf(coordinators[chat.session.id].currentStage, coordinators[chat.session.id].stageStatus) : t(sessionState(chat.session)), pinnedIds.has(chat.session.id),
                    () => { if (chat.session.id === activeSessionId && busy) { onSelectDestination('Conversas'); if (mobileOpen) onClose(); return } setOpenedChatId(chat.session.id); onOpenSession(chat.session.id, chat.session.workspaceId) }, chat.session.id === currentChatId))}
                </ul>}
                {canLoadMore && <button type="button" className="touch-target text-button casual-load-more" disabled={moreState || loadingHistory} onClick={() => void loadMore()}>{moreState ? t('Carregando…') : search.trim() ? t('Carregar mais para esta busca') : t('Carregar mais conversas')}</button>}
                {loadError && <p className="form-error" role="alert">{t('Não foi possível carregar mais conversas.')}</p>}</>}
    </section>

    {filter === 'all' && (others.length > 0 || workspace) && <section className="casual-group" aria-labelledby="casual-others-title">
      <div className="casual-group-heading">
        <h2 id="casual-others-title" className="casual-group-label">{t('Outros projetos')}</h2>
        <div className="casual-group-actions"><button type="button" className="touch-target icon-button" aria-label={t('Adicionar projeto')} title={t('Adicionar projeto')} onClick={onProjects} disabled={loadingHistory}><Plus aria-hidden="true" /></button></div>
      </div>
      {others.map(project => {
        const name = basename(project.workspace.path)
        const open = !collapsed.has(project.workspace.id)
        const visible = project.chats.filter(chat => !chat.pinned && matches(plainTitle(chat.title) ?? ''))
        return <div key={project.workspace.id} className="casual-project-group" role="group" aria-label={t('Projeto {name}', { name })}>
          <div className="casual-group-heading">
            <button type="button" className="casual-group-toggle" aria-expanded={open} onClick={() => setCollapsed(previous => { const next = new Set(previous); if (next.has(project.workspace.id)) next.delete(project.workspace.id); else next.add(project.workspace.id); return next })}>
              {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}<Folder aria-hidden="true" /><span>{name}</span>
            </button>
            <div className="casual-group-actions">
              <button type="button" className="touch-target icon-button" aria-label={t('Abrir a pasta de {name}', { name })} title={t('Abrir a pasta')} onClick={() => reveal(project.workspace.id)}><FolderSearch aria-hidden="true" /></button>
              {onOpenProject && <button type="button" className="touch-target icon-button" aria-label={t('Novo chat em {name}', { name })} title={t('Novo chat neste projeto')} onClick={() => onOpenProject(project.workspace.path)}><Plus aria-hidden="true" /></button>}
            </div>
          </div>
          {open && (visible.length === 0 ? <p className="muted casual-history-state">{project.total === 0 ? t('Nenhuma conversa.') : t('Nenhum chat corresponde à busca.')}</p>
            : <ul className="casual-chat-list" aria-label={t('Conversas de {name}', { name })}>
              {visible.map(chat => row(chat.id, chat, plainTitle(chat.title) ?? t('Conversa {id}', { id: chat.id.slice(0, 12) }), t(sessionState(chat)), false,
                () => { setOpenedChatId(chat.id); onOpenSession(chat.id, chat.workspaceId, project.workspace.path) }))}
            </ul>)}
          {open && project.total > project.chats.length && onOpenProject && <button type="button" className="touch-target text-button casual-load-more" onClick={() => onOpenProject(project.workspace.path)}>{t('Ver as {count} conversas', { count: project.total })}</button>}
        </div>
      })}
    </section>}
    </div>

    {tools && <details className="casual-tools">
      <summary className="touch-target pane-link"><SlidersHorizontal aria-hidden="true" /><span>{t('Ferramentas')}</span><ChevronRight className="casual-tools-chevron" aria-hidden="true" /></summary>
      <nav aria-label={t('Ferramentas')}>
        {destinations.map(([name, Icon]) => <button key={name} type="button" className="touch-target pane-link" aria-current={selected === name ? 'page' : undefined} disabled={loadingHistory} onClick={() => { onSelectDestination(name); if (mobileOpen) onClose() }} title={t(name)}>
          <Icon aria-hidden="true" /><span>{t(name)}</span>
        </button>)}
      </nav>
    </details>}
  </aside>
}
