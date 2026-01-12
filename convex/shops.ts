import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

/**
 * Get shop by domain
 */
export const getByDomain = query({
  args: { domain: v.string() },
  handler: async (ctx, { domain }) => {
    return await ctx.db
      .query('shops')
      .withIndex('by_domain', q => q.eq('domain', domain))
      .first()
  },
})

/**
 * List all shops with optional pagination
 */
export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit }) => {
    let query = ctx.db.query('shops')
    if (limit) {
      return await query.take(limit)
    }
    return await query.collect()
  },
})

/**
 * Upsert a shop (insert or update if exists)
 */
export const upsert = mutation({
  args: {
    domain: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    timezone: v.optional(v.string()),
    currency: v.optional(v.string()),
    plan: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('shops')
      .withIndex('by_domain', q => q.eq('domain', args.domain))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
        timezone: args.timezone,
        currency: args.currency,
        plan: args.plan,
      })
      return existing._id
    } else {
      return await ctx.db.insert('shops', args)
    }
  },
})

/**
 * Delete a shop by domain
 */
export const deleteByDomain = mutation({
  args: { domain: v.string() },
  handler: async (ctx, { domain }) => {
    const shop = await ctx.db
      .query('shops')
      .withIndex('by_domain', q => q.eq('domain', domain))
      .first()

    if (shop) {
      await ctx.db.delete(shop._id)
    }
  },
})
