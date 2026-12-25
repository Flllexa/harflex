import { useEffect, useState, type FormEvent } from 'react'
import { CreateToggle, useCreateForm } from '../../components/CreateForm'
import { ArrowRight, ChevronRight, CirclePause, FolderOpen, GitFork, Play, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { IonPicker } from '../../components/IonPicker'
import { errorMessage, type Backend, type BackendOption, type Workflow, type WorkflowRun, type WorkflowStep } from '../../lib/backend'
import { t, useT } from '../../i18n'
import { SessionRunProgress } from '../../components/activity/RunProgressView'
import { backendLabel } from '../../lib/backendLabel'

type Props = { backend: Backend; backends: BackendOption[]; workspaceId?: string; reviewedSessions: ReadonlySet<string>; onProjects: () => void; onSettings: () => void; onOpenSession: (sessionId: string) => Promise<void> }
const blank = (): WorkflowStep => ({ name: '', prompt: '' })
function statusLabels(): Record<WorkflowRun['status'], string> {
  return { ready: t('Pronto'), running: t('Executando'), waiting_user: t('Aguardando aprovação'), paused: t('Pausado'), completed: t('Concluído'), cancelled: t('Cancelado') }
}

export function WorkflowsPage({ backend, backends, workspaceId, reviewedSessions, onProjects, onSettings, onOpenSession }: Props) {
  const t = useT()
  const [definitions, setDefinitions] = useState<Workflow[]>([])
  const [runs, setRuns] = useState<WorkflowRun[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [editingId, setEditingId] = useState<string>()
  const [name, setName] = useState('')
  const [steps, setSteps] = useState<WorkflowStep[]>([blank()])
  const [backendChoice, setBackendChoice] = useState('')
  // What is in flight, per workflow run ('save' and 'start:<id>' for the definitions): one run never holds up another.
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set())
  const busyWith = (key: string, value: boolean) => setPendingIds(current => {
    if (current.has(key) === value) return current
    const next = new Set(current)
    if (value) next.add(key); else next.delete(key)
    return next
  })
  const isPending = (key: string) => pendingIds.has(key)
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [recoveryChoices, setRecoveryChoices] = useState<Record<string, '' | 'retry' | 'skip'>>({})
  const [acknowledgedSessions, setAcknowledgedSessions] = useState<Record<string, string>>({})
  const form = useCreateForm(state === 'ready', definitions.length)
  const selectedBackend = backendChoice || backends.find(item => item.available)?.id || ''

  async function refresh() {
    if (!workspaceId) return
    setState('loading')
    try {
      const [saved, active] = await Promise.all([backend.listWorkflows(workspaceId), backend.listWorkflowRuns(workspaceId)])
      setDefinitions(saved); setRuns(active); setState('ready')
    } catch { setState('error') }
  }
  useEffect(() => { void refresh() }, [backend, workspaceId])

  function updateStep(index: number, field: keyof WorkflowStep, value: string) {
    setSteps(current => current.map((step, position) => position === index ? { ...step, [field]: value } : step))
  }
  function reset() { setEditingId(undefined); setName(''); setSteps([blank()]) }
  function edit(item: Workflow) { setEditingId(item.id); setName(item.name); setSteps(item.steps.map(step => ({ ...step }))); setError(undefined); form.setOpen(true) }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!workspaceId || isPending('save')) return
    busyWith('save', true); setError(undefined); setNotice(undefined)
    try {
      const saved = await backend.saveWorkflow({ id: editingId, workspaceId, name: name.trim(), steps: steps.map(step => ({ name: step.name.trim(), prompt: step.prompt.trim() })) })
      setDefinitions(current => [saved, ...current.filter(item => item.id !== saved.id)])
      setNotice(t('Workflow {name} salvo nesta máquina.', { name: saved.name }))
      reset(); form.setOpen(false)
    } catch (failure) { setError(errorMessage(failure)) }
    finally { busyWith('save', false) }
  }

  async function start(item: Workflow) {
    if (isPending(`start:${item.id}`) || !selectedBackend) return
    busyWith(`start:${item.id}`, true); setError(undefined); setNotice(undefined)
    try {
      const run = await backend.startWorkflow({ workflowId: item.id, backendId: selectedBackend, workspaceId })
      setRuns(current => [run, ...current]); setNotice(t('Execução criada. Inicie a primeira etapa quando estiver pronto.'))
    } catch (failure) { setError(errorMessage(failure)) }
    finally { busyWith(`start:${item.id}`, false) }
  }

  async function advance(run: WorkflowRun) {
    if (isPending(run.id)) return
    busyWith(run.id, true); setError(undefined); setNotice(undefined)
    // The step's session is recorded before the model runs; reading the runs once it exists shows its progress.
    let waiting = true
    void (async () => {
      for (let attempt = 0; attempt < 10 && waiting && workspaceId; attempt++) {
        await new Promise(resolve => window.setTimeout(resolve, 500))
        if (!waiting) return
        const found = (await backend.listWorkflowRuns(workspaceId).catch(() => [] as WorkflowRun[])).find(item => item.id === run.id)
        if (!waiting) return
        if (found?.status === 'running' && found.lastSessionId) { setRuns(current => current.map(item => item.id === found.id ? found : item)); return }
      }
    })()
    try {
      const updated = await backend.runWorkflowStep(run.id)
      setRuns(current => current.map(item => item.id === updated.id ? updated : item))
      setNotice(updated.status === 'waiting_user' ? t('Etapa aguardando sua aprovação na conversa.') : updated.status === 'completed' ? t('Workflow concluído com execução registrada.') : updated.status === 'paused' ? t('Etapa pausada. Confira o histórico antes de tentar novamente.') : t('Etapa concluída; próxima pronta.'))
    } catch (failure) { setError(errorMessage(failure)) }
    finally { waiting = false; busyWith(run.id, false) }
  }

  // Cancelling has its own key: a step that is running can always be stopped.
  async function cancel(run: WorkflowRun) {
    if (isPending(`cancel:${run.id}`)) return
    busyWith(`cancel:${run.id}`, true); setError(undefined)
    try { const updated = await backend.cancelWorkflowRun(run.id); setRuns(current => current.map(item => item.id === updated.id ? updated : item)); setNotice(t('Execução cancelada.')) }
    catch (failure) { setError(errorMessage(failure)) }
    finally { busyWith(`cancel:${run.id}`, false) }
  }

  async function recover(run: WorkflowRun) {
    const choice = recoveryChoices[run.id]
    if (isPending(run.id) || run.status !== 'paused' || !workspaceId || !run.lastSessionId || !choice || !reviewedSessions.has(`${workspaceId}:${run.lastSessionId}`) || acknowledgedSessions[run.id] !== run.lastSessionId) return
    busyWith(run.id, true); setError(undefined); setNotice(undefined)
    try {
      const updated = await backend.resumeWorkflowRun({ runId: run.id, reviewedSessionId: run.lastSessionId, choice })
      setRuns(current => current.map(item => item.id === updated.id ? updated : item))
      setNotice(choice === 'retry' ? t('Etapa pronta para uma nova execução. Execute quando decidir continuar.') : t('Etapa pulada com sua decisão registrada.'))
      setRecoveryChoices(current => ({ ...current, [run.id]: '' }))
      setAcknowledgedSessions(current => ({ ...current, [run.id]: '' }))
    } catch (failure) { setError(errorMessage(failure)) }
    finally { busyWith(run.id, false) }
  }

  return <div className="workflows-page">
    <div className="destination-heading"><div><h2>{t('Workflows locais')}</h2><p className="muted">{t('Sequências de tarefas executadas por agentes, com histórico por etapa. Valem para todos os projetos e rodam no projeto aberto.')}</p></div>{workspaceId && <div className="page-actions"><button type="button" className="touch-target secondary-button" onClick={() => void refresh()} disabled={state === 'loading'}><RefreshCw aria-hidden="true" />{t('Atualizar')}</button>{form.collapsible && <CreateToggle open={form.open} onToggle={() => { if (form.open) reset(); form.setOpen(!form.open) }} label={t('Novo workflow')} />}</div>}</div>
    {!workspaceId ? <div className="catalog-empty"><FolderOpen aria-hidden="true" /><strong>{t('Abra um projeto para criar workflows')}</strong><span className="muted">{t('As definições e execuções ficam vinculadas à pasta local.')}</span><button type="button" className="touch-target primary-button" onClick={onProjects}>{t('Abrir projetos')}</button></div> : <>
      <div className={`page-split${form.open ? ' has-inspector' : ''}`}>
      {form.open && <form ref={form.ref} className="page-inspector workflow-editor" onSubmit={save}><div className="destination-heading"><div><h3>{editingId ? t('Editar workflow') : t('Novo workflow')}</h3><p className="muted">{t('Cada execução guarda uma cópia dos passos usados.')}</p></div></div><label className="field">{t('Nome do workflow')}<input value={name} onChange={event => setName(event.target.value)} maxLength={200} required /></label>
        <div className="workflow-step-editor"><div className="destination-heading"><h3>{t('Etapas')}</h3><button type="button" className="touch-target secondary-button" onClick={() => setSteps(current => [...current, blank()])} disabled={steps.length >= 20}><Plus aria-hidden="true" />{t('Adicionar etapa')}</button></div>
          {steps.map((step, index) => <div className="workflow-step-form" key={index}><span className="workflow-step-number">{index + 1}</span><div><label className="field">{t('Nome da etapa {number}', { number: index + 1 })}<input value={step.name} onChange={event => updateStep(index, 'name', event.target.value)} maxLength={128} required /></label><label className="field">{t('Prompt da etapa {number}', { number: index + 1 })}<textarea value={step.prompt} onChange={event => updateStep(index, 'prompt', event.target.value)} rows={3} maxLength={1024 * 1024} required /></label></div>{steps.length > 1 && <button type="button" className="touch-target icon-button" aria-label={t('Remover etapa {number}', { number: index + 1 })} onClick={() => setSteps(current => current.filter((_, position) => position !== index))}><Trash2 aria-hidden="true" /></button>}</div>)}
        </div><div className="pipeline-actions">{editingId && <button type="button" className="touch-target text-button" onClick={reset}>{t('Cancelar edição')}</button>}<button type="submit" className="touch-target primary-button" disabled={isPending('save') || !name.trim() || steps.some(step => !step.name.trim() || !step.prompt.trim())}>{t('Salvar workflow')}</button></div>
      </form>}
      <div className="page-main">
      {state === 'loading' && <p className="muted" role="status">{t('Carregando workflows…')}</p>}
      {state === 'error' && <div className="inline-error" role="alert"><p>{t('Não foi possível carregar os workflows.')}</p><button type="button" className="touch-target secondary-button" onClick={() => void refresh()}>{t('Tentar novamente')}</button></div>}
      {state === 'ready' && <>
        <section className="workflow-catalog" aria-labelledby="workflow-catalog-title"><div className="destination-heading"><div><h3 id="workflow-catalog-title">{t('Definições')}</h3><p className="muted">{t('Selecione o backend antes de iniciar uma execução.')}</p></div></div><IonPicker id="workflow-backend" label={t('Backend das execuções')} value={selectedBackend} onChange={setBackendChoice} options={[{ value: '', label: t('Escolha um backend') }, ...backends.map(item => ({ value: item.id, label: backendLabel(item), disabled: !item.available }))]} />{!backends.some(item => item.available) && <button type="button" className="touch-target secondary-button" onClick={onSettings}>{t('Configurar provedor')}</button>}
          {definitions.length === 0 ? <div className="catalog-empty"><GitFork aria-hidden="true" /><strong>{t('Nenhum workflow salvo')}</strong><span className="muted">{t('Monte a primeira sequência no formulário.')}</span></div> : <ul className="page-rows workflow-definitions">{definitions.map(item => <li key={item.id}><div><strong>{item.name}</strong><ol className="workflow-chain" aria-label={`${item.steps.length} ${item.steps.length === 1 ? t('etapa') : t('etapas')}`}>{item.steps.map((step, index) => <li key={index}>{index > 0 && <ChevronRight aria-hidden="true" />}<span>{step.name}</span></li>)}</ol></div><div><button type="button" className="touch-target text-button" onClick={() => edit(item)} aria-label={t('Editar {name}', { name: item.name })}>{t('Editar')}</button><button type="button" className="touch-target secondary-button" onClick={() => void start(item)} disabled={!selectedBackend || isPending(`start:${item.id}`)} aria-label={t('Iniciar {name}', { name: item.name })}><Play aria-hidden="true" />{t('Iniciar')}</button></div></li>)}</ul>}
        </section>
        <section className="workflow-runs" aria-labelledby="workflow-runs-title">
          <h3 id="workflow-runs-title">{t('Execuções')}</h3>
          {runs.length === 0 ? <p className="muted">{t('Nenhuma execução iniciada.')}</p> : <ul className="page-rows">{runs.map(run =>
            <li key={run.id} className="workflow-run">
              <div className="workflow-run-head"><div><strong>{definitions.find(item => item.id === run.workflowId)?.name ?? t('Workflow salvo')}</strong><p className="muted">{run.currentStep < run.steps.length ? t('Etapa {current} de {total}: {name}', { current: run.currentStep + 1, total: run.steps.length, name: run.steps[run.currentStep].name }) : t('{count} etapas concluídas', { count: run.steps.length })}</p></div><span className={`status-chip${run.status === 'completed' ? ' status-ready' : run.status === 'paused' || run.status === 'waiting_user' ? ' status-unavailable' : ''}`}>{statusLabels()[run.status]}</span></div>
              <div className="workflow-run-actions">
                {run.lastSessionId && <button type="button" className={`touch-target ${run.status === 'paused' ? 'secondary-button' : 'text-button'}`} onClick={() => void onOpenSession(run.lastSessionId)}>{t('Abrir sessão da etapa')}</button>}
                {(run.status === 'ready' || run.status === 'waiting_user' || run.status === 'running') && <button type="button" className="touch-target primary-button" onClick={() => void advance(run)} disabled={isPending(run.id)}>{run.status === 'ready' ? <>{t('Executar etapa')}<ArrowRight aria-hidden="true" /></> : t('Atualizar resultado')}</button>}
                {run.status !== 'completed' && run.status !== 'cancelled' && <button type="button" className="touch-target text-button" onClick={() => void cancel(run)} disabled={isPending(`cancel:${run.id}`)}><CirclePause aria-hidden="true" />{t('Cancelar')}</button>}
              </div>
              {run.status === 'running' && run.lastSessionId && <SessionRunProgress key={run.lastSessionId} backend={backend} sessionId={run.lastSessionId} title={t('Etapa {current}', { current: run.currentStep + 1 })} />}
              {run.status === 'paused' && run.lastSessionId && <div className="workflow-recovery">
                <p className="muted">{t('Abra a sessão da etapa e confira o histórico antes de decidir. Reexecutar pode repetir efeitos já produzidos.')}</p>
                <div className="workflow-recovery-controls">
                  <IonPicker id={`workflow-recovery-${run.id}`} label={t('Decisão para a etapa pausada')} value={recoveryChoices[run.id] ?? ''}
                    onChange={next => setRecoveryChoices(current => ({ ...current, [run.id]: next as '' | 'retry' | 'skip' }))}
                    options={[{ value: '', label: t('Escolha uma ação') }, { value: 'retry', label: t('Preparar nova execução') }, { value: 'skip', label: t('Pular esta etapa') }]} />
                  <label className="workflow-review-confirmation"><input type="checkbox" checked={acknowledgedSessions[run.id] === run.lastSessionId} disabled={!workspaceId || !reviewedSessions.has(`${workspaceId}:${run.lastSessionId}`)} onChange={event => setAcknowledgedSessions(current => ({ ...current, [run.id]: event.target.checked ? run.lastSessionId : '' }))} />{t('Revisei o histórico da sessão e escolhi como continuar.')}</label>
                  <button type="button" className="touch-target primary-button" onClick={() => void recover(run)} disabled={isPending(run.id) || !recoveryChoices[run.id] || !workspaceId || !reviewedSessions.has(`${workspaceId}:${run.lastSessionId}`) || acknowledgedSessions[run.id] !== run.lastSessionId}>{t('Confirmar decisão')}</button>
                </div>
              </div>}
            </li>
          )}</ul>}
        </section>
      </>}
      </div>
      </div>
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="form-success" role="status">{notice}</p>}
  </div>
}
