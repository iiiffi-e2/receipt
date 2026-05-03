# Receipt

Receipt is a mobile-first accountability ledger for proof of action.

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
