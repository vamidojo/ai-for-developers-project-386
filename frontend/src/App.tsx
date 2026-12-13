import '@mantine/core/styles.css'
import { Container, MantineProvider, Text, Title } from '@mantine/core'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { useState } from 'react'
import { api } from './api/client'

function BackendStatus() {
  const { data, isPending } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.getHealth(),
  })

  if (isPending) {
    return <Text>Статус бекенда: проверяется…</Text>
  }
  return <Text>Статус бекенда: {data ? data.status : 'недоступен'}</Text>
}

function App() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )

  return (
    <MantineProvider>
      <QueryClientProvider client={queryClient}>
        <Container py="xl">
          <Title order={1}>Календарь звонков</Title>
          <BackendStatus />
        </Container>
      </QueryClientProvider>
    </MantineProvider>
  )
}

export default App
