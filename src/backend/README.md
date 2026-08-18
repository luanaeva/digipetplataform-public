# Backend
This is a server-side function that allows authenticated users to claim a professional account (for veterinarians or pet grooming services).

Server-side code. Nothing here renders UI.

```
src/backend/
├── functions/   # createServerFn RPCs (*.functions.ts) called from the frontend
└── supabase/    # single import path for the database/auth layer
```

Notes:

- `src/integrations/supabase/*` is auto-generated and stays where it is; import it
  through `@/backend/supabase`.
- Database schema and policies live in `supabase/migrations/`.
- HTTP endpoints for external callers (webhooks, cron) belong in
  `src/routes/api/` because the framework derives URLs from the routes folder.
- `src/server.ts` and `src/start.ts` are framework entry points and must stay at
  the root of `src/`.
