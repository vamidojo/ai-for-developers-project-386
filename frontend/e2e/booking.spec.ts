import { expect, test } from '@playwright/test'

function firstWeekdayInBerlinBookingWindow(): string {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const year = dateParts.find((part) => part.type === 'year')?.value
  const month = dateParts.find((part) => part.type === 'month')?.value
  const day = dateParts.find((part) => part.type === 'day')?.value
  if (!year || !month || !day) {
    throw new Error('Unable to determine the current Europe/Berlin date')
  }

  const tomorrow = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day) + 1),
  )
  for (let offset = 0; offset < 14; offset += 1) {
    const candidate = new Date(tomorrow)
    candidate.setUTCDate(tomorrow.getUTCDate() + offset)
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Berlin',
      weekday: 'short',
    }).format(candidate)
    if (weekday !== 'Sat' && weekday !== 'Sun') {
      return candidate.toISOString().slice(0, 10)
    }
  }

  throw new Error('No weekday in the 14-day booking window')
}

test('owner creates a meeting type and guest books it through the real API', async ({
  page,
}) => {
  const bookingRequests: string[] = []
  page.on('request', (request) => {
    if (
      request.url().endsWith('/api/bookings') &&
      request.method() === 'POST'
    ) {
      bookingRequests.push(request.postData() ?? '')
    }
  })

  await page.goto('/owner')
  await page.getByLabel('ID').fill('browser-intro')
  await page.getByLabel('Название').fill('Разговор с командой')
  await page.getByLabel('Описание').fill('Обсуждение через браузер')
  await page.getByLabel('Длительность, минут').fill('20')
  await page.getByRole('button', { name: 'Создать тип встречи' }).click()
  await expect(page.getByText('Тип встречи создан.')).toBeVisible()

  await page.goto('/booking')
  await page.getByRole('button', { name: 'Разговор с командой' }).click()
  await page
    .getByRole('button', { name: firstWeekdayInBerlinBookingWindow() })
    .click()
  await page
    .getByRole('list', { name: 'Свободные слоты' })
    .getByRole('button')
    .first()
    .click()
  await page.getByLabel('Имя').fill('Ada Browser')

  const bookingRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith('/api/bookings') && request.method() === 'POST',
  )
  await page.getByRole('button', { name: 'Подтвердить запись' }).click()
  const request = await bookingRequest
  expect(JSON.parse(request.postData() ?? '{}')).toMatchObject({
    meetingTypeId: 'browser-intro',
    guestName: 'Ada Browser',
  })
  await expect(page.getByText('Вы записаны на встречу')).toBeVisible()
  await expect(page.getByRole('link', { name: 'На главную' })).toHaveAttribute(
    'href',
    '/',
  )
  expect(bookingRequests).toHaveLength(1)

  await page.goto('/owner')
  await expect(page.getByText('Разговор с командой').last()).toBeVisible()
  await expect(page.getByText('Ada Browser')).toBeVisible()
})
