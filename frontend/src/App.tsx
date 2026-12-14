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
import { useState } from 'react'
import { api } from './api/client'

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

function App() {
  const isBookingPage = window.location.pathname === '/booking'
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <Container component="main" size="sm" px="md" py="xl">
          {isBookingPage ? (
            <BookingPage />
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
