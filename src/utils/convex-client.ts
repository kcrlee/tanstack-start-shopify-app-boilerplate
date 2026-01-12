import { ConvexHttpClient } from 'convex/browser'

/**
 * Create a Convex HTTP client for server-side operations
 * This client can be used in loaders and server functions
 */
export function createConvexServerClient() {
  const convexUrl = process.env.CONVEX_URL
  if (!convexUrl) {
    throw new Error('CONVEX_URL environment variable is not set')
  }
  return new ConvexHttpClient(convexUrl)
}
