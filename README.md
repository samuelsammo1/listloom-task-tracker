# ListLoom – Task Tracker

ListLoom is a private, cloud-synced list and task manager. Each account gets a personal starter list, can create and manage additional lists, and can add, edit, complete, reopen, filter, and delete tasks from a responsive workspace.

## Product summary

- Email/password sign-up with email confirmation, login, logout, and persistent sessions.
- Protected `/app` workspace; `/login` and `/signup` redirect signed-in users to the workspace.
- Per-user list creation, renaming, and confirmed deletion.
- Task creation, inline editing, done/undone toggles, deletion, and All/Open/Done filters.
- Server-calculated total and open counts for every list.
- Personal starter content created once by the account-creation database trigger. There is no shared demo account or global seed data.
- PostgreSQL persistence through Lovable Cloud, so the same account sees its saved data on another device.

## Stack

- React 19, TypeScript, TanStack Start, TanStack Router, and TanStack Query
- Tailwind CSS v4 and Radix/shadcn interface primitives
- Lovable Cloud: Supabase Auth, PostgreSQL, generated Supabase clients, and Row Level Security
- Vitest and Testing Library for unit/component checks
- Cloudflare Workers hosting through Lovable's publish pipeline, with HTTPS supplied by the hosted deployment

## Local setup

Prerequisites: Git and Bun (Node.js 20+ also works with the equivalent npm commands).

```sh
git clone https://github.com/samuelsammo1/listloom-task-tracker.git
cd listloom-task-tracker
bun install
```

Copy the example environment file and fill in the public Lovable Cloud values from your project's configuration:

```sh
cp .env.example .env
```

Then start the development server:

```sh
bun dev
```

Open the local URL printed by Vite. If you use Windows PowerShell, copy the file with `Copy-Item .env.example .env`.

Useful checks:

```sh
bun test
bunx tsc --noEmit
bun run lint
bun run build
```

## Environment variables

| Name | Purpose | Exposure |
| --- | --- | --- |
| `SUPABASE_PROJECT_ID` / `VITE_SUPABASE_PROJECT_ID` | Lovable Cloud project identifier | Configuration |
| `VITE_SUPABASE_URL` | Public Lovable Cloud API URL used by the browser | Public |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key used by the browser | Public; safe only with RLS |
| `SUPABASE_URL` | Runtime URL used by authenticated server functions | Server runtime |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key used with the caller's bearer token | Server runtime |

Use `.env.example` as the template. The actual `.env` file is local-only and is excluded from Git. Lovable Cloud manages the deployed environment values. This app does not use or require a service-role key. Never put passwords, service-role keys, or private API keys in source control or a `VITE_` variable.

## Database and RLS setup

The applied schema history is in `drizzle/migrations/`. Schema changes are managed through Lovable Cloud rather than hand-running migration files.

### Tables

- `task_lists`: UUID primary key, owner UUID, name, and created/updated timestamps. Names must contain 1–80 trimmed characters.
- `tasks`: UUID primary key, list foreign key with `ON DELETE CASCADE`, title, completion state, and created/updated timestamps. Titles must contain 1–200 trimmed characters.
- `task_list_summaries`: a `security_invoker` view that aggregates total and open task counts while preserving the caller's RLS restrictions.

There is deliberately no `profiles` table: ListLoom uses the account email supplied by Auth and does not collect additional profile data.

### Access model

RLS is enabled on both tables with explicit SELECT, INSERT, UPDATE, and DELETE policies. List operations require `owner_id = (select auth.uid())`. Every task operation checks that an owned row exists in `task_lists` for the task's `list_id`; INSERT and UPDATE also enforce that condition with `WITH CHECK`.

Only `authenticated` receives user-facing table privileges. The app never accepts an owner ID from the browser. Authenticated server functions derive it from validated token claims and execute queries as that user, so RLS remains active.

A protected account-creation trigger creates one `Getting started` list and three starter tasks for the new user only. It runs once per Auth account and does not create global records.

## Routes

- `/` — redirects to `/app` or `/login` after session restoration
- `/login` — email/password login
- `/signup` — account creation and email-confirmation instructions
- `/app` — protected dashboard; optional `list` and `filter` search parameters

## Hosting and publishing

1. Run the checks above and confirm the preview works with a test account.
2. In Lovable, click **Publish**. The deployed site receives HTTPS automatically.
3. Open the published URL, create a fresh account, confirm its email, and verify a task survives a refresh.
4. To use a custom domain, add it in the project's publishing/domain settings and complete the DNS steps shown there.

The preview and published app share the same Lovable Cloud backend unless the project is explicitly configured otherwise.

## Connect GitHub

1. Open the project in Lovable and choose the **GitHub** connection option in the project menu/header.
2. Authorize Lovable's GitHub app and select the GitHub account or organization.
3. Create or select a repository, then confirm the connection.
4. Subsequent committed Lovable changes sync to that repository. Keep the connected branch working and do not force-push or rewrite published history.

## Tests and security

- `src/test/taskflow-validation.test.ts` covers required fields, email/password rules, length limits, UUID validation, trimming, and filter parsing.
- `src/test/task-row.test.tsx` covers completion requests, trimmed inline edits, empty-edit rejection, and deletion callbacks.
- `src/test/app-routing.test.tsx` covers the root route match.
- `SECURITY.md` contains the security checklist and ongoing review requirements.

## Known issues and limits

- Data is fetched on entry and after mutations; changes made on another device are not pushed live into an already-open tab. Refresh to fetch the latest data.
- A task read uses the Data API's standard response cap. Pagination should be added before using a single list for more than roughly 1,000 tasks; server-side summary counts remain accurate.
- Email confirmation requires working Auth email delivery. If a confirmation email does not arrive, review the project's Auth email settings and delivery status.
- Offline editing and password recovery are not included in this warm-up scope.
