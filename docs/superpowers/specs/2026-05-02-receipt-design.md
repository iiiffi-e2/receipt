# Receipt Design Spec

## Overview

Receipt is a mobile-first accountability and proof-of-action web app. It is not a habit tracker. It is a permanent personal ledger that compares what users say they will do with what they actually record.

Users create Receipts: commitments with frequency, visibility, proof expectations, streak data, and permanent log history. A user can have at most three active Receipts. The product tone is serious, direct, and slightly intimidating. It should feel closer to a financial statement or public record than a wellness app.

The visual foundation is the supplied mobile mockup PDF: dark editorial aesthetic, sparse layouts, high-contrast typography, large numerical stats, tiny uppercase labels, thin divider lines, tight monochrome cards, and restrained status accents.

## Product Principles

- Actions should feel permanent.
- Logging should be fast but meaningful.
- Public accountability should create pressure.
- Privacy is controlled per Receipt, not per user.
- The app should feel honest, direct, and serious.
- The app must avoid habit-tracker, wellness, motivational, gamified, reward, badge, confetti, cute illustration, and emoji-heavy patterns.

Preferred language includes "Ledger", "Receipt", "Public record", "Logged", "Missed", "Streak ended", "No proof submitted", and "This entry is permanent".

## Technical Architecture

Receipt will be built with:

- Next.js App Router.
- React and TypeScript.
- Tailwind CSS.
- Supabase Auth for email/password authentication.
- Supabase Postgres for core data.
- Supabase Storage for optional proof photos.
- Supabase Row Level Security for owner, friend, and public visibility boundaries.

The app will be mobile-first and PWA-oriented. On desktop and tablet, it will use a polished centered app shell rather than stretching the mobile UI into a wide dashboard.

The codebase should separate UI from ledger behavior:

- `lib/supabase/` contains browser and server Supabase clients.
- `lib/receipt-ledger/` contains frequency, expected-date, missed-day, streak, consistency, history-grid, and duplicate-log logic.
- `lib/feed/` contains visibility filtering, meaningful-event selection, feed event creation, and respect counts.
- `lib/ai/` contains proof review and insight generation adapters.
- `components/ui/` contains reusable editorial UI primitives.
- `components/receipt/`, `components/feed/`, and `components/profile/` contain product-specific components.

Server actions or route handlers should handle sensitive writes: creating Receipts, logging Receipts, uploading proof metadata, respecting feed events, archiving Receipts, and creating friendships. Client components can handle fast mobile interactions and optimistic UI when consistency is easy to preserve.

## Data Model

### Profiles

Supabase Auth owns credentials. A `profiles` table extends each auth user:

- `id`
- `name`
- `email`
- `avatar_url`
- `member_number`
- `created_at`

The user-facing entity is "User", but the database table should be named `profiles` to match common Supabase practice.

### Receipts

`receipts` stores commitments:

- `id`
- `user_id`
- `title`
- `category`
- `frequency_type`: `daily`, `weekly`, `custom`
- `frequency_target`
- `visibility`: `private`, `friends`, `public`
- `stake_notify_friends`
- `stake_money_amount`
- `proof_required`
- `status`: `active`, `archived`
- `start_date`
- `created_at`

Rules:

- A user can have at most three active Receipts.
- Receipts can be archived.
- Receipt history cannot be deleted through the MVP UI.
- The money stake is schema-supported but disabled in the UI as "coming later".

### Receipt Logs

`receipt_logs` stores permanent entries:

- `id`
- `receipt_id`
- `user_id`
- `log_date`
- `status`: `logged`, `missed`
- `proof_type`: `manual`, `photo`, `integration`, `ai_verified`
- `proof_url`
- `note`
- `verified_status`: `unverified`, `pending`, `verified`, `rejected`
- `ai_confidence_score`
- `ai_review_reason`
- `created_at`

Rules:

- A Receipt can have only one log per date.
- Past logs cannot be edited after midnight.
- Proof is optional, even when a Receipt requests proof.
- If proof is requested but absent, the log remains valid and displays `No proof submitted` / `unverified`.
- Uploaded proof starts as `pending` and can be reviewed by AI.

