import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { spaceOf, type Destination } from '../components/navigation'

/** Goes to a destination the way a person does: its space on the rail, then its page in the list beside it. */
export async function goTo(user: UserEvent, name: Destination) {
  const space = spaceOf(name)
  await user.click(within(screen.getByRole('navigation', { name: 'Navegação principal' })).getByRole('button', { name: space.space }))
  if (space.items.length > 1) await user.click(within(screen.getByRole('navigation', { name: space.space })).getByRole('button', { name }))
}
