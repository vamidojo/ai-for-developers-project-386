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
  useQueryClient,
} from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { api } from './api/client'
import type {
  ApiError,
  AvailabilitySlot,
  BookingConfirmation,
} from './api/generated'
import { ResponseError } from './api/generated'

function calendarDateKey(date: string): string {
  return date
}

function formatCalendarDate(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Berlin',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${date}T12:00:00Z`))
}

function formatBerlinTime(timestamp: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(timestamp))
}

function formatBerlinDateTime(timestamp: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Berlin',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

function formatSlot(slot: AvailabilitySlot): string {
  return `${formatBerlinTime(slot.startsAt)}–${formatBerlinTime(slot.endsAt)}`
}

async function getApiError(error: unknown): Promise<ApiError | undefined> {
  if (!(error instanceof ResponseError)) {
    return undefined
  }

  try {
    return (await error.response.json()) as ApiError
  } catch {
    return undefined
  }
}

function BookingPage() {
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState<
    string | null
  >(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(
    null,
  )
  const [guestName, setGuestName] = useState('')
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [bookingConfirmation, setBookingConfirmation] =
    useState<BookingConfirmation | null>(null)
  const [isBooking, setIsBooking] = useState(false)
  const [needsAvailabilityRefresh, setNeedsAvailabilityRefresh] =
    useState(false)
  const bookingInFlight = useRef(false)
  const queryClient = useQueryClient()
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
  const {
    data: availability,
    isError: isAvailabilityError,
    isFetching: isAvailabilityFetching,
    isPending: isAvailabilityPending,
    refetch: refetchAvailability,
  } = useQuery({
    queryKey: ['availability', selectedMeetingTypeId],
    queryFn: () =>
      api.getMeetingTypeSlots({
        meetingTypeId: selectedMeetingTypeId ?? '',
      }),
    enabled: selectedMeetingTypeId !== null,
    retry: false,
  })
  const selectedDay = availability?.days.find(
    (day) => calendarDateKey(day.date) === selectedDate,
  )

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanGuestName = guestName.trim()
    if (cleanGuestName.length < 1 || cleanGuestName.length > 120) {
      setBookingError('Введите имя гостя длиной от 1 до 120 символов.')
      return
    }
    if (selectedMeetingTypeId === null || selectedSlot === null) {
      return
    }
    if (bookingInFlight.current) {
      return
    }

    bookingInFlight.current = true
    setBookingError(null)
    setNeedsAvailabilityRefresh(false)
    setIsBooking(true)

    try {
      const confirmation = await api.createBooking({
        bookingRequest: {
          meetingTypeId: selectedMeetingTypeId,
          startsAt: selectedSlot.startsAt,
          guestName: cleanGuestName,
        },
      })
      setBookingConfirmation(confirmation)
      setSelectedSlot(null)
      await queryClient.invalidateQueries({ queryKey: ['availability'] })
    } catch (error) {
      const apiError = await getApiError(error)
      if (
        apiError?.code === 'SLOT_TAKEN' ||
        apiError?.code === 'OUTSIDE_BOOKING_WINDOW' ||
        apiError?.code === 'INVALID_SLOT'
      ) {
        setSelectedSlot(null)
        setBookingError(
          apiError.code === 'SLOT_TAKEN'
            ? 'Это время уже заняли. Выберите другой слот.'
            : 'Слот больше недоступен. Выберите новую дату и время.',
        )
        await refetchAvailability()
      } else if (apiError?.code === 'MEETING_TYPE_NOT_FOUND') {
        setSelectedMeetingTypeId(null)
        setSelectedDate(null)
        setSelectedSlot(null)
        setBookingError('Тип встречи больше недоступен. Выберите другой тип.')
        await queryClient.invalidateQueries({ queryKey: ['meetingTypes'] })
      } else if (apiError?.code === 'VALIDATION_FAILED') {
        setBookingError('Проверьте имя гостя и попробуйте снова.')
      } else {
        setBookingError(
          'Не удалось подтвердить запись; результат неизвестен. Обновите календарь перед новой попыткой.',
        )
        setNeedsAvailabilityRefresh(true)
      }
    } finally {
      bookingInFlight.current = false
      setIsBooking(false)
    }
  }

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
                <Button
                  aria-pressed={selectedMeetingTypeId === meetingType.id}
                  disabled={isBooking}
                  type="button"
                  variant={
                    selectedMeetingTypeId === meetingType.id
                      ? 'filled'
                      : 'default'
                  }
                  onClick={() => {
                    setSelectedMeetingTypeId(meetingType.id)
                    setSelectedDate(null)
                    setSelectedSlot(null)
                    setBookingError(null)
                    setBookingConfirmation(null)
                  }}
                >
                  {meetingType.title}
                </Button>
                <Text>{meetingType.description}</Text>
                <Text>{meetingType.durationMinutes} мин.</Text>
              </li>
            ))}
          </ul>
        ))}
      {selectedMeetingTypeId !== null &&
        (isAvailabilityPending || isAvailabilityFetching) && (
          <Text mt="md" role="status">
            Загружаем свободные даты…
          </Text>
        )}
      {selectedMeetingTypeId !== null &&
        !isAvailabilityPending &&
        !isAvailabilityFetching &&
        isAvailabilityError && (
          <>
            <Text mt="md" role="alert">
              Не удалось загрузить свободные даты.
            </Text>
            <Button mt="md" onClick={() => void refetchAvailability()}>
              Повторить загрузку слотов
            </Button>
          </>
        )}
      {availability && !isAvailabilityFetching && !isAvailabilityError && (
        <section aria-label="Доступные даты и слоты">
          <Text mt="md">Часовой пояс: {availability.timeZone}</Text>
          <ul aria-label="Доступные даты">
            {availability.days.map((day) => {
              const dateKey = calendarDateKey(day.date)
              return (
                <li key={dateKey}>
                  <Button
                    aria-label={dateKey}
                    aria-pressed={selectedDate === dateKey}
                    disabled={isBooking}
                    type="button"
                    variant={selectedDate === dateKey ? 'filled' : 'default'}
                    onClick={() => {
                      setSelectedDate(dateKey)
                      setSelectedSlot(null)
                      setBookingError(null)
                      setBookingConfirmation(null)
                    }}
                  >
                    {formatCalendarDate(day.date)}
                  </Button>
                </li>
              )
            })}
          </ul>
          {selectedDate !== null && selectedDay?.slots.length === 0 && (
            <Text mt="md">Нет свободных слотов на эту дату.</Text>
          )}
          {selectedDay && selectedDay.slots.length > 0 && (
            <ul aria-label="Свободные слоты">
              {selectedDay.slots.map((slot) => (
                <li key={slot.startsAt}>
                  <Button
                    aria-pressed={selectedSlot?.startsAt === slot.startsAt}
                    disabled={isBooking}
                    type="button"
                    variant={
                      selectedSlot?.startsAt === slot.startsAt
                        ? 'filled'
                        : 'default'
                    }
                    onClick={() => {
                      setSelectedSlot(slot)
                      setBookingError(null)
                      setBookingConfirmation(null)
                    }}
                  >
                    {formatSlot(slot)}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {selectedSlot && (
            <>
              <Text mt="md" role="status">
                Выбран слот: {formatSlot(selectedSlot)} ({availability.timeZone}
                )
              </Text>
              <form aria-label="Подтверждение записи" onSubmit={submitBooking}>
                <label htmlFor="guest-name">Имя гостя</label>
                <input
                  id="guest-name"
                  name="guestName"
                  required
                  value={guestName}
                  disabled={isBooking}
                  onChange={(event) => setGuestName(event.currentTarget.value)}
                />
                <Button mt="md" type="submit" disabled={isBooking}>
                  {isBooking ? 'Отправляем…' : 'Подтвердить запись'}
                </Button>
              </form>
            </>
          )}
        </section>
      )}
      {bookingError && (
        <Text mt="md" role="alert">
          {bookingError}
        </Text>
      )}
      {needsAvailabilityRefresh && selectedMeetingTypeId !== null && (
        <Button
          mt="md"
          onClick={() => {
            setNeedsAvailabilityRefresh(false)
            void refetchAvailability()
          }}
        >
          Обновить свободные даты
        </Button>
      )}
      {bookingConfirmation && (
        <Text mt="md" role="status">
          Запись подтверждена. {bookingConfirmation.meetingTypeTitle}:{' '}
          {formatSlot(bookingConfirmation)} (Europe/Berlin).
        </Text>
      )}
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
  const {
    data: upcomingMeetings = [],
    isError: isUpcomingMeetingsError,
    isFetching: isUpcomingMeetingsFetching,
    isPending: isUpcomingMeetingsPending,
    refetch: refetchUpcomingMeetings,
  } = useQuery({
    queryKey: ['ownerUpcomingMeetings'],
    queryFn: () => api.getOwnerUpcomingMeetings(),
    retry: false,
  })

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
      const apiError = await getApiError(error)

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
      <section aria-labelledby="upcoming-meetings-title">
        <Title id="upcoming-meetings-title" order={2} mt="md">
          Ближайшие встречи
        </Title>
        <Button
          mt="md"
          disabled={isUpcomingMeetingsFetching}
          onClick={() => void refetchUpcomingMeetings()}
        >
          Обновить встречи
        </Button>
        {isUpcomingMeetingsPending && (
          <Text mt="md" role="status">
            Загружаем ближайшие встречи…
          </Text>
        )}
        {!isUpcomingMeetingsPending && isUpcomingMeetingsFetching && (
          <Text mt="md" role="status">
            Обновляем встречи…
          </Text>
        )}
        {isUpcomingMeetingsError && (
          <>
            <Text mt="md" role="alert">
              Не удалось загрузить ближайшие встречи.
            </Text>
            <Button
              mt="md"
              disabled={isUpcomingMeetingsFetching}
              onClick={() => void refetchUpcomingMeetings()}
            >
              Повторить загрузку встреч
            </Button>
          </>
        )}
        {!isUpcomingMeetingsPending &&
          !isUpcomingMeetingsError &&
          upcomingMeetings.length === 0 && (
            <Text mt="md">Ближайших встреч пока нет.</Text>
          )}
        {!isUpcomingMeetingsPending && upcomingMeetings.length > 0 && (
          <ul aria-label="Ближайшие встречи">
            {upcomingMeetings.map((meeting) => (
              <li key={meeting.id}>
                <Text>{meeting.meetingTypeTitle}</Text>
                <Text>{meeting.guestName}</Text>
                <time dateTime={meeting.startsAt}>
                  {formatBerlinDateTime(meeting.startsAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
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
