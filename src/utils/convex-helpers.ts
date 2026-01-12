import { api } from '../../convex/_generated/api'
import type { ConvexHttpClient } from 'convex/browser'
import type { Session } from '@shopify/shopify-api'
import type { AdminApiClient } from '@shopify/admin-api-client'
import { createGraphqlClient } from '~/utils/shopify/graphql-client'
import logger from '~/utils/logger'

/**
 * Type for session data stored in Convex
 */
export type ConvexSession = {
  _id: string
  _creationTime: number
  sessionId: string
  shop: string
  state: string
  isOnline: boolean
  scope?: string
  expires?: number
  accessToken?: string
}

/**
 * Type for shop data stored in Convex
 */
export type ConvexShop = {
  _id: string
  _creationTime: number
  domain: string
  name?: string
  email?: string
  timezone?: string
  currency?: string
  plan?: string
}

/**
 * Enhanced context type with better type safety
 */
export type AuthContext = {
  session: ConvexSession
  shop: ConvexShop
  graphql: AdminApiClient
}

/**
 * Creates auth context from session and shop data
 */
export function createAuthContext(
  session: ConvexSession,
  shop: ConvexShop
): AuthContext {
  if (!session.accessToken) {
    throw new Error('Session missing access token')
  }

  const graphql = createGraphqlClient(shop, session)

  return {
    session,
    shop,
    graphql,
  }
}

/**
 * Upsert session and shop in Convex
 */
export async function upsertSessionAndShop(
  convex: ConvexHttpClient,
  shopData: {
    name: string | null
    email: string | null
    ianaTimezone: string | null
    currencyCode: string | null
    plan: { publicDisplayName: string | null }
  },
  sessionData: Session
) {
  // Upsert session
  await convex.mutation(api.sessions.upsert, {
    sessionId: sessionData.id,
    shop: sessionData.shop,
    state: sessionData.state,
    isOnline: sessionData.isOnline,
    scope: sessionData.scope || undefined,
    expires: sessionData.expires ? sessionData.expires.getTime() : undefined,
    accessToken: sessionData.accessToken || undefined,
  })

  // Upsert shop
  await convex.mutation(api.shops.upsert, {
    domain: sessionData.shop,
    name: shopData.name || undefined,
    email: shopData.email || undefined,
    timezone: shopData.ianaTimezone || undefined,
    currency: shopData.currencyCode || undefined,
    plan: shopData.plan.publicDisplayName || undefined,
  })

  // Fetch the created/updated records
  const [session, shop] = await Promise.all([
    convex.query(api.sessions.getBySessionId, { sessionId: sessionData.id }),
    convex.query(api.shops.getByDomain, { domain: sessionData.shop }),
  ])

  if (!session || !shop) {
    throw new Error('Failed to create/retrieve session or shop')
  }

  return { session, shop }
}

/**
 * Fetches session and shop data in parallel from Convex
 */
export async function fetchSessionAndShop(
  convex: ConvexHttpClient,
  sessionId: string,
  shopDomain: string
) {
  const [session, shop] = await Promise.all([
    convex.query(api.sessions.getBySessionId, { sessionId }),
    convex.query(api.shops.getByDomain, { domain: shopDomain }),
  ])

  return { session, shop }
}

/**
 * Check if a webhook has been processed (using Convex instead of Redis)
 */
export async function isWebhookProcessed(
  convex: ConvexHttpClient,
  webhookId: string
): Promise<boolean> {
  try {
    return await convex.query(api.webhooks.isProcessed, { webhookId })
  } catch (error) {
    // If Convex fails, log error but return false to allow processing
    logger.error('Failed to check webhook idempotency', {
      webhookId,
      error: error instanceof Error ? error.message : 'Unknown error',
    })
    return false
  }
}

/**
 * Mark a webhook as processed (using Convex instead of Redis)
 */
export async function markWebhookProcessed(
  convex: ConvexHttpClient,
  webhookId: string,
  shop: string,
  topic?: string
): Promise<void> {
  try {
    await convex.mutation(api.webhooks.markProcessed, {
      webhookId,
      shop,
      topic,
    })
  } catch (error) {
    // Log but don't throw - failing to mark shouldn't break webhook processing
    logger.error('Failed to mark webhook as processed', {
      webhookId,
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}

/**
 * Check webhook timestamp and log warning if delayed more than 24 hours
 */
export function checkWebhookDelay(
  triggeredAt: string | null,
  webhookTopic: string | null,
  shopDomain: string | null
): boolean {
  if (!triggeredAt) {
    return false
  }

  const webhookTime = new Date(triggeredAt).getTime()
  const now = Date.now()
  const delayMs = now - webhookTime
  const delayHours = delayMs / (1000 * 60 * 60)

  if (delayHours > 24) {
    logger.warn('Webhook received with significant delay', {
      webhookTopic,
      shopDomain,
      triggeredAt,
      delayHours: Math.round(delayHours * 10) / 10,
    })

    return true
  }

  return false
}
