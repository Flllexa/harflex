import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Destination } from './navigation'
import { DoneSeal, StageSeal, type SealKind } from './StageSeal'
import { useT } from '../i18n'

const tabs = ['Conversa', 'Artefatos', 'Métricas'] as const
const emptyCopy = ['Nenhuma conversa iniciada', 'Nenhum artefato', 'Nenhuma métrica']

/** What the conversation on screen is: the stage or agent it belongs to, its title and how it stands. */
export type AreaHeading = { kind: SealKind | 'done'; title: string; status: string; waiting?: boolean }
/** What the shell puts around the work: the way to the list on narrow windows, the stages and the window's controls. */
export type AreaChrome = { leading?: ReactNode; toolbar?: ReactNode; stages?: ReactNode; /** What the stage's own run is doing, in place of the saved status. */ stageStatus?: { text: string; waiting: boolean } }

export type WorkAreaProps = {
  selected: Destination
  workState: 'empty' | 'loading'
  compact?:boolean
  /** Real content from the workbench; omitted in the static interface preview. */
  project?: { name: string; detail: string }
  panels?: [ReactNode, ReactNode, ReactNode]
  projectContent?: ReactNode
  settingsContent?: ReactNode
  logsContent?: ReactNode
  repositoryContent?: ReactNode
  worktreesContent?: ReactNode
  /** Shown under the project name in every destination (the task's worktree control). */
  projectExtra?: ReactNode
  /** A running or finished piece of work worth keeping in view; shown even where the project header is hidden. */
  projectNotice?: ReactNode
  pipelineContent?: ReactNode
  agentsContent?: ReactNode
  workflowsContent?: ReactNode
  schedulesContent?: ReactNode
  skillsContent?: ReactNode
  mcpContent?: ReactNode
  diagnosticsContent?: ReactNode
  executionContent?: ReactNode
  knowledgeContent?: ReactNode
  memoryContent?: ReactNode
  vaultContent?: ReactNode
  channelsContent?: ReactNode
  footer?: [string, string]
  heading?: AreaHeading
  chrome?: AreaChrome
}

const exampleProject = { name: 'api-faturas', detail: 'Projeto de exemplo' }

/** Keeps the end of a long absolute path, where the project's own folders are. */
export function shortPath(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean)
  if (!/[\\/]/.test(path) || parts.length <= 4) return path
  return `…/${parts.slice(-3).join('/')}`
}

