# Convex Setup Guide

This project has been migrated to use Convex as the database backend instead of PostgreSQL, Redis, and Drizzle ORM.

## Prerequisites

1. Create a Convex account at https://dashboard.convex.dev
2. Install the Convex CLI: `npm install -g convex`

## Setup Steps

### 1. Initialize Convex

Run the following command to set up your Convex project:

```bash
npx convex dev
```

This will:
- Link your project to a Convex deployment
- Generate the necessary type definitions in `convex/_generated/`
- Start the Convex development server

### 2. Configure Environment Variables

After running `npx convex dev`, you'll receive a `CONVEX_URL`. Add it to your `.env` file:

```env
CONVEX_URL=https://your-deployment.convex.cloud
VITE_CONVEX_URL=https://your-deployment.convex.cloud
```

Note: Both variables are needed - `CONVEX_URL` for server-side code and `VITE_CONVEX_URL` for client-side code.

### 3. Deploy Schema

The schema is already defined in `convex/schema.ts`. When you run `npx convex dev`, it will automatically deploy the schema to your Convex deployment.

## Project Structure

### Convex Functions

- `convex/schema.ts` - Database schema definition
- `convex/sessions.ts` - Session management functions
- `convex/shops.ts` - Shop data management functions
- `convex/webhooks.ts` - Webhook tracking functions

### Integration Files

- `src/router.tsx` - Convex integrated into TanStack Router context
- `src/utils/convex-client.ts` - Server-side Convex client
- `src/utils/convex-helpers.ts` - Helper functions for Convex operations
- `src/routes/convex-example.tsx` - Example route demonstrating Convex queries

## Usage Examples

### Server-Side Queries

```typescript
import { createServerFn } from '@tanstack/react-start'
import { api } from '../../convex/_generated/api'
import { createConvexServerClient } from '~/utils/convex-client'

const myLoader = createServerFn({ method: 'GET' }).handler(async () => {
  const convex = createConvexServerClient()

  // Query data
  const shops = await convex.query(api.shops.list, { limit: 10 })

  // Mutate data
  await convex.mutation(api.shops.upsert, {
    domain: 'example.myshopify.com',
    name: 'Example Shop',
  })

  return { shops }
})
```

### Client-Side Queries (with React Query)

```typescript
import { useQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '../../convex/_generated/api'

function MyComponent() {
  const { data } = useQuery(
    convexQuery(api.shops.list, { limit: 10 })
  )

  return <div>{data?.length} shops</div>
}
```

## Development Workflow

1. Start Convex dev server: `npm run convex:dev`
2. Start your app: `npm run dev`
3. Make changes to Convex functions in the `convex/` directory
4. Convex will automatically hot-reload your functions

## Deployment

### Deploy Convex Functions

```bash
npm run convex:deploy
```

This will deploy your Convex functions to production.

### Update Production Environment Variables

After deploying, update your production environment variables with the production `CONVEX_URL`.

## Migration Notes

The following changes were made during the migration:

- ✅ Replaced PostgreSQL with Convex database
- ✅ Replaced Redis with Convex for webhook idempotency tracking
- ✅ Removed BullMQ job queue (can be reimplemented with Convex scheduled functions if needed)
- ✅ Updated all auth middleware to use Convex
- ✅ Updated webhook handlers to use Convex
- ✅ Integrated Convex into TanStack Router context

## Troubleshooting

### Type Errors in convex/ directory

If you see TypeScript errors in the `convex/` directory, run:

```bash
npx convex dev
```

This will generate the proper type definitions in `convex/_generated/`.

### CONVEX_URL not set

If you see errors about `CONVEX_URL` not being set, make sure you've:
1. Run `npx convex dev` to get your deployment URL
2. Added both `CONVEX_URL` and `VITE_CONVEX_URL` to your `.env` file
3. Restarted your development server

## Resources

- [Convex Documentation](https://docs.convex.dev/)
- [Convex + TanStack Start Guide](https://docs.convex.dev/client/tanstack/tanstack-start/)
- [Convex Dashboard](https://dashboard.convex.dev/)
