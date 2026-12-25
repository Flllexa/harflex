import { en as shell, es as shellEs } from './shell'
import { en as agents, es as agentsEs } from './agents'
import { en as pipelines, es as pipelinesEs } from './pipelines'
import { en as pipelines2, es as pipelines2Es } from './pipelines2'
import { en as workbench, es as workbenchEs } from './workbench'
import { en as worktrees, es as worktreesEs } from './worktrees'
import { en as features, es as featuresEs } from './features'
import { en as backend, es as backendEs } from './backend'
import { en as activity, es as activityEs } from './activity'
import { en as nestedRepositories, es as nestedRepositoriesEs } from './nestedRepositories'
import { en as worktreesRemote, es as worktreesRemoteEs } from './worktreesRemote'
import { en as brainstorm, es as brainstormEs } from './brainstorm'
import { en as redesign, es as redesignEs } from './redesign'

// One file per area, so each area can be translated on its own. Every file exports `en` and `es`, keyed by the Portuguese text.
export const en: Record<string, string> = { ...shell, ...agents, ...pipelines, ...pipelines2, ...workbench, ...worktrees, ...features, ...backend, ...activity, ...nestedRepositories, ...worktreesRemote, ...brainstorm, ...redesign }
export const es: Record<string, string> = { ...shellEs, ...agentsEs, ...pipelinesEs, ...pipelines2Es, ...workbenchEs, ...worktreesEs, ...featuresEs, ...backendEs, ...activityEs, ...nestedRepositoriesEs, ...worktreesRemoteEs, ...brainstormEs, ...redesignEs }
