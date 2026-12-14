import { act, fireEvent, render, screen } from '@testing-library/react'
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
  expect(
    screen.queryByRole('link', { name: 'Панель владельца' }),
  ).not.toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('предлагает перейти к записи на отдельную страницу', () => {
  render(<App />)

  expect(
    screen.getByRole('link', { name: 'Перейти к записи' }),
  ).toHaveAttribute('href', '/booking')
})

test('показывает загрузку и пустой каталог на странице записи', async () => {
  window.history.pushState({}, '', '/booking')
  let resolveResponse!: (response: Response) => void
  fetchMock.mockReturnValue(
    new Promise((resolve) => {
      resolveResponse = resolve
    }),
  )

  render(<App />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Запись на встречу' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Загружаем типы встреч…')).toBeInTheDocument()

  await act(async () => {
    resolveResponse(Response.json([]))
  })

  expect(
    await screen.findByText('Пока нет доступных встреч.'),
  ).toBeInTheDocument()
  expect(String(fetchMock.mock.calls[0][0])).toBe('/api/meeting-types')
})

test('предлагает повторить загрузку каталога после ошибки', async () => {
  window.history.pushState({}, '', '/booking')
  fetchMock
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json([]))

  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Повторить' }))

  expect(
    await screen.findByText('Пока нет доступных встреч.'),
  ).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test('показывает типы встреч в порядке ответа API', async () => {
  window.history.pushState({}, '', '/booking')
  fetchMock.mockResolvedValue(
    Response.json([
      {
        id: 'consultation',
        title: 'Консультация',
        description: 'Обсуждение задачи',
        durationMinutes: 30,
      },
      {
        id: 'planning',
        title: 'Планирование',
        description: 'Планирование проекта',
        durationMinutes: 60,
      },
    ]),
  )

  render(<App />)

  const meetingTypeTitles = await screen.findAllByRole('heading', { level: 2 })

  expect(meetingTypeTitles.map((heading) => heading.textContent)).toEqual([
    'Консультация',
    'Планирование',
  ])
})

test('создаёт тип встречи на странице владельца и очищает форму', async () => {
  window.history.pushState({}, '', '/owner')
  fetchMock.mockResolvedValue(
    Response.json(
      {
        id: 'intro-call',
        title: 'Знакомство',
        description: 'Первая встреча',
        durationMinutes: 45,
      },
      { status: 201 },
    ),
  )

  render(<App />)

  fireEvent.change(screen.getByLabelText('ID'), {
    target: { value: 'intro-call' },
  })
  fireEvent.change(screen.getByLabelText('Название'), {
    target: { value: '  Знакомство  ' },
  })
  fireEvent.change(screen.getByLabelText('Описание'), {
    target: { value: '  Первая встреча  ' },
  })
  fireEvent.change(screen.getByLabelText('Длительность, минут'), {
    target: { value: '45' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

  expect(await screen.findByText('Тип встречи создан.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/meeting-types',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        id: 'intro-call',
        title: 'Знакомство',
        description: 'Первая встреча',
        durationMinutes: 45,
      }),
    }),
  )
  expect(screen.getByLabelText('ID')).toHaveValue('')
  expect(screen.getByLabelText('Название')).toHaveValue('')
  expect(screen.getByLabelText('Описание')).toHaveValue('')
  expect(screen.getByLabelText('Длительность, минут')).toHaveValue(null)
})

test('сохраняет ввод и показывает конфликт повторного ID', async () => {
  window.history.pushState({}, '', '/owner')
  fetchMock.mockResolvedValue(
    Response.json(
      {
        code: 'MEETING_TYPE_ID_TAKEN',
        fieldErrors: [{ field: 'id', code: 'ALREADY_EXISTS' }],
      },
      { status: 409 },
    ),
  )

  render(<App />)

  fireEvent.change(screen.getByLabelText('ID'), {
    target: { value: 'intro-call' },
  })
  fireEvent.change(screen.getByLabelText('Название'), {
    target: { value: 'Знакомство' },
  })
  fireEvent.change(screen.getByLabelText('Описание'), {
    target: { value: 'Первая встреча' },
  })
  fireEvent.change(screen.getByLabelText('Длительность, минут'), {
    target: { value: '30' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

  expect(await screen.findByText('Этот ID уже занят.')).toBeInTheDocument()
  expect(screen.getByLabelText('ID')).toHaveValue('intro-call')
  expect(screen.getByLabelText('Название')).toHaveValue('Знакомство')
  expect(screen.getByLabelText('Описание')).toHaveValue('Первая встреча')
  expect(screen.getByLabelText('Длительность, минут')).toHaveValue(30)
})

test('не отправляет пустое после trim название', async () => {
  window.history.pushState({}, '', '/owner')

  render(<App />)

  fireEvent.change(screen.getByLabelText('ID'), {
    target: { value: 'intro-call' },
  })
  fireEvent.change(screen.getByLabelText('Название'), {
    target: { value: '   ' },
  })
  fireEvent.change(screen.getByLabelText('Описание'), {
    target: { value: 'Первая встреча' },
  })
  fireEvent.change(screen.getByLabelText('Длительность, минут'), {
    target: { value: '30' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

  expect(
    await screen.findByText(
      'Название, описание или длительность не соответствуют ограничениям.',
    ),
  ).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})
