import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('рендерит заголовок страницы', async () => {
  fetchMock.mockResolvedValue(Response.json({ status: 'ok' }))

  render(<App />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Календарь звонков' }),
  ).toBeInTheDocument()
  await screen.findByText('Статус бекенда: ok')
})

test('показывает статус бекенда, полученный через SDK', async () => {
  fetchMock.mockResolvedValue(Response.json({ status: 'ok' }))

  render(<App />)

  expect(await screen.findByText('Статус бекенда: ok')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(String(fetchMock.mock.calls[0][0])).toBe('/api/health')
})

test('сообщает, что бекенд недоступен', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

  render(<App />)

  expect(
    await screen.findByText('Статус бекенда: недоступен'),
  ).toBeInTheDocument()
})
