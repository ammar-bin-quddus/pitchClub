# Club Platform: Multi-Tenant System and UI Design Specification (v2)

Prepared for UI generation in Stitch. Product: a multi-tenant esports club platform. First tenant: Brothers of Destruction (BOD). Game: eFootball 2026 (mobile). Region: Bangladesh.

## 1. Product overview

The platform lets any eFootball club create its own workspace (a tenant) with its own subdomain, for example bod-academy.my-url.com. Each club registers its teams and players, tracks matches in external communities (such as COBEG, EFCOB, GKEC), and publishes a public club website plus a private admin panel. BOD (Main Team and Nexor Team) is the reference tenant and the first club to launch. Clubs play about 2 to 4 matches per day.

### Three levels of the product

| Level | URL | Purpose | Who uses it |
| --- | --- | --- | --- |
| Marketing site | my-url.com | Explain the product, pricing, sign up, create a club | Anyone |
| Platform admin | admin.my-url.com | Manage all clubs, plans, suspensions, global community catalog | Platform owner only |
| Tenant site | {slug}.my-url.com | Public club website and club admin panel | Visitors, players, club admins |

### Goals

1. Let any club self-register in minutes and get a branded site on its own subdomain.
2. Organize tournament matches from all communities in one place per club.
3. Track player records and performance, and show improvement over time.
4. Track club-wide progress and achievements.
5. Make admin work fast and accountable.
6. Keep every club's data strictly isolated from every other club's.

### Design principles

- **Mobile-first.** Almost every player and admin uses a phone. Design at 390px width first, then scale to tablet and desktop.
- **Fast data entry.** Admins enter 2 to 4 results per day. Entry forms take under 60 seconds.
- **Glanceable.** Every page answers one question quickly.
- **Consistent color coding.** Result colors are global and fixed. Team and community colors are per club but always consistent within a club.
- **Brandable.** Each club controls its logo, accent color and name. Platform chrome stays neutral.
- **Nothing hard-coded.** Team names, community names and counts are data, never fixed in the interface.

### What changed from v1

- Added a multi-tenancy layer (section 2), platform admin and onboarding screens (section 8).
- Teams (Main, Nexor) and communities (COBEG, EFCOB, GKEC) became per-club data.
- Roles renamed and scoped by tenant: Club Owner, Club Admin, Team Manager, Player, Visitor, plus Platform Super Admin.
- Every data table gets a tenant\_id. Users and club memberships are now separate.
- Gaps fixed: walkover rules, result status flow, duplicate opponents, standings source of truth, time zones, private data, color-blind accessibility, draft saving.

## 2. Multi-tenancy architecture

### 2.1 Tenant model

A tenant is one club account. It owns its teams, players, matches, communities, seasons, opponents, news, achievements, members and settings. A tenant has a unique slug that forms its subdomain.

### 2.2 Subdomain routing

- Wildcard DNS: \*.my-url.com points to the host (Vercel supports wildcard domains).
- Middleware reads the hostname, extracts the slug, looks up the tenant, and rewrites the request to an internal tenant route.
- Unknown slug: show a 'Club not found' page with a link to create it. Suspended tenant: show a 'Club unavailable' page.
- Auth cookies are scoped to the exact subdomain, never to .my-url.com, so a session in one club cannot leak to another.
- A user who belongs to several clubs signs in separately on each subdomain, or through a central sign-in that redirects to the chosen club.

### 2.3 Slug rules

- Lowercase letters, numbers and hyphens only, 3 to 30 characters, must start with a letter.
- Unique across the platform, checked live while typing.
- Reserved words: www, admin, app, api, mail, support, help, billing, status, blog, docs, static, assets.
- A slug can be changed once by the owner, or any time by platform admin. The old slug redirects for 90 days.

### 2.4 Data isolation

Shared database, shared schema, row-level security (RLS) on every table.

- Every club-owned table has tenant\_id NOT NULL.
- RLS: a row is readable only if the user has an active membership in that tenant, or the row is marked public for that tenant (published matches, news, public profiles).
- Team Managers are additionally limited to rows whose team\_id is in their assigned teams.
- Foreign keys include tenant\_id where practical, so a match cannot reference another club's player.
- File storage is pathed by tenant (tenants/{tenant\_id}/...) with matching policies.
- Private fields (real name, phone, scouting notes) are never returned by public queries.
- Automated isolation test: log in as Club A, attempt to read and write Club B rows, expect failure. Run on every deploy.

