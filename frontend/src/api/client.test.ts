import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from './client'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('получает статус приложения через сгенерированный API-клиент', async () => {
  fetchMock.mockResolvedValue(Response.json({ status: 'ok' }))

  await expect(api.getHealth()).resolves.toEqual({ status: 'ok' })
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(String(fetchMock.mock.calls[0][0])).toBe('/api/health')
})

test('получает каталог типов встреч через сгенерированный API-клиент', async () => {
  const meetingTypes = [
    {
      id: 'consultation',
      title: 'Консультация',
      description: 'Обсуждение задачи',
      durationMinutes: 30,
    },
  ]
  fetchMock.mockResolvedValue(Response.json(meetingTypes))

  await expect(api.getMeetingTypes()).resolves.toEqual(meetingTypes)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(String(fetchMock.mock.calls[0][0])).toBe('/api/meeting-types')
})

test('создаёт тип встречи через сгенерированный API-клиент', async () => {
  const meetingType = {
    id: 'intro-call',
    title: 'Знакомство',
    description: 'Первая встреча',
    durationMinutes: 45,
  }
  fetchMock.mockResolvedValue(Response.json(meetingType, { status: 201 }))

  await expect(api.createMeetingType({ meetingType })).resolves.toEqual(
    meetingType,
  )
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(String(fetchMock.mock.calls[0][0])).toBe('/api/meeting-types')
  expect(fetchMock.mock.calls[0][1]).toMatchObject({
    method: 'POST',
    body: JSON.stringify(meetingType),
  })
})

test('получает слоты через сгенерированный API-клиент', async () => {
  const availability = {
    meetingTypeId: 'intro-call',
    timeZone: 'Europe/Berlin',
    days: [
      {
        date: new Date('2026-03-30T00:00:00Z'),
        slots: [
          {
            startsAt: new Date('2026-03-30T07:00:00Z'),
            endsAt: new Date('2026-03-30T07:20:00Z'),
          },
        ],
      },
    ],
  }
  fetchMock.mockResolvedValue(Response.json(availability))

  await expect(
    api.getMeetingTypeSlots({ meetingTypeId: 'intro-call' }),
  ).resolves.toEqual(availability)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(String(fetchMock.mock.calls[0][0])).toBe(
    '/api/meeting-types/intro-call/slots',
  )
})

test('передаёт ошибку при недоступности health endpoint', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

  await expect(api.getHealth()).rejects.toMatchObject({
    name: 'FetchError',
    cause: expect.objectContaining({ message: 'Failed to fetch' }),
  })
})
