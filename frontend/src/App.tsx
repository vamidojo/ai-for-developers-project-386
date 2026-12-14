import '@mantine/core/styles.css'
import {
  Anchor,
  Button,
  Container,
  MantineProvider,
  Text,
  Title,
} from '@mantine/core'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api } from './api/client'
import type { ApiError } from './api/generated'
import { ResponseError } from './api/generated'

function BookingPage() {
  const {
    data: meetingTypes = [],
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ['meetingTypes'],
    queryFn: () => api.getMeetingTypes(),
    retry: false,
  })

  return (
    <>
      <Title order={1}>Запись на встречу</Title>
      {(isPending || isFetching) && (
        <Text mt="md" role="status">
          Загружаем типы встреч…
        </Text>
      )}
      {!isPending && !isFetching && isError && (
        <>
          <Text mt="md" role="alert">
            Не удалось загрузить список встреч.
          </Text>
          <Button mt="md" onClick={() => void refetch()}>
            Повторить
          </Button>
        </>
      )}
      {!isPending &&
        !isFetching &&
        !isError &&
        (meetingTypes.length === 0 ? (
          <Text mt="md">Пока нет доступных встреч.</Text>
        ) : (
          <ul>
            {meetingTypes.map((meetingType) => (
              <li key={meetingType.id}>
                <Title order={2}>{meetingType.title}</Title>
                <Text>{meetingType.description}</Text>
                <Text>{meetingType.durationMinutes} мин.</Text>
              </li>
            ))}
          </ul>
        ))}
    </>
  )
}

function OwnerPage() {
  const [id, setId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [created, setCreated] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanTitle = title.trim()
    const cleanDescription = description.trim()
    const duration = Number(durationMinutes)

    if (
      cleanTitle.length < 1 ||
      cleanTitle.length > 120 ||
      cleanDescription.length < 1 ||
      cleanDescription.length > 1000 ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 480
    ) {
      setCreated(false)
      setErrorMessage(
        'Название, описание или длительность не соответствуют ограничениям.',
      )
      return
    }

    setErrorMessage(null)
    setCreated(false)
    setIsSubmitting(true)

    try {
      await api.createMeetingType({
        meetingType: {
          id,
          title: cleanTitle,
          description: cleanDescription,
          durationMinutes: duration,
        },
      })
      setId('')
      setTitle('')
      setDescription('')
      setDurationMinutes('')
      setCreated(true)
    } catch (error) {
      let apiError: ApiError | undefined
      if (error instanceof ResponseError) {
        try {
          apiError = (await error.response.json()) as ApiError
        } catch {
          apiError = undefined
        }
      }

      setErrorMessage(
        apiError?.code === 'MEETING_TYPE_ID_TAKEN'
          ? 'Этот ID уже занят.'
          : apiError?.code === 'VALIDATION_FAILED'
            ? 'Проверьте значения полей и попробуйте снова.'
            : 'Не удалось создать тип встречи. Проверьте соединение и попробуйте снова.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Title order={1}>Панель владельца</Title>
      <Title order={2} mt="md">
        Новый тип встречи
      </Title>
      <form onSubmit={handleSubmit}>
        <label htmlFor="meeting-type-id">ID</label>
        <input
          id="meeting-type-id"
          name="id"
          required
          minLength={1}
          maxLength={64}
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          value={id}
          onChange={(event) => setId(event.currentTarget.value)}
        />
        <label htmlFor="meeting-type-title">Название</label>
        <input
          id="meeting-type-title"
          name="title"
          required
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
        <label htmlFor="meeting-type-description">Описание</label>
        <textarea
          id="meeting-type-description"
          name="description"
          required
          value={description}
          onChange={(event) => setDescription(event.currentTarget.value)}
        />
        <label htmlFor="meeting-type-duration">Длительность, минут</label>
        <input
          id="meeting-type-duration"
          name="durationMinutes"
          type="number"
          required
          min={1}
          max={480}
          step={1}
          value={durationMinutes}
          onChange={(event) => setDurationMinutes(event.currentTarget.value)}
        />
        <Button mt="md" type="submit" disabled={isSubmitting}>
          Создать тип встречи
        </Button>
      </form>
      {errorMessage && (
        <Text mt="md" role="alert">
          {errorMessage}
        </Text>
      )}
      {created && (
        <Text mt="md" role="status">
          Тип встречи создан.
        </Text>
      )}
    </>
  )
}

function App() {
  const isBookingPage = window.location.pathname === '/booking'
  const isOwnerPage = window.location.pathname === '/owner'
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <Container component="main" size="sm" px="md" py="xl">
          {isBookingPage ? (
            <BookingPage />
          ) : isOwnerPage ? (
            <OwnerPage />
          ) : (
            <>
              <Title order={1}>Календарь звонков</Title>
              <Text mt="md">
                Сервис помогает записаться на встречу без регистрации.
              </Text>
              <Anchor display="inline-block" href="/booking" mt="lg" size="md">
                Перейти к записи
              </Anchor>
            </>
          )}
        </Container>
      </MantineProvider>
    </QueryClientProvider>
  )
}

export default App
