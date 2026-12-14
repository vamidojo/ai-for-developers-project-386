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
  window.history.replaceState({}, '', '/')
})

test('отображает главную страницу без запроса к backend', () => {
  render(<App />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Календарь звонков' }),
  ).toBeInTheDocument()
  expect(
    screen.getByText('Сервис помогает записаться на встречу без регистрации.'),
  ).toBeInTheDocument()
  expect(screen.queryByText(/Статус бекенда/)).not.toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('предлагает перейти к записи на отдельную страницу', () => {
  render(<App />)

  expect(
    screen.getByRole('link', { name: 'Перейти к записи' }),
  ).toHaveAttribute('href', '/booking')
})

test('показывает заглушку при открытии страницы записи', () => {
  window.history.pushState({}, '', '/booking')

  render(<App />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Запись на встречу' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Запись пока недоступна.')).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})
