import { useEffect, useState } from 'react'
import { FileDiff, FolderGit2, GitBranch, RefreshCw } from 'lucide-react'
import { errorMessage, type Backend, type Repository } from '../../lib/backend'
import { t, useT } from '../../i18n'

type Props = { backend: Backend; workspaceId?: string; onProjects: () => void }

function lineClass(line: string) {
  if (line.startsWith('+++') || line.startsWith('---')) return 'diff-meta'
  if (line.startsWith('+')) return 'diff-add'
  if (line.startsWith('-')) return 'diff-del'
  if (line.startsWith('@@')) return 'diff-hunk'
  return undefined
}

/** Splits a git diff into the part of each file, keyed by the path Git shows for it. */
export function diffByFile(diff: string): { path: string; text: string }[] {
  return diff.split(/^(?=diff --git )/m).filter(part => part.trim()).map(text => ({ path: / b\/(.+)$/m.exec(text.split('\n')[0])?.[1] ?? '', text }))
}

/** What Git's two status letters mean for the person: what would go in the next commit, and what would not. */
function stagingOf(status: string): string {
  if (status === '??') return t('não rastreado')
  if (status[0] !== ' ' && status[1] !== ' ') return t('preparado em parte')
  return status[0] !== ' ' ? t('preparado') : t('não preparado')
}

export function RepositoryPage({ backend, workspaceId, onProjects }: Props) {
  const t = useT()
  const [snapshot, setSnapshot] = useState<Repository>()
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [view, setView] = useState<'unstaged' | 'staged'>('unstaged')
  // The file whose changes are shown; without one, every file's.
  const [file, setFile] = useState<string>()
  const [error, setError] = useState<string>()

  async function refresh() {
    if (!workspaceId) return
    setState('loading')
    setError(undefined)
    try { setSnapshot(await backend.inspectRepository(workspaceId)); setState('ready') }
    catch (failure) { setError(errorMessage(failure)); setState('error') }
  }
  useEffect(() => { void refresh() }, [backend, workspaceId])

  const diff = snapshot ? view === 'staged' ? snapshot.stagedDiff : snapshot.unstagedDiff : ''
  const shown = file ? diffByFile(diff).find(part => part.path === file)?.text ?? '' : diff
  const staged = snapshot?.files.filter(entry => entry[0] !== ' ' && entry[0] !== '?').length ?? 0

  /** A file opens on the side that has its changes. */
  function choose(path: string, status: string) {
    if (path === file) { setFile(undefined); return }
    setFile(path)
    if (status !== '??') setView(status[1] !== ' ' ? 'unstaged' : 'staged')
  }

  return <div className="repository-page">
    <div className="destination-heading"><div><h2>{t('Repositório Git')}</h2><p className="muted">{t('Estado e diferenças da raiz autorizada do projeto.')}</p></div>{workspaceId && <button type="button" className="touch-target secondary-button" onClick={() => void refresh()} disabled={state === 'loading'}><RefreshCw aria-hidden="true" />{t('Atualizar')}</button>}</div>
    {!workspaceId && <div className="catalog-empty"><FolderGit2 aria-hidden="true" /><strong>{t('Nenhum projeto aberto')}</strong><span className="muted">{t('Escolha a raiz do repositório para inspecionar mudanças.')}</span><button type="button" className="touch-target primary-button" onClick={onProjects}>{t('Abrir projetos')}</button></div>}
    {workspaceId && state === 'loading' && <p className="muted" role="status">{t('Lendo estado Git…')}</p>}
    {workspaceId && state === 'error' && <div className="inline-error" role="alert"><p>{error}</p><button type="button" className="touch-target secondary-button" onClick={() => void refresh()}>{t('Tentar novamente')}</button></div>}
    {workspaceId && state === 'ready' && snapshot && (!snapshot.isRepository
      ? <div className="catalog-empty"><FolderGit2 aria-hidden="true" /><strong>{t('Esta pasta não é a raiz de um repositório Git')}</strong><span className="muted">{t('Se o repositório estiver acima dela, abra a raiz como projeto para autorizar a inspeção.')}</span><button type="button" className="touch-target secondary-button" onClick={onProjects}>{t('Escolher outra pasta')}</button></div>
      : <>
        <section className="repository-summary" aria-label={t('Estado do repositório')}><GitBranch aria-hidden="true" /><strong className="mono">{snapshot.branch}</strong>
          {snapshot.files.length ? <><span>{snapshot.files.length === 1 ? t('1 mudança') : t('{count} mudanças', { count: snapshot.files.length })}</span><span>{staged === 1 ? t('1 preparada') : t('{count} preparadas', { count: staged })}</span></> : <span className="status-chip status-ready">{t('Diretório limpo')}</span>}
          <span className="muted mono repository-root">{snapshot.root}</span></section>
        {snapshot.truncated && <p className="project-warning" role="status">{t('A saída Git excedeu o limite de visualização. Confira o repositório antes de agir.')}</p>}
        <div className="repository-layout">
          <section className="repository-changes" aria-labelledby="changed-files-title"><h3 id="changed-files-title">{t('Arquivos alterados')}</h3>
            {snapshot.files.length === 0 ? <p className="muted">{t('Nenhuma mudança local.')}</p> : <ul className="repository-file-list">{snapshot.files.map((entry, index) => {
              const status = entry.slice(0, 2), path = entry.slice(3)
              return <li key={`${entry}-${index}`}><button type="button" className="touch-target repository-file" aria-pressed={file === path} onClick={() => choose(path, status)}><span className={`repo-file-status mono${status === '??' ? '' : status.includes('A') ? ' is-new' : status.includes('D') ? ' is-gone' : ' is-changed'}`}>{status === '??' ? '?' : status.trim().charAt(0)}</span><span className="mono repository-file-path">{path}</span><span className="muted">{stagingOf(status)}</span></button></li>
            })}</ul>}
            <p className="muted repository-note">{t('Arquivos não rastreados aparecem na lista, mas ainda não têm diff Git.')}</p>
          </section>
          <section className="repository-diffs" aria-label={t('Diferenças do repositório')}>
            <header><strong className="mono">{file ?? t('Todos os arquivos')}</strong><div className="segmented" role="group" aria-label={t('Tipo de diferença')}><button type="button" className="touch-target segment" aria-pressed={view === 'unstaged'} onClick={() => setView('unstaged')}>{t('Mudanças não preparadas')}</button><button type="button" className="touch-target segment" aria-pressed={view === 'staged'} onClick={() => setView('staged')}>{t('Mudanças preparadas')}</button></div></header>
            {shown ? <pre className="mono diff-body">{shown.split('\n').map((line, index) => <span key={index} className={lineClass(line)}>{line}{'\n'}</span>)}</pre> : <div className="catalog-empty"><FileDiff aria-hidden="true" /><strong>{t('Nenhuma diferença nesta área')}</strong>{file && <button type="button" className="touch-target text-button" onClick={() => setFile(undefined)}>{t('Ver todos os arquivos')}</button>}</div>}
          </section>
        </div>
      </>)}
  </div>
}
