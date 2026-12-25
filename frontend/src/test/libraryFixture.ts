import type { Agent, AgentEvent, Backend, ChannelMessage, LocalChannel, MCPServer, Schedule, Session, Skill, Workflow, WorkflowRun, WorkspaceSummary } from '../lib/backend'
import { installWorktrees } from './worktreeFixture'

// Demonstration data for every page around the work (projects, automation, context, system): each one with something in
// it, in more than one state, so its layout can be looked at whole. Nothing here talks to a real service.
const at = (minutes: number) => new Date(Date.UTC(2026, 9, 14, 11, minutes)).toISOString()
const workspaceId = 'workspace-1'
const dates = { createdAt: at(0), updatedAt: at(30) }

const diff = `diff --git a/index.html b/index.html
index 1f2e3d4..5a6b7c8 100644
--- a/index.html
+++ b/index.html
@@ -8,6 +8,9 @@ <main>
   <h1>Minhas tarefas</h1>
-  <ul id="list"></ul>
+  <p id="empty" hidden>Nenhuma tarefa ainda.</p>
+  <ul id="list" aria-live="polite"></ul>
+  <footer id="count"></footer>
 </main>
diff --git a/app.js b/app.js
index 2a3b4c5..6d7e8f9 100644
--- a/app.js
+++ b/app.js
@@ -1,3 +1,4 @@
 import { load, save } from './storage.js'
+import { count } from './count.js'
`

