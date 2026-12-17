# Crowd Management Dashboard

React + TypeScript + Vite dashboard for monitoring crowd occupancy, footfall, dwell time, demographics and entry/exit activity across sites, with real-time updates over Socket.IO.

## Getting started

```bash
npm install
cp .env.example .env.local   # then adjust the URLs if needed
npm run dev
```

| Variable          | Purpose                                            |
| ----------------- | -------------------------------------------------- |
| `VITE_API_URL`    | REST base URL, including `/api`                    |
| `VITE_SOCKET_URL` | Socket.IO server URL (falls back to the API host) |

Scripts: `npm run dev`, `npm run build` (type-check + bundle), `npm run lint`, `npm run preview`.

## Testing

- `npm test` runs the unit and component tests (Vitest + React Testing Library, jsdom). The network and Socket.IO are mocked, and tests run in the `Asia/Kolkata` timezone so site-timezone handling is exercised.
- `TOKEN=<jwt> npm run smoke` checks the real API and socket: every endpoint per site, site-midnight day ranges, pagination, a past date, 401 handling and live events.

## Features

- **Login**: JWT auth (`POST /auth/login`). The token is kept in `localStorage`. The user is logged out on any `401`, when the socket rejects the token, or when the token's `exp` time passes.
- **Site selector**: every page is scoped to the site picked in the top bar (`GET /sites`).
- **Overview**
  - *Live Occupancy*: current site occupancy from the `live_occupancy` socket event, compared with the same hour yesterday.
  - *Today's Footfall* and *Avg Dwell Time*: compared with the same window yesterday.
  - *Overall Occupancy*: hourly average occupancy for today (`POST /analytics/occupancy`), with a LIVE marker at the current hour.
  - *Chart of Demographics*: male/female share as a donut. *Demographics Analysis*: hourly male/female trend (`POST /analytics/demographics`).
- **Crowd Entries**: today's entry/exit sessions (`POST /analytics/entry-exit`), 10 per page.
- **Notifications**: the bell in the top bar collects `alert` socket events for the selected site and shows a dot for unread ones.
- **English / Arabic**: the En / ع toggle in the top bar translates all UI text (including the login page) and switches the layout to right-to-left. The choice is remembered. Data from the API (people, zones, sites) is shown as received. Text lives in `src/i18n/translations.ts`.

## Real-time events

The socket connects with `auth: { token }`. The server broadcasts events for **all** sites, so the client filters by `siteId`.

| Event            | Payload (abridged)                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| `live_occupancy` | `{ ts, siteId, siteOccupancy, zoneId, zoneOccupancy, genderCount: { male, female } }`           |
| `alert`          | `{ ts, eventId, direction: 'entry' \| 'exit', personName, severity, zoneName, siteId, siteName }` |

## Project structure

```
src/
  api/          axios client and REST calls
  auth/         auth context, protected routes, token storage
  i18n/         English/Arabic text, language provider (useI18n)
  components/   layout, KPI card, alerts bell, site context
    charts/     occupancy and demographics charts (Recharts)
  pages/        Login, Overview, Crowd Entries
  realtime/     Socket.IO provider (live occupancy + alerts)
  routes/       route tree (AppRoutes) and path constants (ROUTES)
  types/        API and socket types
  utils/        time-range and formatting helpers
```

## Notes

- The "Today" pill opens a date picker (shared by Overview and Crowd Entries). Days follow the **selected site's timezone** (site midnight to midnight); a past day covers the whole day and is compared with the day before, and live socket data is only shown for today. Hour labels and entry/exit times come from the API in **site-local** time.
- The Swagger docs are at `/api-docs` on the API host.
