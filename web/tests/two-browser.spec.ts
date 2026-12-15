import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const apiUrl = process.env.VITE_API_URL ?? 'http://127.0.0.1:4000'
const evidenceDir = '../docs/evidence/two-browser-2026-12-15'

test('two isolated users complete the MVP chat flow', async ({ browser, request }) => {
  const health = await request.get(`${apiUrl}/health`).catch(() => null)
  test.skip(!health?.ok(), 'Live API database and Realtime are not reachable')
  await mkdir(evidenceDir, { recursive: true })

  const suffix = `${Date.now()}`
  const giverEmail = `giver-${suffix}@example.com`
  const requesterEmail = `requester-${suffix}@example.com`
  const giver = await browser.newContext()
  const requester = await browser.newContext()
  await giver.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => success({
          coords: {
            latitude: 12.9716,
            longitude: 77.5946,
          },
        } as GeolocationPosition),
      },
    })
  })
  await requester.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => success({
          coords: {
            latitude: 12.9720,
            longitude: 77.5950,
          },
        } as GeolocationPosition),
      },
    })
  })

  const giverPage = await giver.newPage()
  const requesterPage = await requester.newPage()

  await giverPage.goto('/auth/register')
  await giverPage.getByLabel('Display name').fill('Giver')
  await giverPage.getByLabel('Email').fill(giverEmail)
  await giverPage.getByLabel('Password').fill('password123')
  await giverPage.getByRole('button', { name: 'Use my location' }).click()
  await giverPage.getByRole('button', { name: 'Create account' }).click()
  await expect(giverPage).toHaveURL(/\/feed/)

  await giverPage.goto('/posts/create')
  await giverPage.getByLabel('Title').fill(`Desk ${suffix}`)
  await giverPage.getByLabel('Description').fill('A desk for pickup')
  await giverPage.getByRole('button', { name: 'Publish post' }).click()
  await expect(giverPage).toHaveURL(/\/feed/)
  await giverPage.screenshot({ path: `${evidenceDir}/giver-post.png` })

  await requesterPage.goto('/auth/register')
  await requesterPage.getByLabel('Display name').fill('Requester')
  await requesterPage.getByLabel('Email').fill(requesterEmail)
  await requesterPage.getByLabel('Password').fill('password123')
  await requesterPage.getByRole('button', { name: 'Use my location' }).click()
  await requesterPage.getByRole('button', { name: 'Create account' }).click()
  await expect(requesterPage).toHaveURL(/\/feed/)

  await requesterPage.reload()
  await requesterPage.getByRole('button', { name: 'Use my location' }).click()
  await requesterPage.getByText(`Desk ${suffix}`).waitFor()
  await requesterPage.getByText(`Desk ${suffix}`).click()
  await requesterPage.getByRole('button', { name: 'Request this item' }).click()

  await giverPage.goto('/requests')
  await giverPage.getByRole('button', { name: 'Accept' }).click()
  await expect(giverPage).toHaveURL(/\/chat\//)
  const roomUrl = giverPage.url()
  const roomId = roomUrl.split('/').pop() ?? ''

  await requesterPage.goto(`/chat/${roomId}`)
  await giverPage.getByLabel('Message').fill('Pickup after 5 pm')
  await giverPage.getByRole('button', { name: 'Send' }).click()
  await expect(requesterPage.getByText('Pickup after 5 pm')).toBeVisible()

  await requesterPage.getByLabel('Message').fill('I can collect then')
  await requesterPage.getByRole('button', { name: 'Send' }).click()
  await expect(giverPage.getByText('I can collect then')).toBeVisible()

  await giverPage.screenshot({ path: `${evidenceDir}/live-chat.png` })
  await expect(giverPage.getByText('Pickup after 5 pm')).toHaveCount(1)
  await expect(giverPage.getByText('I can collect then')).toHaveCount(1)

  const outsider = await browser.newContext()
  const outsiderPage = await outsider.newPage()
  await outsiderPage.goto('/auth/register')
  await outsiderPage.getByLabel('Display name').fill('Outsider')
  await outsiderPage.getByLabel('Email').fill(`outsider-${suffix}@example.com`)
  await outsiderPage.getByLabel('Password').fill('password123')
  await outsiderPage.getByRole('button', { name: 'Enter location manually' }).click()
  await outsiderPage.getByLabel('Latitude').fill('12.9730')
  await outsiderPage.getByLabel('Longitude').fill('77.5960')
  await outsiderPage.getByRole('button', { name: 'Use this location' }).click()
  await outsiderPage.getByRole('button', { name: 'Create account' }).click()
  await expect(outsiderPage).toHaveURL(/\/feed/)
  const outsiderToken = await outsiderPage.evaluate(() => sessionStorage.getItem('resomate.token'))
  const outsiderStatus = await outsiderPage.evaluate(async ({ url, id, token }) => {
    const response = await fetch(`${url}/rooms/${id}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.status
  }, { url: apiUrl, id: roomId, token: outsiderToken })
  expect(outsiderStatus).toBe(404)
  await outsider.close()

  await giver.close()
  await requester.close()
})
