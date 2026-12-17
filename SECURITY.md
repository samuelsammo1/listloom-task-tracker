# ListLoom security checklist

## Authentication and sessions

- [x] Email/password accounts are managed by Lovable Cloud Auth; ListLoom never stores passwords.
- [x] Persistent sessions use the generated Supabase client with automatic token refresh.
- [x] The initial account state is validated with `getUser()` before protected content renders.
- [x] `/app` is nested under an authenticated layout that waits for session restoration and redirects signed-out visitors to `/login`.
- [x] Login and signup redirect authenticated users to `/app`.
- [x] Sign-out clears the query cache and returns to `/login`.

## Tenant isolation

- [x] RLS is enabled on `task_lists` and `tasks` with separate SELECT, INSERT, UPDATE, and DELETE policies.
- [x] List policies require `owner_id = (select auth.uid())` for every operation.
- [x] Every task policy verifies that its `list_id` belongs to `(select auth.uid())` through `EXISTS` on `task_lists`.
- [x] UPDATE policies repeat ownership checks in `WITH CHECK`; task ownership is checked before and after updates.
- [x] The summary view uses `security_invoker = on`, so base-table RLS still applies.
- [x] Anonymous roles receive no table or view grants.
- [x] Server functions require a validated bearer token and use the token-bound client; the owner ID comes from server auth context, never from browser input.
- [x] UUID validation and row-existence checks reject malformed, missing, foreign, or deleted record IDs.

## Input and transport

- [x] Zod validates email, password, list, task, UUID, and completion inputs in the browser and at server-function boundaries.
- [x] PostgreSQL enforces trimmed length limits and task-to-list foreign keys with cascading deletion.
- [x] Authentication and data writes use the platform's HTTPS APIs; built-in server-function CSRF protection remains enabled.
- [x] Lists and tasks are never stored in browser storage. Browser storage is used only by the managed auth client for its session.
- [x] Local environment files are excluded from Git; `.env.example` contains placeholders only, not credentials or project secrets.

## Ongoing review

- Run the database linter and automated tests after every schema or authorization change.
- Test with two accounts after changing any query, policy, or record selector.
- Keep service-role credentials out of browser code and out of the repository. This app does not need them.