### 2.5 Branding per tenant

| Setting | Notes |
| --- | --- |
| Club name and short name | Shown in header and page titles |
| Logo | Square image, shown with fallback initials badge |
| Primary accent color | Replaces electric blue in buttons, links, active tabs. Contrast check enforced |
| Team colors | One per team, used in team pills |
| Community colors | One per community, used in community pills |
| Default theme | Dark or light |
| Language and time zone | Default Bangla/English toggle and Asia/Dhaka |

Fixed globally and not brandable: win green, loss red, draw gray, live orange, gold for trophies.

### 2.6 Plans and limits

| Plan | Typical limits (adjustable) |
| --- | --- |
| Free | 1 team, 25 players, 2 admins, 100 stored matches per season |
| Club | 4 teams, 100 players, 10 admins, unlimited matches, CSV export |
| Pro | Unlimited teams and players, custom domain, advanced analytics, PDF reports |

When a limit is reached, show an upgrade prompt. Never silently fail or delete data.

### 2.7 Tenant lifecycle

1. Trial or Free: created at sign-up.
2. Active: on a paid plan with valid subscription.
3. Past due: grace period with a banner for owners.
4. Suspended: public site shows a notice, admins have read-only access, data retained.
5. Deleted: soft delete for 30 days (owner can restore), then permanent purge. Data export is available at any time.

## 3. Users and roles

A **User** is a global identity (email and password). A **Membership** links a user to a tenant with a role and team assignments. One person can be an owner of one club and a player in another.

### Roles

| Role | Level | Scope |
| --- | --- | --- |
| Visitor | Tenant | Public pages only, read-only |
| Player | Tenant | Public pages plus own profile and availability |
| Team Manager | Tenant | Matches, players and stats for assigned teams only |
| Club Admin | Tenant | Everything in the club except billing and deleting the club |
| Club Owner | Tenant | Everything in the club including billing, ownership transfer and deletion |
| Platform Super Admin | Platform | All tenants, plans, suspensions, global community catalog |

### Permission matrix (tenant level)

| Action | Team Manager | Club Admin | Club Owner |
| --- | --- | --- | --- |
| Create and edit matches | Assigned teams | All teams | All teams |
| Enter results and player stats | Assigned teams | All teams | All teams |
| Add and edit players | Assigned teams | All teams | All teams |
| Transfer player between teams | No | Yes | Yes |
| Manage teams | No | Yes | Yes |
| Manage communities, tournaments, seasons | No | Yes | Yes |
| Post news | Yes | Yes | Yes |
| Invite and manage members | No | Yes (not owners) | Yes |
| Edit branding and club settings | No | Yes | Yes |
| Billing and plan | No | No | Yes |
| Delete club, transfer ownership | No | No | Yes |
| View audit log | Own actions | All | All |

Platform Super Admin can view any tenant, suspend or restore it, change plans, and impersonate an owner for support. Impersonation is always logged and shown as a banner.

## 4. Visual design direction

Mood: modern esports club. Dark, sharp, confident, but clean and readable. Not cluttered.

### Theme

Default: dark theme, with a light theme variant (tenant chooses the default; users can toggle).

