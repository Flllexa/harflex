import { expect, test } from './locale'
import { destinationControl, destinations, goTo } from './navigation'

for (const width of [768, 1440]) {
  test(`all desktop navigation remains reachable in a short window at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/e2e/fixture.html')
    for (const name of destinations) {
      await goTo(page, name)
      await expect(destinationControl(page, name)).toBeInViewport({ ratio: 1 })
    }
    await expect(page.getByRole('heading', { name: 'Vault de referências' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true)
  })
}
