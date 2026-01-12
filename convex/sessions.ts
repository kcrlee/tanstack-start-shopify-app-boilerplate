import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

/**
 * Get session by session ID
 */
export const getBySessionId = query({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    return await ctx.db
      .query('sessions')
      .withIndex('by_sessionId', q => q.eq('sessionId', sessionId))
      .first()
  },
})

/**
 * Get session by shop domain
 */
export const getByShop = query({
  args: { shop: v.string() },
  handler: async (ctx, { shop }) => {
    return await ctx.db
      .query('sessions')
      .withIndex('by_shop', q => q.eq('shop', shop))
      .first()
  },
})

/**
 * Upsert a session (insert or update if exists)
 */
export const upsert = mutation({
  args: {
    sessionId: v.string(),
    shop: v.string(),
    state: v.string(),
    isOnline: v.boolean(),
    scope: v.optional(v.string()),
    expires: v.optional(v.number()),
    accessToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('sessions')
      .withIndex('by_sessionId', q => q.eq('sessionId', args.sessionId))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, {
        shop: args.shop,
        state: args.state,
        isOnline: args.isOnline,
        scope: args.scope,
        expires: args.expires,
        accessToken: args.accessToken,
      })
      return existing._id
    } else {
      return await ctx.db.insert('sessions', args)
    }
  },
})

/**
 * Delete a session by session ID
 */
export const deleteBySessionId = mutation({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db
      .query('sessions')
      .withIndex('by_sessionId', q => q.eq('sessionId', sessionId))
      .first()

    if (session) {
      await ctx.db.delete(session._id)
    }
  },
})
