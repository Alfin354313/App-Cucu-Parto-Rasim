# Buku Keluarga Digital Cucu Parto Rasim

Aplikasi administrasi keluarga untuk mengelola anggota, silsilah interaktif, iuran, buku kas, dan dokumentasi keluarga.

## Tech stack
- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase PostgreSQL, Auth, and Row Level Security
- Google Drive API (server-side OAuth integration; configuration required)
- Vercel deployment

## Requirements
- Node.js 20+
- npm
- A Supabase project dedicated to this application
- Google Cloud project and OAuth credentials (optional until Drive integration is enabled)

## Local development
1. Clone this repository:
   `git clone https://github.com/Alfin354313/App-Cucu-Parto-Rasim.git`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and fill in the values.
4. Apply SQL files in `database/migrations/` to the dedicated Supabase project.
5. Start the app: `npm run dev`

## Environment variables
See `.env.example`. Never commit `.env.local`, Supabase service-role keys, OAuth client secrets, or access/refresh tokens.

## Supabase
Create a separate Supabase project for this family application. Apply migrations in numerical order. Enable RLS and review policies before inviting users. The service-role key must only be used in trusted server-side code and is not required by the initial browser client.

## Google Drive
Create a Google Cloud project, enable Google Drive API, configure OAuth consent and authorized redirect URI, then add server-only credentials to the deployment environment. The integration must store file IDs and metadata in Supabase, not raw OAuth secrets. Manual Drive URL references can be used until OAuth is configured.

## Deployment to Vercel
1. Import `Alfin354313/App-Cucu-Parto-Rasim` into Vercel.
2. Set production branch to `main`.
3. Add environment variables separately for Development, Preview, and Production.
4. Run a successful production build before enabling production deployment.

## Project structure
- `src/app`: pages and layouts
- `src/components`: reusable UI
- `src/lib`: Supabase and shared utilities
- `src/types`: application types
- `database/migrations`: SQL schema and policies
- `docs`: architecture and operational notes

## Current status
Initial project foundation. Supabase, Google Drive, and Vercel integrations require credentials and project-side configuration. No production deployment is claimed.
