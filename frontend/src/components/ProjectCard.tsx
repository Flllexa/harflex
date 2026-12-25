import { ChevronsUpDown, FolderOpen } from 'lucide-react'
import type { Workspace } from '../lib/backend'
import { useT } from '../i18n'
import { shortPath } from './WorkArea'

/** The open project, at the foot of every pane: what everything on screen belongs to, and the way to change it. */
export function ProjectCard({ workspace, disabled = false, onProjects }: { workspace?: Workspace; disabled?: boolean; onProjects: () => void }) {
  const t = useT()
  const name = workspace ? workspace.path.split(/[\\/]/).filter(Boolean).pop() ?? workspace.path : t('Nenhum projeto aberto')
  return <button type="button" className="project-switch" disabled={disabled} onClick={onProjects} title={workspace?.path}
    aria-label={workspace ? t('Projeto atual: {name}. Trocar de projeto', { name }) : t('Escolher um projeto')}>
    <span className="project-switch-icon"><FolderOpen aria-hidden="true" /></span>
    <span className="project-switch-text"><strong>{name}</strong><span>{workspace ? shortPath(workspace.path) : t('Escolha uma pasta para começar')}</span></span>
    <ChevronsUpDown aria-hidden="true" />
  </button>
}
