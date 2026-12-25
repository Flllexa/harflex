import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Activity, Menu, Moon, PanelRightClose, PanelRightOpen, Plus, RefreshCw, SquareTerminal, Sun } from 'lucide-react'
import { TerminalPanel } from '../features/terminal/TerminalPanel'
import { spaceOf, type Destination, type Space, type SpaceName } from './navigation'
import { Rail } from './Rail'
import { SubNav } from './SubNav'
import { ChatsPane } from './ChatsPane'
import { PipelinesPane, type PipelinesView } from './PipelinesPane'
import { ProjectsPane } from './ProjectsPane'
import { ProjectCard } from './ProjectCard'
import { ModeSwitch } from './ModeSwitch'
import { StageSeal } from './StageSeal'
import { UpdateButton } from './UpdateButton'
import { PipelineBar, stageProgress } from './PipelineBar'
import { useStageActivity } from '../features/pipelines/useStageActivity'
import { useCoderStatus } from '../features/pipelines/CoderTalk'
import { isDesignStage, stageNames } from '../lib/pipelineStages'
import { ActivityPanel } from './ActivityPanel'
import { maxSidePanelWidth, minSidePanelWidth, useSidePanelWidth } from './sidePanelWidth'
import { WorkArea } from './WorkArea'
import { Workbench, type HistoryOpenRequest, type ProjectOpenRequest, type WorkbenchContext } from '../features/workbench/Workbench'
import type { AgentEvent, Backend, Pipeline, PipelineStage } from '../lib/backend'
import { readAppMode, writeAppMode, type AppMode } from '../state/appMode'
import { useTheme } from '../state/theme'
import { useT } from '../i18n'
import { useChatWatchers } from './activity/useChatWatchers'

export type AppShellProps = { initialActivityOpen?: boolean; workState?: 'empty' | 'loading'; backend?: Backend; /** Reopen the most recently used project at startup (default). */ restoreProject?: boolean }
const desktopQuery = '(min-width: 1024px)'
const wideQuery = '(min-width: 768px)'
// Room for the panel, a list and the work side by side; with less, the panel waits to be asked for.
const roomyQuery = '(min-width: 1280px)'
const roomy = () => window.matchMedia?.(roomyQuery).matches ?? true

