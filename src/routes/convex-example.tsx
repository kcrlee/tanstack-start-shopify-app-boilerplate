import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { api } from '../../convex/_generated/api'
import { createConvexServerClient } from '~/utils/convex-client'
import { authMiddleware } from '~/utils/middleware/auth-middleware'

/**
 * Example server function that queries Convex from the server
 *
 * This demonstrates how to:
 * 1. Create a Convex HTTP client on the server
 * 2. Query Convex data using the generated API
 * 3. Use the data in a TanStack Start loader
 */
const convexExampleLoader = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    // Create a Convex HTTP client for server-side queries
    const convex = createConvexServerClient()

    try {
      // Example 1: Query all shops
      const shops = await convex.query(api.shops.list, { limit: 10 })

      // Example 2: Query current shop by domain
      const currentShop = await convex.query(api.shops.getByDomain, {
        domain: context.shop.domain,
      })

      // Example 3: Query current session
      const currentSession = await convex.query(api.sessions.getByShop, {
        shop: context.shop.domain,
      })

      return {
        shops,
        currentShop,
        currentSession: currentSession
          ? {
              shop: currentSession.shop,
              isOnline: currentSession.isOnline,
              scope: currentSession.scope,
            }
          : null,
      }
    } catch (error) {
      console.error('Failed to query Convex:', error)
      return {
        shops: [],
        currentShop: null,
        currentSession: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  })

/**
 * Example mutation that updates shop data in Convex
 */
const updateShopExample = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .handler(async ({ context, data }) => {
    const convex = createConvexServerClient()

    try {
      await convex.mutation(api.shops.upsert, {
        domain: context.shop.domain,
        name: data.name || context.shop.name,
        email: data.email || context.shop.email,
        timezone: context.shop.timezone,
        currency: context.shop.currency,
        plan: context.shop.plan,
      })

      return { success: true }
    } catch (error) {
      console.error('Failed to update shop:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  })

export const Route = createFileRoute('/convex-example')({
  loader: () => convexExampleLoader(),
  component: ConvexExampleComponent,
})

function ConvexExampleComponent() {
  const data = Route.useLoaderData()

  return (
    <s-page>
      <s-section heading="Convex Integration Example">
        <s-paragraph>
          This page demonstrates how to query Convex from TanStack Start server
          functions.
        </s-paragraph>
      </s-section>

      {data.error && (
        <s-section>
          <s-error>Error: {data.error}</s-error>
        </s-section>
      )}

      <s-section heading="Current Shop">
        {data.currentShop ? (
          <s-stack direction="vertical" gap="small">
            <s-paragraph>
              <strong>Domain:</strong> {data.currentShop.domain}
            </s-paragraph>
            <s-paragraph>
              <strong>Name:</strong> {data.currentShop.name || 'N/A'}
            </s-paragraph>
            <s-paragraph>
              <strong>Email:</strong> {data.currentShop.email || 'N/A'}
            </s-paragraph>
            <s-paragraph>
              <strong>Plan:</strong> {data.currentShop.plan || 'N/A'}
            </s-paragraph>
          </s-stack>
        ) : (
          <s-paragraph>No shop data found</s-paragraph>
        )}
      </s-section>

      <s-section heading="Current Session">
        {data.currentSession ? (
          <s-stack direction="vertical" gap="small">
            <s-paragraph>
              <strong>Shop:</strong> {data.currentSession.shop}
            </s-paragraph>
            <s-paragraph>
              <strong>Online:</strong>{' '}
              {data.currentSession.isOnline ? 'Yes' : 'No'}
            </s-paragraph>
            <s-paragraph>
              <strong>Scopes:</strong> {data.currentSession.scope || 'N/A'}
            </s-paragraph>
          </s-stack>
        ) : (
          <s-paragraph>No session data found</s-paragraph>
        )}
      </s-section>

      <s-section heading="All Shops (Limited to 10)">
        {data.shops.length > 0 ? (
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Domain</s-table-header>
              <s-table-header>Name</s-table-header>
              <s-table-header>Plan</s-table-header>
            </s-table-header-row>

            <s-table-body>
              {data.shops.map(shop => (
                <s-table-row key={shop._id}>
                  <s-table-cell>{shop.domain}</s-table-cell>
                  <s-table-cell>{shop.name || 'N/A'}</s-table-cell>
                  <s-table-cell>{shop.plan || 'N/A'}</s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        ) : (
          <s-paragraph>No shops found</s-paragraph>
        )}
      </s-section>

      <s-section heading="Example Mutation">
        <s-paragraph>
          Click the button below to update the current shop's name:
        </s-paragraph>
        <s-button
          onClick={async () => {
            const result = await updateShopExample({
              data: {
                name: 'Updated Shop Name - ' + new Date().toISOString(),
              },
            })
            if (result.success) {
              alert('Shop updated successfully!')
              window.location.reload()
            } else {
              alert('Failed to update shop: ' + result.error)
            }
          }}
        >
          Update Shop Name
        </s-button>
      </s-section>
    </s-page>
  )
}
