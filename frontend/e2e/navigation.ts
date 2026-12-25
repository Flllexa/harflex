import { expect, type Page } from '@playwright/test'

// The six spaces of the rail and the destinations inside each one (src/components/navigation.ts).
const spaces = {
  Conversas: ['Conversas'],
  Pipelines: ['Pipelines'],
  Projetos: ['Projetos'],
  'Automação': ['Agentes', 'Workflows', 'Agendamentos', 'Skills', 'MCP Servers'],
  Contexto: ['Memória', 'Conhecimento', 'Canais', 'Repositórios', 'Worktrees'],
  Sistema: ['Configurações', 'Custos e execução', 'Logs', 'Diagnóstico', 'Vault'],
} as const
export type Destination = (typeof spaces)[keyof typeof spaces][number]
export const destinations = Object.values(spaces).flat() as Destination[]

/** The control that names a destination once it is open: its space on the rail, or its page in the space's list. */
export function destinationControl(page: Page, name: Destination) {
  const [space, items] = Object.entries(spaces).find(([, items]) => (items as readonly string[]).includes(name))!
  return page.getByRole('navigation', { name: items.length > 1 ? space : 'Navegação principal', exact: true }).getByRole('button', { name, exact: true })
}

/** Goes to a destination the way a person does, at any width: the space on the rail, then its page in the list. */
export async function goTo(page: Page, name: Destination) {
  const [space, items] = Object.entries(spaces).find(([, items]) => (items as readonly string[]).includes(name))!
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: space, exact: true }).click()
  if (items.length > 1) await destinationControl(page, name).click()
  await expect(destinationControl(page, name)).toHaveAttribute('aria-current', 'page')
}