- Background: near-black navy (#0B0F1A). Surface cards: #131A2A. Borders: subtle 1px, low-opacity white.
- Platform default accent: electric blue (#2F80ED). Tenants override this with their own primary color.
- Gold (#F5B83D) is reserved for trophies, ratings and awards in every tenant.

### Semantic colors (global, fixed)

| Meaning | Color |
| --- | --- |
| Win | Green (#22C55E) |
| Loss | Red (#EF4444) |
| Draw | Gray (#94A3B8) |
| Live / today | Orange pulse (#F97316) |

### Team and community colors (per club, with defaults)

Every team and community has a color chosen by the club and always shown as a small rounded pill. Defaults for new clubs and for BOD:

| Item | Default color |
| --- | --- |
| BOD Main Team | Amber (#F5B83D) |
| BOD Nexor Team | Coral (#FF6B57) |
| COBEG | Blue (#3B82F6) |
| EFCOB | Purple (#8B5CF6) |
| GKEC | Teal (#14B8A6) |

New clubs get colors auto-assigned from a palette. The color picker warns if two items in a club are too similar or text contrast is too low.

### Typography

- Headings and numbers: a condensed sports font such as Rajdhani or Oswald, weight 600.
- Body and UI: Inter, weights 400 and 500.
- Large stat numbers are bold and prominent.

### Components

- Cards with 12px radius, no heavy shadows.
- Pill badges for team, community, stage and status.
- W/D/L form dots (circles colored by result) that also contain the letter W, D or L, so they work for color-blind users.
- Stat tiles (big number, small label, small trend arrow).
- Progress bars for rankings and attribute ratings.
- Line and bar charts with minimal grid lines.
- Avatar circles with initials (photos optional).
- Club switcher in the header for users who belong to more than one club.
- Bottom tab bar on mobile for the public site. Slide-out sidebar for the admin panel on mobile, fixed sidebar on desktop.
- Empty-state cards with an illustration, one sentence, and one primary action.

## 5. Information architecture

### Marketing site (my-url.com)

- Landing, Features, Pricing, Sign in, Create your club.

### Tenant public site ({slug}.my-url.com)

- Home
- Teams: one roster page per team in this club
- Players: directory and player profile
- Matches: schedule, results and history, match detail
- Standings: per community
- Achievements: trophy cabinet and milestones
- News

### Tenant admin panel ({slug}.my-url.com/admin)

- Dashboard
- Matches: today's log, all matches, create match, enter result
- Players: list, add and edit, community registrations, availability board, stats and ratings
- Reports and analytics
- Opponents database
- Communities and tournaments (Club Admin and Owner)
- News and announcements
- Achievements manager
- Teams manager (Club Admin and Owner)
- Members and invites (Club Admin and Owner)
- Audit log
- Club settings: general, branding, seasons, export
- Billing and plan (Owner only)

### Platform admin (admin.my-url.com)

- Platform dashboard, Tenants (list and detail), Plans, Global communities catalog, Platform audit log.

## 6. Public screens (tenant site)

All public screens use the tenant's name, logo and accent color. Team and community lists are generated from the club's data.

### 6.1 Home

Purpose: answer 'What is happening today? How are we doing? What is new?'

1. **Top navigation:** club logo and name, links (Home, Teams, Players, Matches, Standings, Achievements). On mobile use a bottom tab bar with five icons.
2. **Club stats strip:** four stat tiles: overall win rate (with monthly trend), total matches played, active players (split by team), tournament titles.
3. **Today's fixtures:** 2 to 4 cards. Each shows the club's team vs opponent, time, community badge, team badge and stage. Live matches get an orange Live pill. Link: See full schedule.
4. **Community standings:** one row per community the club plays in, each with a progress bar and rank text like '2nd of 12 clubs'.
5. **Player of the week:** avatar, name, team, community badges, three mini-stats (matches, goals, average rating), five-match form dots.
6. **Recent results:** last 4 to 5 results. Row: date, opponent, score colored by result, community badge.
7. **News and announcements:** category icon, title, author, relative time.

Empty state for a new club: a welcome card explaining the page fills in as matches are logged.

### 6.2 Teams (roster)

- Tabs generated from the club's teams. If the club has one team, no tabs are shown.
- Team header: team name, color badge, win rate, record (W/D/L), current streak.
- Roster grid: player cards with avatar, in-game name, position, community badges, win rate, average rating.
- Filters: community, active/inactive.
- Recent form (last 10 as dots) and team achievements.

### 6.3 Player directory

Searchable list of all players in the club. Search bar, filters (team, community, position, active), sort (rating, win rate, goals, matches). Each row shows avatar, name, team badge, community badges, key stats.

### 6.4 Player profile

1. Header: avatar, in-game name, average rating pill, team, position, join date, community badges, active status.
2. Career stat tiles: matches played, win rate, goals, assists, each with a monthly trend.
3. Recent form: last 10 matches as W/D/L dots with a summary line.
4. Community registrations: each community with its community-specific player ID and status.
5. Performance chart: line chart of match rating over time with a dashed average line. Time filter: 30 / 60 / 90 days / season / all time.
6. Recent matches: opponent, competition, score, personal rating.
7. Skill attributes: horizontal bars (attacking, passing, dribbling, defending, consistency), admin-rated 0 to 100.
8. Achievements and milestones: trophies, goal milestones, win streaks, Player of the Week count.

Stats on a profile only count matches in this club. Real name and contact are never shown publicly.

### 6.5 Schedule

- Date strip (horizontal, scrollable) with today highlighted.
- Filters: team (All plus the club's teams), community.
- Match cards grouped by date and sorted by time, shown in the club's time zone.
- Toggle between list view and calendar view.

### 6.6 Results / match history

- Filters: team, community, tournament, season, result (W/D/L), opponent, date range.
- Result rows with color-coded score.
- Summary bar above the list: W/D/L counts for the current filter.

### 6.7 Match detail

- Scoreboard: club side vs opponent, score, date, time, community, tournament, stage.
- Lineup: club players who played, with goals, assists and rating.
- Notes or highlights from admin.
- Head-to-head record against this opponent.
- Walkover matches show a 'Walkover' tag with the awarded score.

### 6.8 Standings

- Tabs: one per community the club plays in.
- Table: rank, club, played, won, drawn, lost, goals for, goals against, points. The tenant club's row is highlighted.
- Tournament selector (many tournaments per community).
- Below: internal player leaderboard (top scorers, top rated, best win rate).

### 6.9 Achievements

- Trophy cabinet: grid of trophy cards (title, tournament, community, season, date, team).
- Club milestones timeline (100th match, win streaks, first title).
- Club progress charts: win rate by month, matches per month, goals for/against.

### 6.10 News

Card list with category, title, excerpt, date. Detail page with full text.

## 7. Tenant admin screens

All admin screens live at {slug}.my-url.com/admin and are scoped to one club. Team Managers only see their assigned teams everywhere.

### 7.1 Login

Centered card with the club logo and name, email, password, sign in, forgot password. The role is detected from the membership. If the user has no membership in this club, show 'You do not have access to this club' with a link to switch club or request access.

### 7.2 Admin dashboard

- Greeting with role and team scope (for example 'Team Manager, Main Team').
- Metric tiles: matches today, results pending entry, win rate this week, players unavailable today.
- Today's matches card list with quick actions: Enter result, Edit, Cancel.
- Needs attention list: matches played but result not entered, players with expired community registration, missing performance ratings, plan limit nearly reached (owners and admins).
- Quick actions: New match, Add player, Post news.
- Recent activity feed.
- Setup checklist card for new clubs (see 8.5), hidden once complete.

### 7.3 Create / edit match

Single-page form optimized for mobile.

| Field | Type |
| --- | --- |
| Team | Dropdown of the club's teams (segmented control if three or fewer; locked to the assigned team for a Team Manager with one team) |
| Community | Dropdown of the club's communities |
| Tournament | Dropdown filtered by community and current season |
| Stage | Dropdown: group, round of 16, quarter, semi, final, friendly |
| Opponent club | Searchable dropdown with 'Add new'; warns about similar existing names |
| Date and time | Pickers, shown in the club's time zone |
| Players assigned | Multi-select of eligible players: in the chosen team, registered in the chosen community, and available |
| Notes | Optional text |

Buttons: Save, Save and add another. Warn if a selected player is not registered in the community, is unavailable, or already has an overlapping match. Block duplicate matches (same team, opponent, date and time).

### 7.4 Today's match log

Timeline of today's matches across the admin's scope with status pills. Statuses: Scheduled, Live, Result pending, Completed, Postponed, Cancelled, Walkover. One-tap status change.

Status flow: Scheduled becomes Live when started, becomes Result pending when the match time has passed without a result, becomes Completed when a result is submitted. Postponed, Cancelled and Walkover can be set from Scheduled or Live.

### 7.5 Enter result (most important admin screen)

Designed for speed. One screen:

1. Match header recap (teams, community, time).
2. Score input: large stepper buttons for club goals and opponent goals.
3. Result auto-calculated (W/D/L) and shown as a colored pill.
4. Per-player rows for each club player who played: goals stepper, assists stepper, rating slider (1 to 10, step 0.5), optional minutes, clean sheet toggle for goalkeepers.
5. Optional: Man of the Match, notes, screenshot upload as proof.
6. Submit. Player stats, team stats and standing inputs update automatically.

Draft autosave: the form saves locally every few seconds and restores after a dropped connection. Submitting while offline queues the result and shows a 'Will send when online' state.

Walkover: choose which side received the walkover. The score is set from the tournament's walkover rule (default 3-0) and player ratings are not required. Walkovers count in the club's W/D/L but not in player match counts.

Results can be edited after submission. Every edit is written to the audit log and shows an 'edited' tag.

### 7.6 All matches

Table on desktop, cards on mobile. Filters by date range, team, community, tournament, status, result. Bulk export to CSV or PDF (plan permitting).

### 7.7 Player list and add/edit player

- List: avatar, in-game name, team, position, community badges, status, actions.
- Form fields: in-game name, real name (optional, private), phone or contact (private), team, position, join date, status, photo (optional), optional link to a user account (invite by email).
- Community registration sub-section: for each of the club's communities, a toggle, a community player ID and a registration status.
- Plan limit check: adding a player beyond the plan limit shows an upgrade prompt.
- Club Admin and Owner only: transfer between teams with a reason, recorded in history.

### 7.8 Community registration tracker

Matrix: rows are players, columns are the club's communities. Each cell shows a check mark with the ID, or a dash. Filter by team. Answers 'who can play in which tournament'.

### 7.9 Availability board

Players listed by team with a status for the selected day: Available, Unavailable, Maybe. Admins can edit all; players can edit their own (they need a linked account). Used when assigning players to matches.

### 7.10 Reports and analytics

- Date range and team filters.
- Charts: win rate trend (30/60/90 days), goals for vs against by month, matches per community, performance by community.
- Player improvement: pick a player to see the rating curve and change versus the previous period.
- Top performers table and head-to-head records against frequent opponents.
- Export CSV and PDF (Club and Pro plans).

### 7.11 Opponents database

List of opposing clubs with community, matches played, club record (W/D/L), last played date, and private scouting notes. Opponent detail shows full head-to-head history. Adding an opponent shows a similar-name warning (for example 'Dark Kings' vs 'DarkKings') and offers to merge duplicates.

### 7.12 Communities and tournaments (Club Admin and Owner)

- Communities: choose from the global catalog (COBEG, EFCOB, GKEC and others) or create a custom community. Set a display color and logo.
- Tournaments within a community: name, season, format, start and end dates, status, walkover rule.
- The club's standing entries for each tournament.

### 7.13 News and announcements

Rich text editor with title, category (match, signing, tournament, general), image, publish toggle, pin to home toggle.

### 7.14 Achievements manager

Add trophies and milestones, link to a team, season and optionally specific players. Set Player of the Week (auto-suggested from highest average rating, admin confirms).

### 7.15 Teams manager (new, Club Admin and Owner)

List of the club's teams with name, color, logo, player count, assigned managers. Create, rename, recolor, archive. Archived teams keep their history but are hidden from forms. A club always keeps at least one active team.

### 7.16 Members and invites (new, Club Admin and Owner)

- List of members with role, team assignments, status, last active.
- Invite by email with role and team assignment. Invites expire after 7 days and can be resent or revoked.
- Change role, change team scope, deactivate. Only owners can create or remove other owners. The last owner cannot be removed.

### 7.17 Audit log

Table: timestamp, user, action (created, edited, deleted), entity, before and after values. Filter by user, action, entity, date. Owners and admins see everything in the club; Team Managers see only their own actions. Logs are retained for the plan's retention period.

### 7.18 Club settings (new)

Tabs: General (name, slug, time zone, language), Branding (logo, accent color, default theme, live preview), Seasons (create, close, set current), Privacy (public or private site, which sections are public), Data (export all data as CSV), Danger zone (transfer ownership, delete club, Owner only).

### 7.19 Billing and plan (new, Owner only)

Current plan, usage against limits (players, teams, admins), upgrade and downgrade, payment method, invoices. The first version can be a manual-payment stub with plan changes done by platform admin.

## 8. Marketing, onboarding and platform screens (new)

### 8.1 Landing page (my-url.com)

Hero ('Run your eFootball club in one place') with a Create your club button, three to four feature blocks (matches and results, player stats, standings, public club site), a sample club screenshot, pricing preview, FAQ, footer.

### 8.2 Pricing

Three plan cards (Free, Club, Pro) with limits and features, monthly toggle, and a comparison table.

### 8.3 Sign up and sign in

Email, password, confirm. Email verification before creating a club. Central sign in lists the user's clubs and redirects to the chosen club's subdomain.

### 8.4 Create club wizard

Three steps with a progress indicator.

1. **Club basics:** club name, subdomain field showing '.my-url.com' with a live availability check and URL preview, time zone, language.
2. **Branding:** logo upload (or initials fallback), primary color picker with contrast check, default theme, live preview of the club header.
3. **Structure:** add first team (name, color), pick communities from the catalog (COBEG, EFCOB, GKEC, or add custom).

On finish: create the tenant, make the user its owner, open the dashboard with the setup checklist.

### 8.5 Post-setup checklist

Card on the dashboard: add players, register players in communities, create the first match, invite an admin, customize branding. Each item links to its screen and ticks off automatically.

### 8.6 Club switcher

Header dropdown listing the user's clubs with logos and roles, plus Create new club. Switching redirects to the other subdomain.

### 8.7 Platform dashboard (admin.my-url.com)

Tiles: total clubs, active clubs this week, new clubs this month, matches logged this week. Chart: new clubs per week. List: clubs near plan limits and clubs past due.

### 8.8 Tenant list

Table: club name, slug, plan, status, owner email, players, matches, created date, last active. Search and filters by plan and status. Row actions: view, suspend, restore.

### 8.9 Tenant detail

Overview, usage against plan limits, members, billing status, activity, and actions: change plan, suspend or restore, impersonate owner (logged and bannered), schedule deletion, export data.

### 8.10 Plans manager

Edit plan names, prices and limits.

### 8.11 Global communities catalog

Create and edit the shared list of communities (name, logo, default color, region). Clubs pick from here; clubs can also create private custom communities.

### 8.12 Platform audit log

Platform-level actions: suspensions, plan changes, impersonation sessions, catalog edits.

## 9. Core data model

Every club-owned entity has a tenant\_id. Fields marked private are never returned by public queries.

### Platform-level entities

- **User:** id, email, password hash, name, status. Global identity only.
- **Tenant:** id, name, slug, previous slugs, logo, primary color, default theme, time zone, language, plan id, status (trial, active, past due, suspended, deleted), owner user id, public flag, created at, deleted at.
- **Plan:** id, name, price, limits (teams, players, admins, matches per season), feature flags.
- **Subscription:** tenant id, plan id, status, period start, period end, payment reference.
- **GlobalCommunity:** id, name, logo, default color, region.
- **PlatformAuditLog:** id, platform admin id, action, tenant id, details, timestamp.

### Tenant-level entities (all include tenant\_id)

- **Membership:** id, tenant id, user id, role (club owner, club admin, team manager, player), team ids, status, invited by, joined at.
- **Invite:** id, tenant id, email, role, team ids, token, expires at, status.
- **Team:** id, tenant id, name, color, logo, active.
- **Player:** id, tenant id, team id, in-game name, real name (private), contact (private), position, join date, status, photo, linked user id (optional), skill attributes (five values and last-updated date).
- **Community:** id, tenant id, global community id (optional), name, logo, color.
- **PlayerCommunityRegistration:** id, tenant id, player id, community id, community player id, status, registered date.
- **Season:** id, tenant id, name, start date, end date, is current.
- **Tournament:** id, tenant id, community id, season id, name, format, start date, end date, status, walkover rule.
- **Opponent:** id, tenant id, club name, community id (optional), private notes.
- **Match:** id, tenant id, team id, community id, tournament id, stage, opponent id, scheduled datetime (UTC), status, club score, opponent score, result (derived), is walkover, notes, proof image, created by, updated by, edited flag, deleted at.
- **MatchPlayer:** id, tenant id, match id, player id, goals, assists, minutes, clean sheet, rating (1 to 10), man of the match flag.
- **Standing:** id, tenant id, tournament id, club name, played, won, drawn, lost, goals for, goals against, points, source (manual or computed).
- **Achievement:** id, tenant id, type (trophy, milestone, award), title, description, team id, tournament id, season id, date, linked players.
- **Availability:** id, tenant id, player id, date, status.
- **News:** id, tenant id, title, body, category, image, published, pinned, author id, published at.
- **AuditLog:** id, tenant id, user id, action, entity type, entity id, before, after, timestamp.
- **TransferHistory:** id, tenant id, player id, from team id, to team id, date, reason, approved by.

### Relationships

- A User has many Memberships, at most one per tenant.
- A Tenant has many Teams, Players, Communities, Seasons, Tournaments, Opponents and Matches.
- A Player belongs to one Tenant and one Team, and has many Community Registrations (one per community).
- A Match belongs to one Team, Community, Tournament and Opponent, all within the same tenant.
- A Match has many MatchPlayer rows.
- A Tournament belongs to one Community and one Season.
- A person who plays for two clubs has two Player rows, one per tenant, optionally linked to the same User.
- A Player's statistics are always computed from MatchPlayer rows within the tenant, never typed in manually.

### Isolation rules

- Row-level security on every tenant table, keyed by tenant\_id and membership.
- Team Manager access additionally checks team id.
- Standings for other clubs in a tournament are entered manually (their matches are not in the system). The club's own row is computed from its matches and may be overridden by an admin with a logged reason.

## 10. Key user flows

1. **Create a club:** sign up, verify email, run the create-club wizard, land on the dashboard with the setup checklist. The public site is live at the new subdomain immediately.
2. **Daily match day (admin):** open dashboard, see today's matches, tap a match once played, enter score and player stats, submit. Dashboard and public site update instantly.
3. **Schedule a match:** create match, choose team, community and tournament, select only eligible and available players, save. The match appears on the public schedule.
4. **Onboard a player:** add player, assign team, tick the communities they are registered in with their IDs, save. The profile page goes live. Optionally invite the player by email so they can set availability.
5. **Invite an admin:** open Members, invite by email with role and team scope, the invitee accepts and signs in on the club's subdomain.
6. **Track improvement (visitor or admin):** open a player profile, choose a time range, read the rating chart and recent form.
7. **Transfer player:** Club Admin opens the player, chooses transfer, selects the new team, gives a reason, confirms. History is logged.
8. **End of season:** Club Admin closes the season. The previous season stays viewable through the season filter and a new one starts.
9. **Upgrade plan:** a club reaches a limit, sees the upgrade prompt, the owner opens Billing and changes plan.
10. **Suspend a club (platform):** platform admin opens the tenant, chooses suspend with a reason. The public site shows a notice, admins become read-only.
11. **Join a second club:** a signed-in user opens the club switcher and creates a new club, or accepts an invite to another club.

## 11. Business rules and calculations

### Match and player rules

- Result: win if the club score is higher, draw if equal, loss if lower.
- Win rate = wins divided by matches played, shown as a whole percentage.
- Player average rating = mean of that player's match ratings in the selected range.
- Improvement = average rating of the selected period minus the previous equal period.
- Form = the last 10 completed matches.
- Win streak = consecutive wins, reset by a draw or loss.
- A player can only be assigned to a match if registered in that match's community and belonging to that match's team.
- Walkovers use the tournament's walkover rule (default 3-0). They count in the club's record but not in player match counts, goals or ratings.
- Player of the Week = highest average rating among players with at least 2 matches that week. If nobody qualifies, fall back to the highest average rating with at least 1 match.
- Completed results can be edited, but edits are logged and show an 'edited' tag.
- Matches and players are soft deleted so statistics can be rebuilt.

### Tenant rules

- Slugs are unique platform-wide, follow the format and reserved-word rules in 2.3, and can change only through the controlled flow.
- Every query on club data is filtered by tenant. Cross-tenant references are rejected.
- Statistics are per club. A person's performance in one club never appears in another.
- Team Managers only see and edit rows for their assigned teams.
- A club always has at least one owner and at least one active team.
- Plan limits are checked on create. Reaching a limit blocks new items and shows an upgrade prompt. Existing data is never deleted by a downgrade; the club becomes read-only for the exceeded item until it is back under limit.
- Suspended clubs: public notice, read-only admin, data retained.
- Deleted clubs are soft deleted for 30 days and then permanently purged. Owners can export all data at any time.
- Every create, edit and delete by an admin is written to the club's audit log. Platform actions go to the platform audit log.
- Impersonation by platform admin is always logged and shown as a banner.
- Invites expire after 7 days.
- Private fields (real name, contact, scouting notes) are visible only to admins with access to that team.
- All times are stored in UTC and shown in the club's time zone (default Asia/Dhaka).

### Standings

Standings for other clubs are entered manually per tournament. The club's own row is computed from its logged matches. An admin can override it with a logged reason.

## 12. States and edge cases to design

- **Empty states:** brand-new club with no teams, players or matches; no matches today; no results yet; new player with no stats; no achievements; no news. Each has one sentence and one primary action.
- **Loading skeletons** for cards and charts.
- **Error states:** failed save, no connection (mobile users on weak networks), draft restored banner, queued submission indicator.
- **Tenant states:** club not found, club suspended, club deleted pending purge, private club (login required), past-due banner for owners.
- **Match statuses:** scheduled, live, result pending, completed, postponed, cancelled, walkover.
- **Validation:** duplicate match, similar opponent name, player not registered, player unavailable, scheduling overlap for the same player, slug taken or reserved, invalid color contrast.
- **Plan limit states:** limit reached prompt, near-limit warning, read-only after downgrade.
- **Permission denied page** for users opening another team's data or an admin page without a role.
- **Session states:** signed in as a different club's member, expired invite, invite already used.
- **Inactive players** shown dimmed with an 'Inactive' badge.
- **Archived teams** shown with an 'Archived' badge in history, hidden from forms.

## 13. Responsive behavior

- **Mobile (390px):** single column, bottom tab bar (public), hamburger drawer (admin), stat tiles in a 2 by 2 grid, tables become stacked cards, club switcher inside the drawer.
- **Tablet (768px):** two columns, side drawer.
- **Desktop (1280px and up):** top nav (public), fixed left sidebar (admin), multi-column dashboards, full tables. Platform admin is desktop-first with a usable mobile view.
- Minimum tap target 44px. Large steppers and sliders on result entry.
- Marketing site follows standard responsive landing page patterns, mobile first.

### Accessibility

- W/D/L dots include letters, so meaning never relies on color alone.
- Tenant accent colors must pass a contrast check against the background before saving.
- All interactive elements are keyboard reachable with visible focus.

## 14. Suggested technology (for reference)

- **Frontend:** Next.js with middleware for subdomain routing, hosted on Vercel with a wildcard domain (\*.my-url.com).
- **Backend:** Supabase (PostgreSQL, authentication, row-level security, storage, real-time updates).
- **Tenancy:** shared database and schema with tenant\_id and RLS. Composite indexes start with tenant\_id. Storage paths are keyed by tenant.
- **Auth:** one global user table plus memberships. Cookies scoped to the exact subdomain.
- **Billing:** start with manual plan changes, then add a Bangladesh-friendly gateway (bKash or SSLCommerz) or Stripe.
- **Testing:** automated cross-tenant isolation tests on every deploy.
- **Later:** Bangla language toggle (text kept in translation files from day one), push notifications for match reminders, custom domains for Pro clubs.

## 15. Build phases

### Phase 0: Foundation

Tenant table, wildcard subdomain routing, memberships and roles, RLS on every table, isolation tests, seed script that creates a tenant, platform admin skeleton.

### Phase 1: MVP

Sign up, create-club wizard, club settings and branding, teams manager, player registry with community IDs, match create and result entry (with draft autosave), tenant home page, player profile, match history. Launch BOD as tenant number one.

### Phase 2

Members and invites, standings, team pages, news, availability board, achievements, reports, platform tenant list and detail, plan limits, global communities catalog.

### Phase 3

Opponents database with duplicate detection, audit log screens, exports, Player of the Week automation, Bangla language, billing integration, custom domains, private clubs.