### Feed Events

`feed_events` stores ledger events:

- `id`
- `user_id`
- `receipt_id`
- `event_type`: `logged`, `missed`, `streak_milestone`, `streak_broken`, `weekly_summary`, `new_receipt`
- `visibility`: `friends`, `public`
- `headline`
- `metadata`
- `ranking_metadata`
- `created_at`

Private Receipts never create visible feed events. Public feed should include meaningful events only: streak milestones, missed commitments, broken streaks, weekly summaries, and new public Receipts. Friends feed may include more granular updates, including basic logged events.

`ranking_metadata` prepares the model for future AI feed ranking. MVP sorting can use meaningful event type and recency.

### Friendships

`friendships` stores lightweight social relationships:

- `id`
- `requester_id`
- `recipient_id`
- `status`: `pending`, `accepted`, `blocked`
- `created_at`

MVP should include enough friend management to support friends-only visibility and the Friends Ledger. A simple add-by-email flow is sufficient.

### Feed Event Respects

`feed_event_respects` stores persistent Respect actions:

- `id`
- `feed_event_id`
- `user_id`
- `created_at`

A user can Respect a feed event at most once.

### Storage

Supabase Storage bucket `proofs` stores optional proof photos. Storage paths should include user and receipt identifiers so policies can enforce owner access and controlled public/friends visibility through database records.

## Privacy Model

Visibility is per Receipt:

- `private`: visible only to the owner and never appears in any feed.
- `friends`: visible to the owner and accepted friends.
- `public`: visible to everyone in the public ledger.

RLS policies should enforce these boundaries for Receipts, logs, feed events, respects, friendships, and proof access. UI filtering is not sufficient for privacy.

## Ledger Behavior

The ledger is deterministic. AI can annotate or interpret, but it does not define whether the user logged, missed, or maintained a streak.

Expected log dates are calculated from a Receipt's frequency, frequency target, start date, and current date. MVP can calculate missed days dynamically on page load. When a missed day becomes user-facing, such as a streak break or missed feed event, the app writes a permanent `missed` log row.

Metrics:

- Current streak counts consecutive expected dates with `logged` status.
- Best streak is the longest historical logged run.
- Consistency score is completed expected logs divided by total expected logs.
- Last-14 and 30-day summaries are derived from expected dates and logs.
- The 30-day history grid shows logged, missed, empty, and future states.

Duplicate prevention must happen at the database level with a unique constraint on `receipt_id` and `log_date`, and at the application level for clear UX.

## AI Behavior

MVP includes real AI integration where it adds value and remains non-blocking.

### AI Proof Review

When a user uploads a proof photo, the app sends the image and Receipt context to an AI model for lightweight review. The review returns:

- `verified_status`: `pending`, `verified`, or `rejected`
- `ai_confidence_score`
- `ai_review_reason`

A rejected proof marks the proof as questionable but does not delete or undo the log. The ledger remains a deterministic record of user action and proof state.

### AI Insights

Receipt Detail includes an Insights section generated from the user's log history. Examples:

- "You miss most often mid-week."
- "Your streaks typically break after 6 days."
- "You are more consistent when logging before noon."

If there is not enough data, the app should say that directly instead of inventing insight.

### AI Feed Ranking

The FeedEvent model should support future AI ranking through metadata, but MVP feed ordering can use meaningful event type and recency. Full AI feed ranking is near-MVP rather than required for the first build.

## MVP Screens

### Onboarding

Headline:

"Most people don't follow through. Receipt proves who does."

Primary CTA: "Start your first receipt"

Secondary CTA: "I already have an account."

### Auth

Email/password signup and login through Supabase Auth.

### Create Receipt

The flow collects title, category, frequency, visibility, and optional stakes:

- Notify friends if I miss.
- Photo proof requested.
- Charge me $5 per miss, shown as coming later and disabled.

The screen shows active slot count, such as "New Receipt 2 / 3". Users cannot create more than three active Receipts.

Before creation, the app shows Commit Lock confirmation:

"You are committing to: RUNNING, Daily, Visibility: Public. Once started, this record becomes part of your ledger."

