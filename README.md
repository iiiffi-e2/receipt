# Receipt

Receipt is a mobile-first accountability ledger for proof of action.

## Running locally

1. Copy `.env.example` to `.env.local` and set Supabase URL and anon key (and optional `OPENAI_API_KEY` for proof review).
2. Apply migrations: `npx supabase db push` (or `npx supabase db reset` locally). This includes the private Storage bucket `proofs` for photo uploads.
3. `npm ci` then `npm run dev` and open [http://localhost:3000](http://localhost:3000). Sign up, create receipts, invite friends by email.

On Profile, **Decline** on an incoming friend request sets the row to `blocked` (the schema allows recipients to accept or block pending requests).

## Development

Install dependencies from the committed lockfile:

```sh
npm ci
```

Use `npm install` when intentionally changing dependencies.

Run the development server:

```sh
npm run dev
```

## Supabase

Copy `.env.example` to `.env.local` and fill in the Supabase project values:

```sh
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
AI_MODEL=gpt-4o-mini
```

Apply database migrations with the Supabase CLI (includes the `proofs` private Storage bucket for log photos):

```sh
npx supabase db push
```

For local development, start Supabase first and then apply migrations:

```sh
npx supabase start
npx supabase db reset
```

Migration `0002_proofs_storage.sql` creates the private `proofs` Storage bucket (user-scoped paths) used when logging photo proof.

Database linting also requires the local Supabase Postgres instance to be running:

```sh
npx supabase db lint
```

Run verification:

```sh
npm run typecheck
npm test
npm run lint
npm run build
```
