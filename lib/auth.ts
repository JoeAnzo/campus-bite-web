import { betterAuth } from 'better-auth'
import { Pool } from 'pg'

function presentOrigins(values: Array<string | undefined>) {
  return values.filter((value): value is string => Boolean(value))
}

const productionOrigins = presentOrigins([
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_URL,
]).map((host) => `https://${host}`)

const developmentOrigins = presentOrigins([
  'http://localhost:3000',
  process.env.V0_RUNTIME_URL,
  process.env.V0_DEV_APP_URL,
  process.env.V0_BUILD_URL,
  process.env.V0_SANDBOX_URL,
])

const googleClientId = process.env.GOOGLE_CLIENT_ID
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  baseURL:
    process.env.BETTER_AUTH_URL ?? productionOrigins[0] ?? process.env.V0_RUNTIME_URL,
  trustedOrigins:
    process.env.NODE_ENV === 'development' ? developmentOrigins : productionOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: { clientId: googleClientId, clientSecret: googleClientSecret },
        },
      }
    : {}),
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
