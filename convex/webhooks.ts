import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

/**
 * Check if a webhook has been processed
 */
export const isProcessed = query({
  args: { webhookId: v.string() },
  handler: async (ctx, { webhookId }) => {
    const webhook = await ctx.db
      .query('webhooks')
      .withIndex('by_webhookId', q => q.eq('webhookId', webhookId))
      .first()

    return webhook !== null
  },
})

/**
 * Mark a webhook as processed
 */
export const markProcessed = mutation({
  args: {
    webhookId: v.string(),
    shop: v.string(),
    topic: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('webhooks')
      .withIndex('by_webhookId', q => q.eq('webhookId', args.webhookId))
      .first()

    if (!existing) {
      await ctx.db.insert('webhooks', {
        webhookId: args.webhookId,
        shop: args.shop,
        topic: args.topic,
        processedAt: Date.now(),
      })
    }
  },
})

/**
 * Clean up old webhook records (older than 7 days)
 */
export const cleanupOld = mutation({
  args: {},
  handler: async ctx => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
    const oldWebhooks = await ctx.db
      .query('webhooks')
      .filter(q => q.lt(q.field('processedAt'), sevenDaysAgo))
      .collect()

    for (const webhook of oldWebhooks) {
      await ctx.db.delete(webhook._id)
    }

    return oldWebhooks.length
  },
})
