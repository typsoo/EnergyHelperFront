# EnergyHelper — Frontend

Frontend part of an app built for the Codibly IT Academy recruitment task.

- **Live Application:** https://energyhelperfront.vercel.app
- **Backend Repository:** https://github.com/typsoo/EnergyHelperBack

## Tech Stack

- React 19, TypeScript, Vite 8
- TanStack Query v5
- Tailwind CSS v4, Radix UI, shadcn components, Sonner
- React-Leaflet and FullCalendar v7
- Vitest

## Running Locally

```bash
pnpm install
cp .env.example .env
pnpm dev
```

## Key Architectural Decisions

1. **Single-Page Dashboard and Structure**
   I decided to build this app as a single-screen dashboard instead of multiple routes, because the feature scope is compact, and seeing the cleanest forecast day, optimal window, station map, and reservation schedule on one screen is much more convenient than navigating across separate pages.

2. **Logic Extracted into Utility Files**
   All standalone domain logic is moved into dedicated `.utils` files outside React components so the UI code stays clean and the business rules are easy to unit test directly.

3. **Interactive Map Instead of a Plain Charger List**
   Instead of rendering a static list of chargers, I went with an interactive map because for an EV charging app it feels much more natural to see where each station is located right away and book it directly from the map.

## Testing Strategy

Since all core business logic was extracted into standalone utility functions, testing them in isolation became very straightforward, so I focused unit tests strictly on those utility modules and the API client.

## Additional Features

- Interactive station map with live availability markers reacting to the selected slot
- Export of single or all active reservations to `.ics` calendar files
- Responsive full-viewport layout adapting cleanly to smaller screens
