import { Activity, BookOpen, Bot, Brain, CalendarClock, Coins, Folder, FolderGit2, GitBranch, GitFork, Inbox, Library, LockKeyhole, MessageSquare, Network, ScrollText, Settings2, SlidersHorizontal, Sparkles, Workflow, type LucideIcon } from 'lucide-react'

// Six spaces on the rail, each with the destinations that belong together: the daily loop has one space per
// destination; the building blocks, the project's context and the housekeeping list theirs in the pane beside it.
const map = [
  { space: 'Conversas', Icon: MessageSquare, items: [['Conversas', MessageSquare]] },
  { space: 'Pipelines', Icon: Workflow, items: [['Pipelines', Workflow]] },
  { space: 'Projetos', Icon: Folder, items: [['Projetos', Folder]] },
  { space: 'Automação', Icon: Bot, items: [['Agentes', Bot], ['Workflows', GitFork], ['Agendamentos', CalendarClock], ['Skills', Sparkles], ['MCP Servers', Network]] },
  { space: 'Contexto', Icon: BookOpen, items: [['Memória', Brain], ['Conhecimento', Library], ['Canais', Inbox], ['Repositórios', GitBranch], ['Worktrees', FolderGit2]] },
  { space: 'Sistema', Icon: Settings2, items: [['Configurações', SlidersHorizontal], ['Custos e execução', Coins], ['Logs', ScrollText], ['Diagnóstico', Activity], ['Vault', LockKeyhole]] },
] as const

export type SpaceName = (typeof map)[number]['space']
export type Destination = (typeof map)[number]['items'][number][0]
export type DestinationEntry = readonly [Destination, LucideIcon]
export type Space = { space: SpaceName; Icon: LucideIcon; items: readonly DestinationEntry[] }

export const spaces: readonly Space[] = map
export const destinations: readonly DestinationEntry[] = spaces.flatMap(item => item.items)

export function spaceOf(destination: Destination): Space {
  return spaces.find(item => item.items.some(([name]) => name === destination)) ?? spaces[0]
}
