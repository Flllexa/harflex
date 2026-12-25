import { useLayoutEffect, useRef, type FormEvent, type ReactNode, type RefObject } from 'react'
import { ArrowRight, Compass, Layers, Search, Settings2 } from 'lucide-react'
import type { BackendOption, ModelCatalogResult } from '../../lib/backend'
import { ChatComposer } from '../../components/ChatComposer'
import { StageSeal } from '../../components/StageSeal'
import { stageOrder } from '../../lib/pipelineStages'
import { ChatModelBar } from './ChatModelBar'
import { useT } from '../../i18n'
import './casualStart.css'

type Props = {
  firstPrompt: string
  onFirstPrompt: (value: string) => void
  onSubmit: (event: FormEvent) => void
  backends: BackendOption[]
  selectedBackend: string
  onBackend: (value: string) => void
  apiModelName: string
  catalog?: ModelCatalogResult
  modelId: string
  onModel: (value: string) => void
  effort: string
  onEffort: (value: string) => void
  catalogLoading: boolean
  catalogError: string
  onQueryModels: () => void
  settingsStatus: 'loading' | 'ready' | 'error'
  pending: boolean
  canStart: boolean
  onConfigure: () => void
  providerTrigger: RefObject<HTMLButtonElement>
  onStartSDD: () => void
  projectName?: string
  /** The project's permission control, in the same place as in a conversation. */
  permissionControl?: ReactNode
  /** What went wrong starting or opening a chat. */
  error?: string
  /** The chat's project, beside the permission control. */
  projectControl?: ReactNode
}

const composerMaxHeight = 200

// Starting points that fill the box (nothing is sent until the person presses Enviar).
const suggestions = [
  { Icon: Compass, title: 'Entender o projeto', prompt: 'Resuma o que este projeto faz, como está organizado e por onde começar a ler o código.' },
  { Icon: Layers, title: 'Tecnologias e serviços', prompt: 'Quais tecnologias, domínios e serviços este projeto usa, e como eles se conectam?' },
  { Icon: Search, title: 'Encontrar no código', prompt: 'Onde fica no código a parte responsável por ' },
] as const

/** A new Casual chat, drawn like the conversation it becomes: a centered welcome and the same message card. */
export function CasualStartPanel({ firstPrompt, onFirstPrompt, onSubmit, backends, selectedBackend, onBackend, apiModelName, catalog, modelId, onModel, effort, onEffort, catalogLoading, catalogError, onQueryModels, settingsStatus, pending, canStart, onConfigure, providerTrigger, onStartSDD, projectName, permissionControl, error, projectControl }: Props) {
  const t = useT()
  const composer = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const element = composer.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, composerMaxHeight)}px`
  }, [firstPrompt])
  const option = backends.find(item => item.id === selectedBackend)
  const listed = catalog?.complete && catalog.status === 'complete' && catalog.backendId === selectedBackend ? catalog.models.filter(item => item.backendId === selectedBackend && item.source === catalog.source) : []
  const model = listed.find(item => item.id === modelId)
  function suggest(prompt: string) {
    const text = t(prompt)
    onFirstPrompt(text)
    requestAnimationFrame(() => { const element = composer.current; if (element) { element.focus(); element.setSelectionRange(text.length, text.length) } })
  }

  return <section className="conversation conversation-casual casual-start" aria-labelledby="casual-start-title">
    <h2 id="casual-start-title" className="visually-hidden">{t('Novo chat')}</h2>

    <div className="casual-welcome">
      <h3>{projectName ? <>{t('O que vamos fazer em')} <span className="casual-welcome-project">{projectName}</span>?</> : t('O que vamos fazer?')}</h3>
      <p className="muted">{t('Pergunte sobre o projeto, peça uma mudança ou comece um trabalho completo de SDD.')}</p>
      <ChatComposer id="casual-start-input" label={t('Mensagem inicial')} value={firstPrompt} onChange={onFirstPrompt} maxLength={20000} disabled={pending} inputRef={composer}
        canSend={canStart && !pending && !!firstPrompt.trim()} onSend={() => onSubmit({ preventDefault() {} } as FormEvent)} sendLabel={pending ? t('Iniciando…') : t('Enviar')}
        footerEnd={permissionControl} footerStart={<>
          <ChatModelBar backends={backends} backendId={selectedBackend} onBackend={onBackend} fixedModel={apiModelName} loading={catalogLoading}
            modelOptions={listed.map(item => ({ value: item.id, label: item.displayName || item.id, disabled: item.availability === 'unavailable' }))} modelId={modelId} onModel={onModel}
            efforts={model?.supportedReasoningEfforts ?? []} effort={effort} onEffort={onEffort} disabled={pending} />
          {projectControl}
        </>} />
      <ul className="casual-suggestions" aria-label={t('Sugestões')}>
        {suggestions.map(({ Icon, title, prompt }) => <li key={title}><button type="button" className="casual-suggestion" onClick={() => suggest(prompt)} disabled={pending}>
          <Icon aria-hidden="true" /><strong>{t(title)}</strong><span>{t(prompt)}</span></button></li>)}
      </ul>
      <button type="button" className="casual-sdd" onClick={onStartSDD} disabled={pending}>
        <span className="casual-sdd-seals" aria-hidden="true">{stageOrder.map(stage => <StageSeal key={stage} kind={stage} size={26} />)}</span>
        <span className="casual-sdd-text"><strong>{t('Iniciar trabalho SDD')}</strong><span>{t('Discovery, SPEC, Plan, Code e QA, com revisão em cada fase.')}</span></span>
        <ArrowRight aria-hidden="true" /></button>
      {option?.id === 'opencode' && <p className="project-warning">{t('A execução OpenCode aguarda prova de isolamento dos plugins nesta instalação. A lista pode ser consultada, mas não inicia uma sessão.')}</p>}
      {settingsStatus === 'loading' && <p className="muted casual-start-status" role="status">{t('Lendo o provedor padrão…')}</p>}
      {settingsStatus === 'error' && <p className="project-warning" role="alert">{t('Não foi possível ler o padrão salvo. Escolha o provedor abaixo; a seleção vale apenas para esta conversa.')}</p>}
      {catalogError && <div className="casual-start-error" role="alert"><span className="form-error">{catalogError}</span><button type="button" className="touch-target text-button" onClick={onQueryModels} disabled={catalogLoading}>{t('Tentar de novo')}</button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button ref={providerTrigger} type="button" className="text-button casual-configure" onClick={onConfigure} disabled={pending}><Settings2 aria-hidden="true" />{t('Configurar provedor')}</button>
    </div>
  </section>
}