export function AppShell({ initialActivityOpen, workState = 'empty', backend, restoreProject = true }: AppShellProps) {
  const t = useT()
  const [desktop, setDesktop] = useState(() => window.matchMedia?.(desktopQuery).matches ?? true)
  const [wide, setWide] = useState(() => window.matchMedia?.(wideQuery).matches ?? true)
  const [viewMode, setViewMode] = useState<AppMode>(() => readAppMode())
  // The panel accompanies the conversation and the pipelines; the other pages open without it, and keep it if asked.
  const [workPanelOpen, setWorkPanelOpen] = useState(initialActivityOpen ?? (roomy() && viewMode === 'professional'))
  const [pagePanelOpen, setPagePanelOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selected, setSelected] = useState<Destination>('Conversas')
  const works = selected === 'Conversas' || selected === 'Pipelines'
  const activityOpen = works ? workPanelOpen : pagePanelOpen
  const setActivityOpen = works ? setWorkPanelOpen : setPagePanelOpen
  const professionalDestination = useRef<Destination>('Conversas')
  // Each space opens where the person left it.
  const lastInSpace = useRef(new Map<SpaceName, Destination>())
  const [pipelinesView, setPipelinesView] = useState<PipelinesView>('work')
  const [pipelinesCommand, setPipelinesCommand] = useState<{ id: number; kind: 'refresh' }>()
  const [projectsRevision, setProjectsRevision] = useState(0)
  const [newWorkRequest, setNewWorkRequest] = useState(0)
  const [newWorkAsChat, setNewWorkAsChat] = useState(false)
  const [activityEvents, setActivityEvents] = useState<AgentEvent[]>([])
  const [currentPipeline, setCurrentPipeline] = useState<Pipeline>()
  const [stageViewRequest,setStageViewRequest] = useState<{requestId:number;pipelineId:string;workspaceId:string;stage?:PipelineStage}>()
  // What the Pipelines page is showing, which can move on its own (Code approved opens QA); the bar marks it.
  const [shownStage, setShownStage] = useState<PipelineStage>()
  const stageViewSequence = useRef(0)
  const stageActivity = useStageActivity(backend, currentPipeline)
  const coderStatus = useCoderStatus(backend, currentPipeline, `${stageActivity?.sessionId ?? ''}:${stageActivity?.status ?? ''}`)
  const preparingDocuments = selected === 'Pipelines' && currentPipeline?.preparationExperience === 'conversational' && isDesignStage(currentPipeline.currentStage)
  const [newChatPrompt, setNewChatPrompt] = useState('')
  const [workbenchContext, setWorkbenchContext] = useState<WorkbenchContext>({ busy: false, loadingHistory: false, hasDraft: false, historyHasUserMessage: false, readOnly: false, recoveryPrompt: '' })
  // The watchers chat agents left in this project, in the side panel.
  const watchers = useChatWatchers(backend, workbenchContext.workspace?.id)
  const [historyRequest, setHistoryRequest] = useState<HistoryOpenRequest>()
  const [projectRequest, setProjectRequest] = useState<ProjectOpenRequest>()
  // The side panel shows the activity or the project's terminal; the shell opens the first time the terminal is shown.
  const [sidePanel, setSidePanel] = useState<'activity' | 'terminal'>('activity')
  const [terminalUsed, setTerminalUsed] = useState(false)
  const panelWidth = useSidePanelWidth()
  const [theme, toggleTheme] = useTheme()

  const historyRequestSequence = useRef(0)
  const activityTrigger = useRef<HTMLButtonElement>(null)
  const sidebarTrigger = useRef<HTMLButtonElement>(null)
  const activityContainer = useRef<HTMLDivElement>(null)
  const sidebarContainer = useRef<HTMLDivElement>(null)
  const background = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<HTMLButtonElement | null>(null)
  const followTrigger = useRef(false)
  const overlayOpen = sidebarOpen || (!desktop && activityOpen)

  // What a page asks to bring into view stops below the header that stays on top of it, however tall that is now.
  useLayoutEffect(() => {
    const workspace = background.current, header = workspace?.querySelector<HTMLElement>('.shell-header')
    if (!workspace || !header) return
    const measure = () => {
      // Narrow, the header has no box of its own: only its first row stays on top.
      const kept = getComputedStyle(header).display === 'contents' ? header.querySelector('.area-header') : getComputedStyle(header).position === 'static' ? null : header
      workspace.style.setProperty('--shell-header-size', `${kept?.getBoundingClientRect().height ?? 0}px`)
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    observer?.observe(header)
    for (const row of header.children) observer?.observe(row)
    window.addEventListener('resize', measure)
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); workspace.style.removeProperty('--shell-header-size') }
  }, [viewMode, selected, pipelinesView, currentPipeline?.id, desktop, wide])

  const previousMode = useRef(viewMode)
  useLayoutEffect(() => {
    if (previousMode.current !== viewMode) background.current?.querySelector<HTMLElement>('#work-area')?.scrollIntoView?.({ block: 'start', behavior: 'auto' })
    previousMode.current = viewMode
  }, [viewMode])

  // On a wide window the panel opens beside the work; on a narrow one it would cover it, so it stays closed there.
  function showActivity() { setSidePanel('activity'); if (desktop) setActivityOpen(true) }
  // A service the local test started, or the project's shell: the Terminal panel opens on that tab.
  const [focusTerminal, setFocusTerminal] = useState<{ id?: string; request: number }>({ request: 0 })
  function showTerminal(terminalId?: string) { setSidePanel('terminal'); setTerminalUsed(true); setActivityOpen(true); setFocusTerminal(current => ({ id: terminalId, request: current.request + 1 })) }
  function closeActivity() { restoreFocus.current = activityTrigger.current; setActivityOpen(false) }
  function closeSidebar() { restoreFocus.current = sidebarTrigger.current; setSidebarOpen(false) }
  const changeMode = useCallback((next: AppMode) => {
    if (next === viewMode || workbenchContext.startingSession || workbenchContext.loadingHistory) return
    if (sidebarOpen) restoreFocus.current = sidebarTrigger.current
    setViewMode(next)
    setSidebarOpen(false)
    if (next === 'casual') {
      professionalDestination.current = selected
      setSelected('Conversas')
      setWorkPanelOpen(false)
    } else {
      setSelected(professionalDestination.current)
      if (desktop) setWorkPanelOpen(preparingDocuments ? false : initialActivityOpen ?? roomy())
    }
  }, [viewMode, selected, desktop, initialActivityOpen, sidebarOpen, preparingDocuments, workbenchContext.startingSession, workbenchContext.loadingHistory])
  const reportWorkbenchContext = useCallback((next: WorkbenchContext) => {
    setWorkbenchContext(current => current.workspace?.id === next.workspace?.id
      && current.workspace?.path === next.workspace?.path
      && current.session?.id === next.session?.id
      && current.session?.status === next.session?.status
      && current.session?.resumable === next.session?.resumable
      && current.session?.updatedAt === next.session?.updatedAt
      && current.busy === next.busy
      && current.running === next.running
      && current.startingSession === next.startingSession
      && current.loadingHistory === next.loadingHistory
      && current.hasDraft === next.hasDraft
      && current.historyHasUserMessage === next.historyHasUserMessage
      && current.readOnly === next.readOnly
      && current.recoveryPrompt === next.recoveryPrompt ? current : next)
  }, [])

  useEffect(() => { writeAppMode(viewMode) }, [viewMode])
  useEffect(() => { if (preparingDocuments) setWorkPanelOpen(false) }, [preparingDocuments])

  // A work item opens on the Pipelines screen at its own stage.
  function openPipeline(pipelineId: string, workspaceId: string) {
    if (workbenchContext.startingSession) return
    setStageViewRequest({ requestId: ++stageViewSequence.current, pipelineId, workspaceId })
    setPipelinesView('work')
    setSelected('Pipelines')
    if (sidebarOpen) closeSidebar()
  }
  function openHistorySession(sessionId: string, workspaceId: string, workspacePath?: string) {
    setHistoryRequest({ requestId: String(++historyRequestSequence.current), sessionId, workspaceId, workspacePath })
    setSelected('Conversas')
    if (sidebarOpen) closeSidebar()
  }

  function openProjectFromSidebar(path: string) {
    setProjectRequest({ requestId: String(++historyRequestSequence.current), path })
    setSelected('Conversas')
    if (sidebarOpen) closeSidebar()
  }

  // New work opens the pipeline's first stage; a new chat opens the conversation, in either mode.
  function startNewChat(recoveryPrompt?: string, asChat = viewMode === 'casual') {
    if (workbenchContext.startingSession) return
    if (backend) {
      setNewChatPrompt(recoveryPrompt ?? '')
      setNewWorkAsChat(asChat)
      setNewWorkRequest(current => current + 1)
    }
    else setSelected('Conversas')
    if (sidebarOpen) closeSidebar()
  }

  // A work begins in the list of works, where its request is written.
  function newWork() { setPipelinesView('all'); startNewChat() }

  function selectDestination(name: Destination) {
    if (workbenchContext.startingSession) return
    lastInSpace.current.set(spaceOf(name).space, name)
    setSelected(name)
    if (sidebarOpen) closeSidebar()
  }
  function selectSpace(space: Space) { selectDestination(lastInSpace.current.get(space.space) ?? space.items[0][0]) }

  // A new destination starts at its top, whichever element scrolled the previous one.
  useEffect(() => {
    document.getElementById('work-area')?.scrollTo?.({ top: 0 })
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0
  }, [selected])

  useEffect(() => {
    const query = window.matchMedia?.(desktopQuery)
    if (!query) return
    const update = () => {
      if (!query.matches && activityContainer.current?.contains(document.activeElement)) {
        restoreFocus.current = activityTrigger.current
      }
      setDesktop(query.matches)
      setSidebarOpen(false)
      if (!query.matches) { setWorkPanelOpen(false); setPagePanelOpen(false) }
    }
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [viewMode])

  // The panel's button lives on the rail or on the first row of the work, by the window's width: the focus moves with it.
  useLayoutEffect(() => { if (followTrigger.current) { followTrigger.current = false; activityTrigger.current?.focus() } }, [wide])
  useEffect(() => {
    const query = window.matchMedia?.(wideQuery)
    if (!query) return
    const update = () => {
      if (activityTrigger.current && (document.activeElement === activityTrigger.current || restoreFocus.current === activityTrigger.current)) followTrigger.current = true
      setWide(query.matches)
      if (query.matches && sidebarOpen) {
        restoreFocus.current = activityTrigger.current
        setSidebarOpen(false)
      }
    }
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [sidebarOpen])

  useEffect(() => {
    const panel = sidebarOpen ? sidebarContainer.current : activityContainer.current
    if (background.current) background.current.inert = overlayOpen
    if (rail.current) rail.current.inert = overlayOpen
    if (sidebarContainer.current) sidebarContainer.current.inert = overlayOpen && !sidebarOpen
    if (!overlayOpen && restoreFocus.current) {
      const target = restoreFocus.current.isConnected ? restoreFocus.current : activityTrigger.current
      target?.focus()
      // Already hidden by the new width: its next place takes the focus.
      if (target && document.activeElement !== target) followTrigger.current = true
      restoreFocus.current = null
    }
    // A list opens on its close button, not on the search: a phone would raise the keyboard over it.
    if (overlayOpen) (panel?.querySelector<HTMLElement>('[data-drawer-close]') ?? panel?.querySelector<HTMLElement>('button, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))?.focus()
    const keydown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (sidebarOpen) closeSidebar()
        else if (activityOpen) closeActivity()
      }
      if (event.key !== 'Tab' || !overlayOpen || !panel) return
      const controls = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(element => element.getClientRects().length > 0)
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); if (background.current) background.current.inert = false; if (rail.current) rail.current.inert = false }
  }, [activityOpen, sidebarOpen, overlayOpen])

  const professional = viewMode === 'professional'
  const space = spaceOf(selected)
  // What stands beside the work: the chats (always in Casual), the project's works, the folders, or the pages of a space.
  const pane = !professional || space.space === 'Conversas' ? 'chats' : space.space === 'Pipelines' ? 'works' : space.space === 'Projetos' ? 'projects' : 'pages'
  // A list needs room of its own; without it, it opens over the work. The pages of a space become a row above theirs.
  const paneDocked = pane === 'pages' || desktop || !professional && wide
  const busySwitching = !!workbenchContext.loadingHistory || !!workbenchContext.startingSession
  const controls = <>
    <UpdateButton backend={backend} />
    <button ref={activityTrigger} type="button" className="touch-target icon-button side-panel-toggle" aria-label={t('Painel lateral')} title={activityOpen ? t('Fechar painel lateral') : t('Abrir painel lateral (atividade e terminal)')} aria-expanded={activityOpen} aria-controls="side-panel" onClick={() => { if (activityOpen) closeActivity(); else setActivityOpen(true) }}>{activityOpen ? <PanelRightClose aria-hidden="true" /> : <PanelRightOpen aria-hidden="true" />}</button>
    <button type="button" className="touch-target icon-button theme-toggle" aria-label={theme === 'dark' ? t('Mudar para o tema claro') : t('Mudar para o tema escuro')} title={theme === 'dark' ? t('Tema claro') : t('Tema escuro')} onClick={toggleTheme}>{theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button>
  </>
  const modeSwitch = <ModeSwitch mode={viewMode} loading={workbenchContext.loadingHistory} disabled={workbenchContext.startingSession} onChange={changeMode} />
  const drawerName = pane === 'chats' ? t('Histórico de conversas') : t('Navegação')
  const progress = currentPipeline?.currentStage ? stageProgress(currentPipeline.currentStage, stageNames[currentPipeline.currentStage], stageActivity, coderStatus) : undefined
  const waitingWork = currentPipeline?.currentStage && (progress?.tone === 'ready' || currentPipeline.stageStatus[currentPipeline.currentStage] === 'waiting_user') ? t('{title} espera por você', { title: currentPipeline.title }) : undefined
  function viewStage(stage: PipelineStage) {
    if (workbenchContext.startingSession || !currentPipeline) return
    setStageViewRequest({ requestId: ++stageViewSequence.current, pipelineId: currentPipeline.id, workspaceId: currentPipeline.workspaceId, stage })
    setPipelinesView('work')
    setSelected('Pipelines')
  }
  const showsStages = professional && (selected === 'Pipelines' ? pipelinesView === 'work' : selected === 'Conversas' && !!currentPipeline)
  const chrome = {
    leading: paneDocked ? undefined : <button ref={sidebarTrigger} type="button" className="touch-target icon-button sidebar-toggle" aria-label={pane === 'chats' ? t('Abrir histórico de chats') : t('Abrir navegação')} aria-expanded={sidebarOpen} aria-controls="sidebar" onClick={() => { setActivityOpen(false); setSidebarOpen(true) }}><Menu aria-hidden="true" /></button>,
    stages: showsStages ? <PipelineBar compact={selected === 'Conversas'} actions={<><button type="button" className="touch-target icon-button" aria-label={t('Atualizar')} title={t('Atualizar')} onClick={() => setPipelinesCommand(current => ({ id: (current?.id ?? 0) + 1, kind: 'refresh' }))}><RefreshCw aria-hidden="true" /></button><button type="button" className="touch-target secondary-button" onClick={newWork}><Plus aria-hidden="true" />{t('Novo pipeline')}</button></>} pipeline={currentPipeline} activity={stageActivity} coder={coderStatus} viewStage={selected === 'Pipelines' && shownStage ? shownStage : stageViewRequest?.pipelineId === currentPipeline?.id ? stageViewRequest?.stage : undefined} onViewStage={viewStage} />
      : !professional && (workbenchContext.session || workbenchContext.loadingHistory) && workbenchContext.session?.purpose !== 'preparation' && currentPipeline?.currentStage ? <button type="button" className="touch-target casual-pipeline-link" onClick={() => setSelected('Pipelines')} disabled={busySwitching} aria-label={t('Abrir pipeline {title}, fase {stage}', { title: currentPipeline.title, stage: stageNames[currentPipeline.currentStage] })} title={workbenchContext.loadingHistory ? t('Aguarde o carregamento da conversa') : undefined}><StageSeal kind={currentPipeline.currentStage} size={20} /><span>{t('Ver no pipeline')}</span></button> : undefined,
    stageStatus: progress ? { text: `${stageNames[currentPipeline!.currentStage as PipelineStage]} · ${progress.text}`, waiting: progress.tone === 'ready' } : undefined,
    toolbar: professional && desktop ? undefined : <>{!desktop && (professional || !wide) && modeSwitch}{(!professional || !wide) && controls}</>,
  }

  return <div className={`app-shell mode-${viewMode} pane-${pane}${paneDocked ? ' is-pane-docked' : ''}${activityOpen && desktop ? ' has-activity' : ''}${panelWidth.dragging ? ' is-resizing-panel' : ''}`} style={{ '--side-panel-width': `${panelWidth.width}px` } as CSSProperties}>
    <a className="skip-link touch-target" href="#work-area">{t('Ir para o trabalho')}</a>
    {overlayOpen && <div className="drawer-scrim" aria-hidden="true" />}
    {/* The top 50px belong to the window: dragging it, and macOS's own buttons. Nothing here takes a click. */}
    <div className="window-strip" aria-hidden="true"><span className="brand-word">Harflex</span>{workbenchContext.workspace && <span className="window-strip-project">{workbenchContext.workspace.path.split(/[\\/]/).filter(Boolean).pop()}</span>}</div>
    {professional && <div ref={rail} className="rail-slot"><Rail current={space.space} onSelect={selectSpace} onNewWork={newWork} attention={waitingWork ? { Pipelines: waitingWork } : undefined} actions={wide ? controls : undefined} /></div>}
    <div ref={sidebarContainer} id="sidebar" className={`sidebar${sidebarOpen ? ' is-open' : ''}`} role={sidebarOpen ? 'dialog' : undefined} aria-modal={sidebarOpen || undefined} aria-label={sidebarOpen ? drawerName : undefined}>
      {pane === 'chats' ? <ChatsPane backend={backend} workspace={workbenchContext.workspace} activeSessionId={workbenchContext.session?.id} activeSessionUpdatedAt={workbenchContext.session?.updatedAt} historyHasUserMessage={workbenchContext.historyHasUserMessage} recoveryPrompt={workbenchContext.recoveryPrompt} selected={selected} busy={!!workbenchContext.startingSession} loadingHistory={workbenchContext.loadingHistory} mobileOpen={sidebarOpen} tools={!professional} onOpenSession={openHistorySession} pipelineRevision={currentPipeline ? `${currentPipeline.id}:${currentPipeline.revision}` : ''} onOpenProject={openProjectFromSidebar} onSelectDestination={selectDestination} onNewChat={prompt => startNewChat(prompt, true)} onProjects={() => selectDestination('Projetos')} onClose={closeSidebar} />
        : pane === 'works' ? <PipelinesPane backend={backend} workspaceId={workbenchContext.workspace?.id} current={currentPipeline} view={pipelinesView} drawer={sidebarOpen} onView={view => { setPipelinesView(view); if (sidebarOpen) closeSidebar() }} onOpen={openPipeline} onNewWork={newWork} onClose={closeSidebar} />
          : pane === 'projects' ? <ProjectsPane revision={projectsRevision} backend={backend} currentId={workbenchContext.workspace?.id} drawer={sidebarOpen} onOpen={openProjectFromSidebar} onAdd={() => selectDestination('Projetos')} onClose={closeSidebar} />
            : <SubNav space={space} selected={selected} onSelect={selectDestination} />}
      <div className="pane-footer">
        {(desktop || !professional && wide) && modeSwitch}
        <ProjectCard workspace={workbenchContext.workspace} disabled={workbenchContext.loadingHistory} onProjects={() => selectDestination('Projetos')} />
      </div>
    </div>
    <div className="workspace" ref={background}>
      {backend ? <Workbench backend={backend} chrome={chrome} pipelinesView={professional ? pipelinesView : undefined} onPipelinesView={setPipelinesView} pipelinesCommand={pipelinesCommand} onProjectsChanged={() => setProjectsRevision(current => current + 1)} restoreProject={restoreProject} selected={selected} newWorkRequest={newWorkRequest} newWorkAsChat={newWorkAsChat} newChatPrompt={newChatPrompt} viewMode={viewMode} historyOpenRequest={historyRequest} projectOpenRequest={projectRequest} stageViewRequest={stageViewRequest} onNavigate={selectDestination} onActivity={setActivityEvents} onPipeline={setCurrentPipeline} onShownStage={setShownStage} onOpenPipeline={openPipeline} onRequestMode={changeMode} onShowActivity={showActivity} onShowWatchers={() => { setSidePanel('activity'); setActivityOpen(true) }} onShowTerminal={showTerminal} onContextChange={reportWorkbenchContext} /> : <WorkArea selected={selected} workState={workState} chrome={chrome} />}
    </div>
    {activityOpen && <div ref={activityContainer} className={`activity-container${!desktop ? ' is-overlay' : ''}`} role={!desktop ? 'dialog' : undefined} aria-modal={!desktop || undefined} aria-labelledby={!desktop ? 'activity-title' : undefined}>
      {desktop && <div className="side-panel-resizer" role="separator" aria-orientation="vertical" aria-label={t('Redimensionar painel lateral')} aria-controls="side-panel" tabIndex={0}
        aria-valuenow={panelWidth.width} aria-valuemin={minSidePanelWidth} aria-valuemax={maxSidePanelWidth()} title={t('Arraste para redimensionar · duplo clique volta ao tamanho padrão')}
        onPointerDown={panelWidth.onPointerDown} onKeyDown={panelWidth.onKeyDown} onDoubleClick={panelWidth.reset} />}
      <div id="side-panel" className="side-panel">
        <div className="side-panel-tabs" role="tablist" aria-label={t('Painel lateral')}>
          <button type="button" role="tab" className="side-panel-tab" aria-selected={sidePanel === 'activity'} onClick={() => setSidePanel('activity')}><Activity aria-hidden="true" />{t('Atividade')}</button>
          <button type="button" role="tab" className="side-panel-tab" aria-selected={sidePanel === 'terminal'} onClick={() => { setSidePanel('terminal'); setTerminalUsed(true) }}><SquareTerminal aria-hidden="true" />Terminal</button>
        </div>
        <div className="side-panel-body">
          <div className="side-panel-activity" hidden={sidePanel !== 'activity'}><ActivityPanel watchers={watchers.items} watcherNow={watchers.now} onStopWatcher={id => void watchers.stop(id)} onOpenWatcher={item => openHistorySession(item.sessionId, workbenchContext.workspace?.id ?? '')} onClose={closeActivity} events={activityEvents} busy={workbenchContext.busy} running={workbenchContext.running} focusedId={workbenchContext.session?.id} onStop={workbenchContext.stop} onOpenRunning={item => item.role ? openPipeline(item.pipelineId, item.session.workspaceId) : openHistorySession(item.session.id, item.session.workspaceId)} /></div>
          {backend && terminalUsed && <TerminalPanel backend={backend} workspace={workbenchContext.workspace} onClose={closeActivity} visible={sidePanel === 'terminal'} focusTerminalId={focusTerminal.id} focusRequest={focusTerminal.request} />}
        </div>
      </div>
    </div>}
  </div>
}
