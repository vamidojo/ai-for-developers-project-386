import '@mantine/core/styles.css'
import { Anchor, Container, MantineProvider, Text, Title } from '@mantine/core'

function App() {
  const isBookingPage = window.location.pathname === '/booking'

  return (
    <MantineProvider>
      <Container component="main" size="sm" px="md" py="xl">
        {isBookingPage ? (
          <>
            <Title order={1}>Запись на встречу</Title>
            <Text mt="md">Запись пока недоступна.</Text>
          </>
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
  )
}

export default App