export function WorkArea({ selected, workState, compact=false, project = exampleProject, panels, projectContent, settingsContent, logsContent, repositoryContent, worktreesContent, projectExtra, projectNotice, pipelineContent, agentsContent, workflowsContent, schedulesContent, skillsContent, mcpContent, diagnosticsContent, executionContent, knowledgeContent, memoryContent, vaultContent, channelsContent, footer = ['Prévia local', 'Nenhuma execução ativa'], heading, chrome = {} }: WorkAreaProps) {
  const t = useT()
  const detail = project === exampleProject ? t(exampleProject.detail) : project.detail
  const [activeTab, setActiveTab] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  // Moving to another destination fades the area in. It animates the element in place, never remounting it, so open
  // popovers and the state of the page are left alone; only opacity changes, so nothing is measured mid-move.
  const area = useRef<HTMLElement>(null)
  const shownDestination = useRef(selected)
  useEffect(() => {
    if (shownDestination.current === selected) return
    shownDestination.current = selected
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    area.current?.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
  }, [selected])
  const destinationContent: Partial<Record<Destination, ReactNode>> = {
    Projetos: projectContent, Configurações: settingsContent, Logs: logsContent,
    Repositórios: repositoryContent, Worktrees: worktreesContent, Pipelines: pipelineContent, Agentes: agentsContent,
    Workflows: workflowsContent, Skills: skillsContent, 'MCP Servers': mcpContent,
    Diagnóstico: diagnosticsContent, 'Custos e execução': executionContent,
    Conhecimento: knowledgeContent,
    Memória: memoryContent,
    Vault: vaultContent,
    Agendamentos: schedulesContent,
    Canais: channelsContent,
  }
  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>) {
    let next: number
    if (event.key === 'ArrowRight') next = (activeTab + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (activeTab + tabs.length - 1) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    setActiveTab(next)
    tabRefs.current[next]?.focus()
  }
  const talking = selected === 'Conversas'
  const shown: AreaHeading = heading ?? { kind: 'agent', title: project.name, status: shortPath(detail) }
  // The worktree matters where the project's files are at stake; the other pages keep to their own subject.
  const showsWorktree = ['Conversas', 'Pipelines', 'Projetos', 'Repositórios', 'Worktrees'].includes(selected)
  return <main ref={area} id="work-area" className={`work-area${talking ? ' is-conversation' : ''}`} aria-label={t('Área de trabalho')} tabIndex={-1}>
    <h1 id="project-title" className="visually-hidden">{compact ? t('Conversa no projeto {name}', { name: project.name }) : project.name}</h1>
    {(talking || chrome.leading || chrome.toolbar || selected === 'Pipelines' && chrome.stages) && <div className="shell-header">
      {(talking || chrome.leading || chrome.toolbar) && <header className="area-header">
        {chrome.leading}
        {talking ? <div className="area-heading">{shown.kind === 'done' ? <DoneSeal size={34} /> : <StageSeal kind={shown.kind} size={34} />}
          <div className="area-heading-text"><strong title={shown.title}>{shown.title}</strong><span className={shown.waiting ? 'is-waiting' : undefined} title={shown.status}>{shown.status}</span></div></div>
          : <span className="toolbar-title">{t(selected)}</span>}
        {talking && chrome.stages}
        {talking && !compact && <div className="workspace-tabs" role="tablist" aria-label={t('Visualização do trabalho')}>
          {tabs.map((tab, index) => <button key={tab} id={`tab-${index}`} ref={element => { tabRefs.current[index] = element }} className="workspace-tab" role="tab" aria-selected={activeTab === index} aria-controls="work-panel" tabIndex={activeTab === index ? 0 : -1} onClick={() => setActiveTab(index)} onKeyDown={navigateTabs}>{t(tab)}</button>)}
        </div>}
        {chrome.toolbar && <div className="area-toolbar">{chrome.toolbar}</div>}
      </header>}
      {!talking && chrome.stages}
    </div>}
    {!compact && showsWorktree && projectExtra}
    {projectNotice && <div className="project-notice">{projectNotice}</div>}
    {talking ? <>
      <section id="work-panel" className={`work-panel${panels ? ' has-content' : ''}`} role={compact ? undefined : 'tabpanel'} aria-label={compact ? t('Conversa') : undefined} aria-labelledby={compact ? undefined : `tab-${activeTab}`} tabIndex={0} aria-busy={workState === 'loading'}>
        {panels && workState !== 'loading' ? panels[compact ? 0 : activeTab] : workState === 'loading' ? <div className="empty-state" role="status"><p>{t('Carregando área de trabalho')}</p><div className="loading-line" aria-hidden="true" /></div> : <div className="empty-state"><p>{t(emptyCopy[activeTab])}</p><span className="muted">{activeTab === 0 ? t('O trabalho começa com uma conversa.') : activeTab === 1 ? t('Documentos e evidências aparecerão aqui.') : t('Os dados aparecerão após uma execução.')}</span></div>}
      </section>
    </> : destinationContent[selected] ? selected === 'Pipelines' ? pipelineContent : <div className="page-frame">{destinationContent[selected]}</div> : <section className="destination-failure" role="alert" aria-label={t(selected)}><h2>{t('Falha ao abrir {name}', { name: t(selected) })}</h2><p className="muted">{t('Esta área não foi carregada. Reinicie o aplicativo e tente novamente.')}</p></section>}
    <footer className="workspace-footer"><span>{t(footer[0])}</span><span>{t(footer[1])}</span></footer>
  </main>
}