CTA: "Confirm Commitment"

### Home Dashboard

Home shows user name, consistency score, active slot count, primary active Receipt card, secondary Receipt cards, and an empty slot card if fewer than three Receipts are active.

Primary Receipt card example:

- RUNNING
- 6 day streak
- Best: 21 days
- Last 14 days: 12 / 14
- No misses this week
- Mark today done

### Log Screen

The Log screen is optimized for fast daily action. It shows today's due Receipts with title, streak, time remaining, Mark Done, and Add Proof when proof is requested.

Copy:

- "Once logged, entries are permanent."
- "You cannot undo a receipt after midnight."

Logging creates a `receipt_logs` row and creates a `feed_events` row when visibility allows. Duplicate logs for the same Receipt/date are not allowed.

### Feed / Ledger

Tabs:

- All
- Friends
- Missed

The Public Ledger shows public meaningful events from users who opted into public visibility. The Friends Ledger shows accepted-friend events. Private Receipts never appear.

Feed item format:

- Name
- Visibility label
- Receipt category/title
- Event label
- Respect action and count

Comments are not included in MVP.

### Receipt Detail

Receipt Detail shows:

- Receipt title
- Frequency and start date
- Consistency score
- Current streak
- Best streak
- 30-day history grid
- Missed entries
- Proof status
- AI Insights
- Share Receipt button

### Share Card

The app includes an in-app shareable card component. Actual image export is not required in MVP.

Example content:

- RECEIPT
- R-001 - 29 APR 2026
- RUNNING
- Last 14 Days: 12/14
- Current Streak: 6 Days
- Best Streak: 21 Days
- Consistency: 92%
- No missed days this week
- James L. - Verified Receipt

### Profile

Profile shows member number, user name, joined date, days on record, consistency score, total logged, total missed, best streak, active Receipts count, active Receipt list with visibility labels, and create-new button when a slot is available.

### Streak Ended Modal

The streak-ended moment is quiet, final, and serious.

Example:

- STREAK ENDED
- 21
- You missed yesterday.
- The 21-day running streak is recorded as broken.
- This entry is permanent.
- New consistency 92% -> 87%
- Notified 4 friends
- CTA: "Acknowledge"

No celebration, reward, or motivational language should appear here.

## MVP Scope

Included:

- Signup and login.
- Create Receipt with three-active limit.
- Home dashboard.
- Log completion with duplicate prevention.
- Optional proof upload.
- Real AI proof review when proof is uploaded.
- Receipt detail with 30-day history.
- Real AI insights when enough history exists.
- Public, friends, and private feed logic.
- Persistent Respect action.
- Lightweight friend management.
- Profile stats.
- Share card UI component without export.
- Streak ended modal.
- Archive Receipt without deleting history.
- Supabase schema, migrations, RLS policies, TypeScript types, and README setup instructions.

Not included:

- Real payments.
- Comments.
- Full notification delivery outside in-app feed and copy.
- Full social discovery.
- Scheduled jobs as a hard dependency.
- Full AI feed ranking.
- Native mobile apps.

## Testing Strategy

Tests should focus on the behavior that protects trust in the ledger:

- Expected-date generation for daily, weekly, and custom frequencies.
- Streak and best-streak calculations.
- Consistency score calculations.
- Dynamic missed-day detection and materialized missed logs.
- Duplicate log prevention.
- Three-active Receipt limit.
- Visibility filtering for private, friends, and public Receipts.
- Respect uniqueness.
- Proof upload state transitions and AI review handling.
- Receipt creation, logging, archiving, and feed event creation.

UI tests can be lighter, focused on key flows and states rather than broad visual coverage.

## Implementation Notes

Use SQL migrations for Supabase/Postgres so the schema remains explicit and portable. Generate or maintain TypeScript database types so Supabase queries are typed.

README setup should cover:

- Environment variables.
- Supabase project setup.
- Database migration commands.
- Storage bucket setup.
- AI provider configuration.
- Local development commands.
- Test commands.

The implementation should preserve the mockups' editorial feel as the primary design reference while producing clean reusable components suitable for later expansion.
