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

test('передаёт ошибку при недоступности health endpoint', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

  await expect(api.getHealth()).rejects.toMatchObject({
    name: 'FetchError',
    cause: expect.objectContaining({ message: 'Failed to fetch' }),
  })
})
