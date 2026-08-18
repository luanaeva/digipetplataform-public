# Frontend

Client/UI code only — no database secrets, no server-only imports.

```
src/frontend/
├── components/digipet/   # app feature components (marketplace, insights, pro panel)
├── hooks/                # React hooks
└── lib/                  # presentation helpers (formatting, status labels)
```

Notes:

- `src/components/ui/` keeps the shadcn primitives (path is fixed by
  `components.json`).
- `src/routes/` holds the pages; TanStack Start derives URLs from that folder, so
  it cannot move here.
- Data access goes through `@/backend/supabase` or a server function from
  `@/backend/functions/*`.
