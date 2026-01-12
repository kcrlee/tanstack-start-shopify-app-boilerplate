import { RequestedTokenType } from '@shopify/shopify-api'
import type { Session } from '@shopify/shopify-api'
import type { GetShopQuery } from '~/types/generated/admin.generated'
import { SHOP_QUERY } from '~/graphql/queries'
import { apiVersion, shopifyApp } from '~/utils/shopify/app'
import { createConvexServerClient } from '~/utils/convex-client'
import {
  createAuthContext,
  fetchSessionAndShop,
  upsertSessionAndShop,
  type ConvexSession,
  type ConvexShop,
} from '~/utils/convex-helpers'

// Re-export types
export type { AuthContext } from '~/utils/convex-helpers'

// Minimal shop data required for upsert operations
export type ShopUpsertData = {
  name: string | null
  email: string | null
  ianaTimezone: string | null
  currencyCode: string | null
  plan: { publicDisplayName: string | null }
}

/**
 * Checks if a session's scopes include all required app scopes
 * Returns false if scopes are missing or outdated
 */
export function isSessionScopeValid(sessionScope: string | null): boolean {
  if (!sessionScope) return false

  const requiredScopes = process.env.SHOPIFY_APP_SCOPES!.split(',')
  const sessionScopes = sessionScope.split(',').map(s => s.trim())

  return requiredScopes.every(scope => sessionScopes.includes(scope.trim()))
}

/**
 * Extracts session token from multiple sources in order of priority
 */
export function extractSessionToken(
  headers: Headers,
  searchParams: URLSearchParams
): string | null {
  // 1. Authorization header (API calls) - normalized to be capitalized
  const authHeader =
    headers.get('Authorization') || headers.get('authorization')

  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '')
  }

  // 2. URL search params (initial page load)
  const idToken = searchParams.get('id_token')

  if (idToken) {
    return idToken
  }

  return null
}

// Re-export createAuthContext from convex-helpers
export { createAuthContext } from '~/utils/convex-helpers'

/**
 * Gets or creates session and shop in Convex
 */
export async function upsertSessionAndShopWrapper(
  shopData: ShopUpsertData,
  sessionData: Session
): Promise<{
  session: ConvexSession
  shop: ConvexShop
}> {
  const convex = createConvexServerClient()
  return upsertSessionAndShop(convex, shopData, sessionData)
}

/**
 * Fetches shop data from Shopify GraphQL API
 */
export async function fetchShopDataFromGraphQL(
  shopDomain: string,
  accessToken: string
): Promise<GetShopQuery['shop']> {
  const response = await fetch(
    `https://${shopDomain}/admin/api/${apiVersion}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({ query: SHOP_QUERY }),
    }
  )

  const data = await response.json()

  return data.data.shop
}

/**
 * Fetches cached session and shop data in parallel from Convex
 */
export async function fetchSessionAndShopWrapper(
  sessionId: string,
  shopDomain: string
) {
  const convex = createConvexServerClient()
  return fetchSessionAndShop(convex, sessionId, shopDomain)
}

/**
 * Converts existing shop record to ShopUpsertData format
 */
export function shopRecordToUpsertData(
  existingShop: ConvexShop
): ShopUpsertData {
  return {
    name: existingShop.name || null,
    email: existingShop.email || null,
    ianaTimezone: existingShop.timezone || null,
    currencyCode: existingShop.currency || null,
    plan: { publicDisplayName: existingShop.plan || null },
  }
}

/**
 * Converts GraphQL shop response to ShopUpsertData format
 */
export function graphqlShopToUpsertData(
  shopData: NonNullable<GetShopQuery['shop']>
): ShopUpsertData {
  return {
    name: shopData.name,
    email: shopData.email,
    ianaTimezone: shopData.ianaTimezone,
    currencyCode: shopData.currencyCode,
    plan: { publicDisplayName: shopData.plan.publicDisplayName },
  }
}

/**
 * Decodes and validates a Shopify session token
 * @returns shopDomain and sessionId if valid
 * @throws Error if token is invalid
 */
export async function decodeSessionToken(token: string) {
  const decodedToken = await shopifyApp.session.decodeSessionToken(token)

  if (!decodedToken?.dest) {
    throw new Error('Invalid session token: missing destination')
  }

  const shopDomain = new URL(decodedToken.dest).hostname
  const sessionId = shopifyApp.session.getOfflineId(shopDomain)

  return { decodedToken, shopDomain, sessionId }
}

/**
 * Performs token exchange with Shopify and persists session/shop
 * This is the "slow path" when no valid cached session exists
 */
export async function performTokenExchange(token: string, shopDomain: string) {
  const { session: tokenExchangeSession } = await shopifyApp.auth.tokenExchange(
    {
      shop: shopDomain,
      sessionToken: token,
      requestedTokenType: RequestedTokenType.OfflineAccessToken,
    }
  )

  if (!tokenExchangeSession?.shop || !tokenExchangeSession.accessToken) {
    throw new Error('Token exchange failed: invalid session')
  }

  // Check if shop exists to determine if this is a new installation
  const { shop: existingShop } = await fetchSessionAndShopWrapper(
    tokenExchangeSession.id,
    shopDomain
  )

  // Get shop data: fetch from GraphQL for new installs, reuse existing for updates
  const graphqlShopData = existingShop
    ? null
    : await fetchShopDataFromGraphQL(
        tokenExchangeSession.shop,
        tokenExchangeSession.accessToken
      )

  const shopData = existingShop
    ? shopRecordToUpsertData(existingShop)
    : graphqlShopToUpsertData(graphqlShopData!)

  // Persist session and shop
  return upsertSessionAndShopWrapper(shopData, tokenExchangeSession)
}