export function installLibrary(backend: Backend) {
  const path = '/Users/demo/Projects/'
  let projects: WorkspaceSummary[] = [
    { id: workspaceId, path: `${path}todo-app`, profile: 'trusted_workspace', available: true },
    { id: 'workspace-2', path: `${path}site-docs`, profile: 'ask', available: true },
    { id: 'workspace-3', path: `${path}api-notas`, profile: 'full_access', available: true },
    { id: 'workspace-4', path: '/Volumes/Externo/lab-graficos', profile: 'ask', available: false },
    { id: 'workspace-5', path: `${path}portfolio-2024`, profile: 'ask', available: true, archived: true },
  ]
  backend.listWorkspaces = async () => projects
  backend.setWorkspaceArchived = async (id, archived) => { projects = projects.map(item => item.id === id ? { ...item, archived } : item); return projects.find(item => item.id === id)! }
  const memory = `## Visão geral
Aplicativo de lista de tarefas que roda só no navegador. Guarda tudo no localStorage, não tem servidor e não usa framework. A interface é uma página única com formulário, lista e rodapé.

## Tecnologias
- HTML e CSS: página única, sem build obrigatório
- JavaScript: módulos ES, sem dependências de produção
- Vitest: testes unitários do armazenamento
- Playwright: testes de ponta a ponta no Chromium

## Domínios
- Tarefas: adicionar, concluir, excluir e listar
- Armazenamento: leitura, gravação e cópia de valores quebrados

## Repositórios
- \`.\` — todo-app, branch base main
`
  backend.getProjectMemory = async id => id === 'workspace-3'
    ? { workspaceId: id, status: '', content: '', sources: [], backendId: '', modelId: '', edited: false, updatedAt: at(12) }
    : { workspaceId: id, status: 'ready', content: memory, sources: ['README.md', 'package.json', 'docs/spec.md', 'docs/decisoes.md', 'index.html', 'playwright.config.js', 'vitest.config.js'], backendId: 'claude', modelId: 'opus', edited: id === 'workspace-2', updatedAt: at(12) }

  const agent = (id: string, name: string, description: string, instructions: string, backendId: string, allowedTools: string[]): Agent => ({ id, name, description, instructions, backendId, allowedTools, ...dates })
  let agents = [
    agent('agent-a', 'Revisora de acessibilidade', 'Confere contraste, foco e rótulos', 'Revise a interface pelo teclado e pelo leitor de tela. Aponte o arquivo, a linha e a correção.', 'openrouter', ['read', 'ls', 'find', 'grep', 'knowledge_search', 'mcp_a_open']),
    agent('agent-b', 'Escritor de docs', 'Mantém README e guias em dia', 'Escreva em português simples. Não prometa recurso que ainda não existe.', 'claude', []),
    agent('agent-c', 'Caçador de bugs', 'Reproduz antes de corrigir', 'Reproduza o problema com um teste que falha. Só depois proponha a correção.', 'openrouter', ['read', 'ls', 'find', 'grep', 'edit', 'bash']),
    agent('agent-d', 'Analista de dados', 'Consulta CSV e resume', 'Leia só os arquivos indicados e mostre as contas que fez.', 'ausente', ['read', 'ls', 'find', 'grep']),
  ]
  backend.listAgents = async () => agents
  backend.saveAgent = async input => { const saved: Agent = { ...input, id: input.id ?? `agent-${agents.length}`, ...dates }; agents = [saved, ...agents.filter(item => item.id !== saved.id)]; return saved }

  const step = (name: string) => ({ name, prompt: `Execute: ${name}.` })
  const workflow = (id: string, name: string, steps: string[]): Workflow => ({ id, workspaceId, name, steps: steps.map(step), revision: 1, ...dates })
  const workflows = [workflow('wf-1', 'Fechamento da semana', ['Juntar commits', 'Revisar mudanças', 'Escrever o resumo', 'Salvar no canal']), workflow('wf-2', 'Atualizar dependências', ['Listar versões', 'Atualizar', 'Rodar testes']), workflow('wf-3', 'Revisão de textos', ['Ler telas', 'Sugerir ajustes'])]
  const run = (id: string, of: number, currentStep: number, status: WorkflowRun['status']): WorkflowRun => ({ id, workflowId: workflows[of].id, workspaceId, backendId: 'openrouter', steps: workflows[of].steps, currentStep, status, lastSessionId: status === 'ready' ? '' : 'chat-session', ...dates })
  backend.listWorkflows = async () => workflows
  backend.listWorkflowRuns = async () => [run('run-1', 0, 1, 'paused'), run('run-2', 1, 2, 'ready'), run('run-3', 2, 2, 'completed')]

  const schedule = (id: string, name: string, extra: Partial<Schedule>): Schedule => ({ id, workspaceId, name, targetKind: 'prompt', workflowId: '', backendId: 'claude', prompt: 'Resuma os commits de ontem e o que ficou pendente.', frequency: 'daily', timezone: 'America/Sao_Paulo', localDate: '', localTime: '08:30', missedPolicy: 'skip', enabled: true, allowCli: true, revision: 1, nextRunAt: '2026-10-15T11:30:00Z', ...dates, ...extra } as Schedule)
  let schedules = [
    schedule('schedule-1', 'Resumo da manhã', {}),
    schedule('schedule-2', 'Fechamento da semana', { targetKind: 'workflow', workflowId: 'wf-1', prompt: '', frequency: 'once', localDate: '2026-10-16', localTime: '17:00', nextRunAt: '2026-10-16T20:00:00Z' }),
    schedule('schedule-3', 'Atualizar dependências', { targetKind: 'workflow', workflowId: 'wf-2', prompt: '', localTime: '02:00', enabled: false, nextRunAt: undefined }),
  ]
  backend.listSchedules = async () => schedules
  backend.setSchedulePaused = async (id, paused) => { schedules = schedules.map(item => item.id === id ? { ...item, enabled: !paused } : item); return schedules.find(item => item.id === id)! }
  const job = (id: string, scheduleId: string, status: string, trigger: string, errorCode: string, minutes: number) => ({ id, scheduleId, workspaceId, trigger, status, errorCode, workflowRunId: '', sessionId: status === 'skipped' ? '' : 'chat-session', dueAt: at(minutes), createdAt: at(minutes), updatedAt: at(minutes) })
  backend.listScheduleJobs = async () => [job('job-1', 'schedule-1', 'completed', 'scheduled', '', 30), job('job-2', 'schedule-2', 'waiting_user', 'manual', '', 20), job('job-3', 'schedule-3', 'skipped', 'scheduled', 'missed_execution', 5)] as never

  const skill = (id: string, name: string, description: string, content: string, revision: number, enabled = true): Skill => ({ id, workspaceId, name, description, content, enabled, revision, ...dates })
  let skills = [
    skill('skill-1', 'Mensagens de commit', 'Escreve no imperativo, com o motivo no corpo.', 'Escreva o título no imperativo, com até 72 letras.\nExplique o motivo no corpo.', 3),
    skill('skill-2', 'Testes de armazenamento', 'Usa um localStorage falso e cobre valor corrompido.', 'Crie um localStorage falso por teste.', 1),
    skill('skill-3', 'Tom dos textos', 'Frases curtas, verbo primeiro, sem jargão.', 'Prefira frases curtas.', 5),
    skill('skill-4', 'Migração para TypeScript', 'Converte um arquivo por vez, com os testes passando.', 'Converta um arquivo por vez.', 2, false),
  ]
  backend.listSkills = async () => skills
  backend.saveSkill = async input => { const saved: Skill = { ...input, id: input.id ?? `skill-${skills.length}`, revision: 1, ...dates }; skills = skills.some(item => item.id === saved.id) ? skills.map(item => item.id === saved.id ? saved : item) : [saved, ...skills]; return saved }

  const tool = (name: string) => ({ name, agentName: `mcp_${name}`, description: `Ferramenta ${name}`, schema: { type: 'object' } })
  const server = (id: string, name: string, extra: Partial<MCPServer>): MCPServer => ({ id, workspaceId, name, transport: 'http', command: '', args: [], url: '', tokenEnvVar: '', authScheme: 'bearer', enabled: true, tools: [], hasCredential: true, ...dates, ...extra })
  const servers = [
    server('mcp-github', 'GitHub', { url: 'https://api.githubcopilot.com/mcp/', tools: ['create_pull_request', 'get_checks', 'list_reviews', 'create_branch'].map(tool) }),
    server('mcp-browser', 'Navegador de testes', { transport: 'stdio', command: '/opt/homebrew/bin/browser-mcp', args: ['--headless'], hasCredential: false, tools: ['open', 'click', 'type', 'screenshot', 'wait'].map(tool) }),
    server('mcp-metrics', 'Métricas internas', { url: 'https://mcp.exemplo.dev/metricas', enabled: false }),
  ]
  backend.listMCPServers = async () => servers

  backend.listBackends = async () => [{ id: 'claude', name: 'Claude Code', kind: 'cli', available: true }, { id: 'opencode', name: 'OpenCode', kind: 'cli', available: true }, { id: 'codex', name: 'Codex CLI', kind: 'cli', available: false }, { id: 'openrouter', name: 'OpenRouter', kind: 'api', available: true }, { id: 'ollama', name: 'Ollama local', kind: 'api', available: true }]
  const provider = (id: string, name: string, providerType: 'openrouter' | 'ollama' | 'generic', baseUrl: string, model: string, hasCredential: boolean, endpointBlocked = false) => ({ id, name, kind: 'openai_compatible', providerType, baseUrl, model, hasCredential, endpointBlocked, updatedAt: at(0) })
  backend.listProviderProfiles = async () => [provider('openrouter', 'OpenRouter', 'openrouter', 'https://openrouter.ai/api/v1', 'anthropic/claude-opus-5.6', true), provider('ollama', 'Ollama local', 'ollama', 'http://127.0.0.1:11434', 'qwen3-coder', false), provider('antigo', 'Servidor antigo', 'generic', 'http://10.0.0.12:8080/v1', 'gpt-oss-20b', false, true)]
  backend.probeCredentialStore = async () => ({ status: 'ready', checked: 4, missing: 0 })

  const document = (id: string, file: string, chunkCount: number, sourceSize: number) => ({ id, workspaceId, path: file, sourceSize, sourceModifiedAt: at(0), indexedAt: at(40), chunkCount })
  const documents = [document('doc-1', 'docs/spec.md', 14, 9216), document('doc-2', 'docs/decisoes.md', 8, 5120), document('doc-3', 'docs/guia-testes.md', 6, 4096)]
  backend.listKnowledge = async () => documents
  backend.getKnowledgeEmbeddingProfile = async () => ({ configured: true, kind: 'ollama', baseUrl: 'http://127.0.0.1:11434', model: 'nomic-embed-text', fingerprint: 'ollama:nomic', progress: { total: 52, indexed: 38, dimension: 768 } })
  backend.searchKnowledgeDetailed = async () => ({ mode: 'hybrid', hits: [
    { documentId: 'doc-2', path: 'docs/decisoes.md', lineStart: 18, snippet: 'Se o valor salvo estiver corrompido, guardamos uma cópia antes de começar uma lista vazia. Nunca apagamos dados sem avisar.', sourceModifiedAt: at(0), indexedAt: at(40) },
    { documentId: 'doc-1', path: 'docs/spec.md', lineStart: 42, snippet: 'Critério 5: ao abrir com um valor inválido, a tela mostra a lista vazia e um aviso.', sourceModifiedAt: at(0), indexedAt: at(40) },
  ] })

  const channel = (id: string, name: string, folder: string, lastError = ''): LocalChannel => ({ id, workspaceId, name, folder, status: lastError ? 'error' : 'ready', lastError, ...dates })
  backend.listLocalChannels = async () => [channel('channel-1', 'Equipe', 'channels/equipe'), channel('channel-2', 'Suporte', 'channels/suporte', 'folder_unavailable')]
  const message = (id: string, direction: 'incoming' | 'outgoing', fileName: string, content: string, status: ChannelMessage['status'], minutes: number, errorCode = ''): ChannelMessage => ({ id, channelId: 'channel-1', direction, fileName, content, status, errorCode, createdAt: at(minutes), updatedAt: at(minutes) })
  backend.listChannelMessages = async id => id !== 'channel-1' ? [] : [
    message('m-1', 'incoming', 'pedido-12.md', 'Dá para o relatório de tarefas sair também por semana? A equipe fecha toda sexta.', 'received', 10),
    message('m-2', 'outgoing', 'harflex-0123456789abcdef0123456789abcdef.md', 'Dá, sim. Entrou como sugestão no trabalho "Exportar tarefas em CSV".', 'sent', 22),
    message('m-3', 'outgoing', 'harflex-fedcba9876543210fedcba9876543210.md', 'Segue o resumo de hoje com as três tarefas concluídas.', 'failed', 31, 'write_failed'),
  ]

  backend.inspectRepository = async () => ({ isRepository: true, root: `${path}todo-app`, branch: 'main', files: [' M index.html', ' M app.js', 'A  storage.js', '?? notas.txt'], unstagedDiff: diff, stagedDiff: 'diff --git a/storage.js b/storage.js\nnew file mode 100644\n@@ -0,0 +1,2 @@\n+export const load = () => []\n+export const save = () => {}\n', truncated: false })
  installWorktrees(backend)

  const session = (id: string, title: string, backendId: string, minutes: number): Session => ({ id, workspaceId, backendId, status: 'completed', title, resumable: true, createdAt: at(0), updatedAt: at(minutes) })
  const sessions = [session('chat-session', 'Lista de tarefas · Code', 'claude', 50), session('7f3a91c204be', 'Lista de tarefas · QA', 'openrouter', 40), session('2c91d0f6a3aa', 'Exportar em CSV · SPEC', 'openrouter', 20), session('90ab13fe52aa', 'Como o app salva as tarefas?', 'claude', 5)]
  backend.listSessions = async () => sessions
  const event = (sequence: number, type: string, data: unknown, seconds: number): AgentEvent => ({ id: `e-${sequence}`, streamId: 'chat-session', sequence, type, data, createdAt: new Date(Date.UTC(2026, 9, 14, 11, 0, seconds)).toISOString() })
  backend.listEvents = async (_id, after) => after > 0 ? [] : [event(1, 'run.started', {}, 0), event(2, 'usage.recorded', { inputTokens: 184220, outputTokens: 12906 }, 600), event(3, 'tool.completed', { toolCallId: 't-1', name: 'read' }, 610), event(4, 'run.completed', {}, 670)]
  const types = ['approval.requested', 'tool.completed', 'tool.called', 'run.completed', 'run.started', 'usage.recorded', 'approval.approved', 'run.failed']
  backend.listLogEvents = async () => types.map((type, index) => ({ cursor: types.length - index, id: `log-${index}`, sessionId: '7f3a91c204be', workspaceId, sequence: 214 - index, type, createdAt: at(50 - index) }))
}
