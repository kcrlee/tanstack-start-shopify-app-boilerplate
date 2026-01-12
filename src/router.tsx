import { createRouter } from '@tanstack/react-router'
import { QueryClient } from '@tanstack/react-query'
import { ConvexQueryClient } from '@convex-dev/react-query'
import { ConvexProvider } from 'convex/react'
import { ConvexReactClient } from 'convex/react'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { routeTree } from './routeTree.gen'
import { DefaultCatchBoundary } from './components/DefaultCatchBoundary'
import { NotFound } from './components/NotFound'

export function getRouter() {
  // Create Convex client
  const convexUrl = import.meta.env.VITE_CONVEX_URL || process.env.CONVEX_URL
  if (!convexUrl) {
    throw new Error(
      'CONVEX_URL or VITE_CONVEX_URL environment variable is required'
    )
  }

  const convexClient = new ConvexReactClient(convexUrl)

  // Create Convex Query Client
  const convexQueryClient = new ConvexQueryClient(convexClient)

  // Create QueryClient with standard configuration
  // Note: Convex queries should use convexQuery() helper from @convex-dev/react-query
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  })

  const router = createRouter({
    routeTree,
    context: { queryClient, convexQueryClient },
    defaultPreload: 'intent',
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: () => <NotFound />,
    scrollRestoration: true,
    // Wrap the app with ConvexProvider
    Wrap({ children }) {
      return (
        <ConvexProvider client={convexQueryClient.convexClient}>
          {children}
        </ConvexProvider>
      )
    },
  })

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    wrapQueryClient: true,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
