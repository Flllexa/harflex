import { ListTree, Plus, RefreshCw, SlidersHorizontal, X } from 'lucide-react'
import type { Backend, Pipeline } from '../lib/backend'
import { useRecentWork, waitsForPerson, workProgress } from '../features/pipelines/RecentWork'
import { useT } from '../i18n'
import { DoneSeal, StageSeal } from './StageSeal'

/** What the Pipelines space shows beside the pane: one work, every work of the project, or who runs each stage. */
export type PipelinesView = 'work' | 'all' | 'phases'

type Props = {
  backend?: Backend
  workspaceId?: string
  current?: Pipeline
  view: PipelinesView
  drawer: boolean
  onView: (view: PipelinesView) => void
  onOpen: (pipelineId: string, workspaceId: string) => void
  onNewWork: () => void
  onClose: () => void
}

/** The project's works, always at hand: the ones under way first, then the ones that ended. */
export function PipelinesPane({ backend, workspaceId, current, view, drawer, onView, onOpen, onNewWork, onClose }: Props) {
  const t = useT()
  const { runs, state, reload } = useRecentWork(backend, workspaceId, current ? `${current.id}:${current.revision}` : '')
  const open = runs.filter(run => run.currentStage !== ''), ended = runs.filter(run => run.currentStage === '')
  const row = (run: Pipeline) => <li key={run.id}>
    <button type="button" className="touch-target pane-row" aria-current={view === 'work' && current?.id === run.id ? 'true' : undefined} onClick={() => onOpen(run.id, run.workspaceId)}>
      {run.currentStage ? <StageSeal kind={run.currentStage} size={36} /> : <DoneSeal size={36} />}
      <span className="pane-row-text"><strong>{run.title}</strong><span className={waitsForPerson(run) ? 'is-waiting' : undefined}>{workProgress(run)}</span></span>
    </button>
  </li>
  return <nav className="pane-scroll" aria-label={t('Trabalhos')}>
    <div className="pane-heading">
      <h2 className="pane-title">Pipelines</h2>
      <button type="button" className="touch-target icon-button" aria-label={t('Atualizar lista')} title={t('Atualizar lista')} disabled={state === 'loading'} onClick={reload}><RefreshCw aria-hidden="true" /></button>
      <button type="button" className="touch-target icon-button is-raised" aria-label={t('Criar trabalho')} title={t('Criar trabalho')} onClick={onNewWork}><Plus aria-hidden="true" /></button>
      {drawer && <button type="button" data-drawer-close className="touch-target icon-button" aria-label={t('Fechar navegação')} onClick={onClose}><X aria-hidden="true" /></button>}
    </div>
    <div className="subnav-items">
      <button type="button" className="touch-target pane-link" aria-current={view === 'all' ? 'page' : undefined} onClick={() => onView('all')}><ListTree aria-hidden="true" /><span>{t('Todos os trabalhos')}</span></button>
      <button type="button" className="touch-target pane-link" aria-current={view === 'phases' ? 'page' : undefined} onClick={() => onView('phases')}><SlidersHorizontal aria-hidden="true" /><span>{t('Provedor e modelo por fase')}</span></button>
    </div>
    {state === 'error' && <div className="pane-empty" role="alert"><p>{t('Não foi possível carregar os trabalhos.')}</p><button type="button" className="touch-target secondary-button" onClick={reload}>{t('Tentar novamente')}</button></div>}
    {open.length > 0 && <section className="pane-group" aria-labelledby="pane-works-open"><h3 id="pane-works-open">{t('Em andamento')}</h3><ul>{open.map(row)}</ul></section>}
    {ended.length > 0 && <section className="pane-group" aria-labelledby="pane-works-ended"><h3 id="pane-works-ended">{t('Encerrados')}</h3><ul>{ended.map(row)}</ul></section>}
    {state === 'ready' && runs.length === 0 && <p className="pane-empty">{workspaceId ? t('Nenhum trabalho neste projeto ainda.') : t('Abra um projeto para ver os trabalhos dele.')}</p>}
  </nav>
}
