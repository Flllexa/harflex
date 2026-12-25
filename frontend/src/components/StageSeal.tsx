import { Bot, Check, CodeXml, Compass, FileText, FlaskConical, GitPullRequest, Lightbulb, ListChecks, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PipelineStage } from '../lib/backend'

/** What a seal identifies: a stage of the pipeline, or a conversation with an agent outside of it. */
export type SealKind = PipelineStage | 'agent'

// Each stage has a shape of its own besides its color, so where the work stands never depends on telling colors apart.
const shapes: Record<SealKind, ReactNode> = {
  discovery: <circle cx="20" cy="20" r="18.5" />,
  spec: <rect x="3" y="3" width="34" height="34" rx="9" />,
  brainstorm: <><circle cx="13" cy="13" r="11" /><circle cx="27" cy="13" r="11" /><circle cx="13" cy="27" r="11" /><circle cx="27" cy="27" r="11" /></>,
  plan: <polygon points="20,4.5 33.5,12.2 33.5,27.8 20,35.5 6.5,27.8 6.5,12.2" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />,
  code: <rect x="6.5" y="6.5" width="27" height="27" rx="6" transform="rotate(45 20 20)" />,
  eval: <path d="M20 1.5C25 5 31 6.5 36.5 6.5V19C36.5 28.8 29 35 20 38.5C11 35 3.5 28.8 3.5 19V6.5C9 6.5 15 5 20 1.5Z" />,
  prs: <path d="M3.5 19A16.5 16.5 0 0 1 36.5 19V32A5.5 5.5 0 0 1 31 37.5H9A5.5 5.5 0 0 1 3.5 32Z" />,
  agent: <polygon points="13.5,4.5 26.5,4.5 35.5,13.5 35.5,26.5 26.5,35.5 13.5,35.5 4.5,26.5 4.5,13.5" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />,
}
const icons: Record<SealKind, LucideIcon> = { discovery: Compass, spec: FileText, brainstorm: Lightbulb, plan: ListChecks, code: CodeXml, eval: FlaskConical, prs: GitPullRequest, agent: Bot }

type Props = {
  kind: SealKind
  size?: number
  /** A stage the work has not reached, or one that was skipped: the shape stays, the color goes. */
  off?: boolean
  /** Replaces the stage's own icon: a finished work, a saved agent. */
  icon?: LucideIcon
  /** A color of its own, for the agents people create. */
  tint?: string
}

/** The mark of a stage, the same in the chat list, the conversation and the pipeline. Always decorative: the name is beside it. */
export function StageSeal({ kind, size = 32, off = false, icon, tint }: Props) {
  const Icon = icon ?? icons[kind]
  const fill = off ? 'var(--surface-2)' : tint ?? `var(--stage-${kind})`
  const ink = off ? 'var(--muted)' : kind === 'agent' && !tint ? 'var(--stage-agent-ink)' : 'var(--stage-ink)'
  return <svg className="stage-seal" aria-hidden="true" viewBox="0 0 40 40" style={{ width: size, height: size }}>
    <g fill="currentColor" style={{ color: fill }}>{shapes[kind]}</g>
    <Icon x={11} y={11} width={18} height={18} strokeWidth={2.2} style={{ color: ink }} />
  </svg>
}

/** A work whose pipeline ended. */
export function DoneSeal({ size = 32 }: { size?: number }) {
  return <StageSeal kind="prs" size={size} icon={Check} />
}
