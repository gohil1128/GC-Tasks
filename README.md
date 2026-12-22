# God's Chai Tasks

A shared task board for the God's Chai team. Everyone signs in with their own email and password. **Owners** have full access. **Staff** see unassigned tasks and the tasks other staff are on, but not the tasks owners are working on (unless they're on them too), and can change only the tasks they're working on.

The board has three columns: **To do → In progress → Done**. Drag a card to move it. Each card shows who is working on it, plus its labels, priority, due date, checklist progress and comment count. Click a card to open it. From there you can edit it, assign people, tick off checklist items, leave comments and see its history.

This app is separate from God's Chai Operations. It has its own repository, its own database, its own logins and its own deployment.

## Who can do what

| | Owner | Staff |
|---|---|---|
| See and open tasks | ✓ every task | unassigned tasks, tasks other staff are on, and any task they're on — not tasks an owner is on, unless they're on them too |
| Comment on any task they can see | ✓ | ✓ |
| Edit or delete their own comments | ✓ | ✓ |
| Pick up an unclaimed task ("I'll take this") | ✓ | ✓ (only if it isn't done yet) |
| Move a task between columns | ✓ any task | only tasks they're on |
| Tick off, add and edit checklist items | ✓ any task | only tasks they're on |
| Create tasks; edit title, description, priority, due date, labels and assignees | ✓ | — |
| Archive, restore and delete tasks; delete anyone's comment | ✓ | — |
| Manage labels | ✓ | — |
| Add teammates, change roles, reset passwords, deactivate accounts | ✓ | — |
| Open and close sign-ups (who may create their own account) | ✓ | — |
| Ideas: share an idea, reply anywhere in a thread, upvote other people's posts (once each, not your own) | ✓ | ✓ |
| Ideas: edit or delete their own ideas and replies | ✓ | ✓ |
| Ideas: delete anyone's idea or reply | ✓ | — |

These rules live in one place, `src/lib/permissions.ts`. The server enforces them on every read and every change: a task hidden from a staff member is left off their board, archive and notifications, and opening or changing it answers as if it didn't exist. Who counts as an owner is their role right now, so promoting or demoting someone changes what staff see straight away. The browser uses the same rules to hide buttons a staff member can't use.

## Features

- **Board.** The three columns, with drag and drop. On a phone, each column is a tab: press-and-hold a card, then drag it onto another column's tab — the board switches to that column so you can drop the card exactly where it belongs, or drop it straight onto the tab to send it to the end of that column. The card's **⋯ → Move to** menu works too.
- **Who's working on it.** A task can have several assignees. If you drag an unassigned task into *In progress*, it's assigned to you. You can also use **I'll take this** to add yourself to a task.
- **Cards.** Labels (Kitchen, Marketing, …), priority, due date (red when overdue, amber when due today), checklist progress and comment count.
- **Task details.** Inline editing, assignees, labels (you can create new ones from here), priority, due date, a checklist, comments, and a history of who changed what.
- **Two people at once.** Open boards check for changes every few seconds, so a card a teammate moves shows up without reloading. If two people edit the same task at the same time, the second person is told and shown the latest version. Nobody's edit is silently overwritten.
- **Notifications.** A bell in the header shows what teammates have changed — new tasks, comments, assignments, moves, completions, and other edits — with an unread badge. After you allow notifications in the browser, the same changes can also arrive as device push notifications; tapping one opens the task. You are never notified about your own changes, and a bulk archive is sent as one summary. On iPhone, push requires opening the site after adding it to the Home Screen.
- **Filters.** My tasks, by person, by label, by priority, and search. Press `n` for a new task and `/` to search.
- **Archive.** Hide finished tasks from the board, and restore them later.
- **Ideas.** A Reddit-style page next to the board for opinions and ideas. Anyone can share an idea (a title, plus optional detail), and the team replies in nested threads — to the idea or to any reply. Upvote the good ones: one upvote each, and not on your own posts. Sort the list by **Top** (most upvoted, then newest) or **New**. Replies are ordered by upvotes, then oldest first; tap a reply's arrow or its thread line to collapse it. Deleting something that has replies leaves it in place as *[deleted]*, so the conversation under it stays readable; anything with no replies is removed outright. Ideas are separate from the board: they don't touch tasks or send board notifications.
- **Sign-up.** With email set up, new people can create their own Staff account from the sign-in page, confirmed by an emailed code. Owners can turn this off on the Team page. See [Sign-up](#sign-up).
- **Tasks from email.** An owner connects a Gmail mailbox (read-only) in Settings. Every night at midnight Winnipeg time it is read, and any email that asks the business to do something — fill in a form, sign an LOA, pay, reply — becomes a task in *To do*, labelled **Email**, with a link back to the email. See [Tasks from email](#tasks-from-email).
- **Team.** Owners add teammates as Owner or Staff. The app creates a one-time password, and the new person chooses their own password the first time they sign in. Owners can also change someone's role, reset their password, or deactivate their account. A deactivated person's name stays on their old tasks and comments, but they can't sign in. The board always keeps at least one active owner.

## Deploy (Vercel + Neon)

1. In Vercel, choose **Add New → Project** and import this repository (`gohil1128/GC-Tasks`). The board has its own Vercel project, separate from God's Chai Operations.
2. Leave **Root Directory** empty — the app is the repository root. Set the **Production Branch** to `main`.
3. Under **Environment Variables**, add these two:
   - `AUTH_SECRET`: any random string of 32 or more characters.
   - `AUTH_TRUST_HOST`: `true`
   - For device push notifications, also add a VAPID pair: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` (a `mailto:` contact URI). The in-app bell works without them.
   - For **Forgot password?** and **sign-up** by email, also add `RESEND_API_KEY` and `EMAIL_FROM` (see [Password reset by email](#password-reset-by-email)). Without them, owners reset passwords and add people from the Team page.
4. Deploy. This first build fails because there is no database yet. That's expected. Next, open the project's **Storage** tab, choose **Create Database → Neon**, and connect it to the project. Leave the environment variable prefix empty. This sets `DATABASE_URL`, the pooled connection the app uses, and `DATABASE_URL_UNPOOLED`, the direct connection the build uses for migrations. (Migrations through the pooler leave a lock behind that can fail a later build; without `DATABASE_URL_UNPOOLED`, as locally and in CI, the build migrates over `DATABASE_URL`.) Then use **Deployments → ⋯ → Redeploy**. Each build applies the database migrations automatically.
5. Open the site. The first visit goes to **/setup**, where you create the first account, which is an owner. That page only works while there are no accounts. After that, add everyone else from the **Team** page.

## Password reset by email

With email set up, the sign-in page shows **Forgot password?**. People enter their email, get a 6-digit code (valid for 10 minutes, 5 tries, one use), and choose a new password with it. They're signed in straight away, and anyone signed in as them elsewhere is signed out. Without email set up, the link is hidden, /forgot-password doesn't exist, and the sign-in page says to ask an owner, as before.

Anyone can change their own email from **Settings → Email**. They enter the new address and their current password, and a 6-digit code goes to the new address. The email (the one they sign in with) changes only once that code is entered, and the old address gets a note that it changed. Same code rules as above. Without email set up, Settings says to ask an owner.

1. Create an account at [resend.com](https://resend.com). Under **Domains**, add the domain the emails come from (for example `godschai.com`) and add the DNS records Resend shows you at your DNS provider. Wait until the domain shows as **Verified**.
2. Under **API Keys**, create a key with **Sending access** (you can limit it to that domain). Copy it; it starts with `re_`.
3. In Vercel, open **Settings → Environment Variables** and add:
   - `RESEND_API_KEY`: the key from step 2.
   - `EMAIL_FROM`: the sender, on the verified domain, for example `GC Tasks <tasks@godschai.com>`.
4. Redeploy (**Deployments → ⋯ → Redeploy**). The link appears on the sign-in page.

The form gives the same answer whether or not an email has an account, and deactivated accounts get no email. Code requests and attempts count against limits like sign-in does. If an email can't be sent, the error is in the Vercel logs (**Logs**, search for "Password reset email"); the code itself is never logged or stored, only a keyed hash of it.

`EMAIL_DEV_LOG_DIR` is for local browser tests only: when set, emails are written as JSON files to that folder instead of being sent. It's ignored on Vercel; never set it there.

## Sign-up

With email set up (the same Resend setup as [password reset](#password-reset-by-email): `RESEND_API_KEY` and `EMAIL_FROM`), the sign-in page shows **New to the team? Create an account**. Anyone with any email address can use it:

1. On **/signup** they enter their name, email and a password (twice).
2. They get a 6-digit code by email (valid for 10 minutes, 5 tries, one use) and enter it on the next page.
3. Their account is created as **Staff**, they're signed straight in, and every active owner gets a bell notification (and a push, if they've turned those on): *"Asha joined the board as Staff."* Owners can make them an owner from the Team page.

The page answers the same way whether or not an email already has an account. An email that does gets a short note by email instead of a code ("You already have one: sign in, or use Forgot password"), and nothing is created. Requests and code attempts count against limits like sign-in does. Until the code comes back there is no account, only a pending sign-up holding a bcrypt hash of the chosen password and a keyed hash of the code.

**Turning it off.** Staff can see every task on the board, so an open sign-up means anyone who finds the link can read the board. Owners switch **Allow sign-ups** on the **Team** page. It's on by default. When it's off, the link is hidden, /signup and /signup/verify don't exist, and sign-ups still waiting for their code are thrown away. If someone you don't know signs up, deactivate them from the Team page; they're signed out at once. Without email set up, sign-up is off whatever the switch says.

## Tasks from email

An owner connects one Gmail or Google Workspace mailbox under **Settings → Tasks from email**. Every night at midnight (America/Winnipeg, whatever the time of year) the app reads the mail that came in since the last scan. Gmail's own Promotions, Social, Forums, Spam and Sent are left out. For each email, Claude decides whether it asks the business to *do* something:

- **Yes** (a form to fill in, an LOA or contract to sign, a bill to pay, a question to answer, a document to send, a deadline): a task is created in *To do*, labelled **Email**, assigned to the owner who connected the mailbox. The task has a short title, what is being asked, the due date if the email gives one (due within two days means High priority), and who sent it, the subject and a link that opens the email in Gmail. Because the task is assigned to an owner, staff don't see it until an owner adds them.
- **A reminder or reply in a thread that already has an open task**: it's added to that task as a comment instead of making a second task.
- **Push notification.** Every signed-in device of every owner gets *"New task from email: …"* (or *"Email update on: …"* for a follow-up). The owner who connected the mailbox gets it too, and tapping it opens the task. Staff devices get nothing, because the task is hidden from them. Owners don't also get the usual "*Ola* created …" push for these tasks. The bell still lists them as usual. Push needs the VAPID keys from [Deploy](#deploy-vercel--neon), and each device must have allowed notifications.
- **No**: nothing is made. Only the email's bare Gmail id is kept, so it isn't read twice.

If an email looks like phishing, or Gmail couldn't confirm who sent it, the task says so at the top. Check it before you act. The connection is **read-only**: the app can't send, delete or change any mail. Email text is treated as untrusted, and the model has no tools. All it can do is word a task for a person to read.

**Scan now** in Settings runs a scan straight away. Each scan reads at most 60 emails, and the rest are picked up by the next scan. **Disconnect** stops scanning and revokes access. Tasks already made stay on the board, and connecting the same mailbox again won't make them a second time.

### Setting it up

1. **Google OAuth client.** In the [Google Cloud console](https://console.cloud.google.com/) (you can reuse the project made for God's Chai Operations):
   - Enable the **Gmail API**.
   - Under **Google Auth Platform → Clients**, create or reuse a **Web application** client. Add this **Authorized redirect URI**: `https://gc-tasks.vercel.app/api/mail/google/callback`.
   - On the **Data access** page, the app asks only for `gmail.readonly`. For a Google Workspace mailbox, set the audience to **Internal**. For a personal @gmail.com address, leave it in **Testing** and add the address under **Test users**.
2. **Anthropic API key.** Get one at [console.anthropic.com](https://console.anthropic.com/). The same key as God's Chai Operations works.
3. **Two random secrets.** Run each command once:
   - `openssl rand -base64 32` gives `MAIL_TOKEN_KEY`. This encrypts the stored Google grant. Keep it fixed: if it changes, the mailbox has to be connected again.
   - `openssl rand -hex 32` gives `CRON_SECRET`. Vercel sends this with the nightly call, and the scan endpoint refuses any call without it.
4. **In Vercel**, open **Settings → Environment Variables** for this project and add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (the URI from step 1), `MAIL_TOKEN_KEY`, `ANTHROPIC_API_KEY` and `CRON_SECRET`. Then redeploy.
5. Sign in as an owner. Open **Settings → Tasks from email**, choose **Connect Gmail**, and sign in to the mailbox you want scanned.

The schedule is in `vercel.json`. It calls `/api/cron/scan-email` at 05:00, 06:00 and 07:00 UTC. The endpoint works out which call is midnight in Winnipeg and scans once. Since November 2026 Manitoba stays on UTC-5 all year, so that is the 05:00 call. The app pins this rule itself instead of relying on the server's time-zone data, which may be older. If that scan ran out of time, the 1 a.m. call carries on with what is left. Each Vercel cron runs once a day, so this works on the Hobby plan. To use a different model, set `MAIL_MODEL`. It defaults to `claude-opus-5-5`.

## God's Chai Hub

[God's Chai Hub](https://github.com/gohil1128/GodsChai) shows this app's numbers beside the others and opens it already
signed in. To connect it, set `HUB_PUBLIC_KEY` to the key shown in the hub under Settings, Apps. The key is not a secret:
it can check that a pass came from the hub, not make one. Without it both endpoints refuse everything.

Set `HUB_URL` to the hub's address as well to make the hub the only sign-in: anyone signed out goes there and comes straight
back. Add everyone who uses this app to the hub first. This app's own form stays at `/login?own=1` in case the hub is down.

The live values of both are in `.env.production`; the same names in Vercel override them.

- `POST /api/hub/signin` takes a signed, one-minute pass and starts an ordinary session for the active account with that email.
  It never creates an account.
- `GET /api/hub/summary` returns that person's open, due and unclaimed tasks, never one the board would hide from them.

The code is in `src/modules/hub`.

## Locked out?

If nobody can sign in, so nobody can reset a password from the Team page, use the recovery key:

1. In Vercel, open **Settings → Environment Variables** and add `RECOVERY_KEY`: a random string of 24 or more characters (for example the output of `openssl rand -hex 24`). Then redeploy.
2. Open **/recover** on the board, enter the key, the account's email and a new password. You're signed in, and everything on the account stays as it was. Anyone signed in as that account elsewhere is signed out.
3. Delete `RECOVERY_KEY` again and redeploy. Without it, /recover does not exist.

This is not a master password: it only sets a new password on one account. Wrong keys count against the same lockout as sign-in (5 tries, from all addresses together), and every use is logged.

## Run it locally

```bash
cp .env.example .env          # point DATABASE_URL at a Postgres you can use
pnpm install
pnpm db:migrate
pnpm dev                      # http://localhost:3200 → /setup on first run
```

To create or reset an account from the command line, run this. Leave out `--password` to have one generated; the person will then be asked to choose their own the first time they sign in.

```bash
pnpm create-user --email you@example.com --name "Your Name" [--role owner|staff] [--password "…"] [--reset]
```

## Checks

```bash
pnpm typecheck && pnpm lint
pnpm test                     # unit tests; integration tests need a test database (below)
DATABASE_URL="postgresql://…/gctasks_test" pnpm test
pnpm build && pnpm start -p 3211 &
E2E_EMAIL=… E2E_PASSWORD=… pnpm test:e2e
```

The integration tests empty every table between tests. To protect real data, they only run when `DATABASE_URL` contains `test`.

## How it's built

- Next.js 15 (App Router) with React 19 and TypeScript, Prisma 5 with Postgres, Auth.js v5 (email and password, with lockout after repeated failed sign-ins), Tailwind, and dnd-kit for drag and drop.
- `src/modules/tasks`: task logic. Every change to the board runs in a single database transaction that also increments a board revision counter. Open boards poll that counter, which is cheap, and fetch the board again only when it changes.
- `src/modules/ideas`: the Ideas page. An idea and all its replies live in one table (each reply points at its parent and at the idea it sits under, so a whole thread is one query). Upvotes are counted, not stored, with one row per person per post. Ideas writes run in their own transactions with a lock per thread, never the board's lock, so a busy thread doesn't make open boards refetch.
- Card order uses fractional positions. A dropped card takes the midpoint between its two neighbours, so other cards don't need to be renumbered.
- Edits to a task's content are checked against the task's version number. Moving a card doesn't change the version, so dragging a card never cancels someone else's edit in progress.
