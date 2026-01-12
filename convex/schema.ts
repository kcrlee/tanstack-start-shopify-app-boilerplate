import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

/**
 * Convex schema for Shopify App
 *
 * This schema defines two main tables:
 * - sessions: Stores Shopify session data for authentication
 * - shops: Stores shop information and metadata
 */
export default defineSchema({
  sessions: defineTable({
    // Session ID from Shopify
    sessionId: v.string(),
    // Shop domain (e.g., myshop.myshopify.com)
    shop: v.string(),
    // Session state
    state: v.string(),
    // Whether this is an online session
    isOnline: v.boolean(),
    // OAuth scopes granted
    scope: v.optional(v.string()),
    // Session expiration timestamp
    expires: v.optional(v.number()),
    // Shopify access token
    accessToken: v.optional(v.string()),
  })
    .index('by_sessionId', ['sessionId'])
    .index('by_shop', ['shop']),

  shops: defineTable({
    // Shop domain (e.g., myshop.myshopify.com)
    domain: v.string(),
    // Shop name
    name: v.optional(v.string()),
    // Shop email
    email: v.optional(v.string()),
    // Shop timezone
    timezone: v.optional(v.string()),
    // Shop currency
    currency: v.optional(v.string()),
    // Shop plan name
    plan: v.optional(v.string()),
  }).index('by_domain', ['domain']),

  // Table for tracking processed webhooks (idempotency)
  webhooks: defineTable({
    // Webhook ID from X-Shopify-Webhook-Id header
    webhookId: v.string(),
    // Timestamp when webhook was processed
    processedAt: v.number(),
    // Shop domain that sent the webhook
    shop: v.string(),
    // Webhook topic
    topic: v.optional(v.string()),
  }).index('by_webhookId', ['webhookId']),
})
