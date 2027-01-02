# Campus Bite Frontend

The frontend is the Campus Bite web application. It contains the meal-planning interface, market and nutrition views, account screens, and the health chat. It communicates with the Django backend for account and application data.

## Introduction

| Meal Plan | Shopping List |
| --- | --- |
| ![Campus Bite meal plan](public/readme/meal-plan.jpg) | ![Campus Bite shopping list](public/readme/shopping-list.jpg) |

| Market Prices | My Kitchen |
| --- | --- |
| ![Campus Bite market prices](public/readme/market-prices.jpg) | ![Campus Bite my kitchen](public/readme/my-kitchen.jpg) |

## Technologies

- Next.js 16 with the App Router
- React 19 and TypeScript
- Tailwind CSS 4, with shared UI components and custom application styles
- pnpm for JavaScript dependencies
- Vercel AI SDK for the health-chat route

## Run Locally

Install Node.js 20.9.0 or newer and enable Corepack, which provides the pnpm version pinned in `package.json`. From this directory:

```sh
corepack enable
pnpm install --frozen-lockfile
```

Start the backend first by following `BACKEND/README.md`. Then start the frontend in this directory:

```sh
pnpm dev
```

Open `http://localhost:3000`. By default, the frontend connects to the backend at `http://localhost:8000`.

To use a different backend URL or optional integrations, create `FRONTEND/.env.local`:

```dotenv
DJANGO_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_DJANGO_API_URL=http://localhost:8000
```

`DJANGO_API_URL` is used by server-side authentication routes. `NEXT_PUBLIC_DJANGO_API_URL` is used by browser requests. Set both when the backend is not running on the local default address.

## Optional Integrations

- Google sign-in requires `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in this frontend and the matching `CLIENT_ID` and `SECRET` in the backend. Configure the Google OAuth authorized origin and redirect URI for the frontend, such as `http://localhost:3000` and `http://localhost:3000/api/auth/google/callback`.
- The health chat requires an AI Gateway API key in `AI_GATEWAY_API_KEY`.

Keep credentials in local environment files or your deployment's secret manager; do not commit them.

## Build

```sh
pnpm build
pnpm start
```

`pnpm start` serves the production build. For local development with automatic reload, use `pnpm dev` instead.