import { createAdminApiClient } from '@shopify/admin-api-client'
import type { ConvexSession, ConvexShop } from '~/utils/convex-helpers'
import { apiVersion } from '~/utils/shopify/app'

export const createGraphqlClient = (
  shop: ConvexShop,
  session: ConvexSession
) => {
  if (!session?.accessToken) {
    throw new Error('Session missing access token')
  }

  return createAdminApiClient({
    storeDomain: shop.domain,
    apiVersion: apiVersion,
    accessToken: session.accessToken,
    retries: 3,
  })
}
