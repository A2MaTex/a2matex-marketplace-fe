# A2MaTeX Marketplace Web — UI/UX Redesign Plan

Status: **Draft for approval (all questions answered)** · 30/11/2026 · Scope: `code/a2matex-marketplace-fe`

## 1. Decisions (agreed with the user)

| Topic | Decision |
|---|---|
| Goal | Full UX overhaul: navigation, page layouts, flows and visual style |
| Areas | Public marketplace, Customer profile/wallet, Publisher Hub, Admin Hub |
| Timing | Review 1.1 is done; start now |
| Visual direction | Light **and** dark themes, user toggle; **light is the default** for first-time visitors |
| Brand | Keep the logo; refine the cyan/teal into a calmer palette that works in both themes |
| Components | Keep **CSS modules**; build our own design tokens and shared components (no UI library, Tailwind stays unused) |
| Fonts | **IBM Plex Sans** (UI) + **JetBrains Mono** (versions, hashes, IDs, prices), self-hosted |
| Icons | Keep the current mixed react-icons sets (no standardization in this redesign) |
| Prices | Keep VND as the API returns it ("31.000 ₫"); Coin shown only in wallet/top-up |
| Design guidance | Use the `ui-ux-pro-max` skill (installed in `.claude/skills/`) for UX rules and the pre-delivery checklist |
| Limits | **Frontend only.** Existing backend APIs only; pages, navigation and routes may change |
| Responsive | Desktop + tablet designed; public pages and profile fully responsive; hubs usable on phone (no broken layout) |
| Stub pages | Build placeholder pages **where an API already exists**; others get a clean "not available yet" state |
| Deliverable now | This written plan (no mockups) |
| Implementation | Claude implements on a new branch, one PR per phase; commit/push only when asked |

## 2. Current state (findings)

- Dark-only "neon tech" look; `src/index.css` still holds Vite template variables (`--accent: #aa3bff`, purple) next to page styles; `prefers-color-scheme` used in one place only.
- ~73 CSS module files with locally repeated colors, radii and spacing; only 5 shared components (`Avatar`, `Button`, `Input`, `Loading`, `Modal`).
- Three separate status badges (`StatusBadge`, `ReleaseStatusBadge`, `SubmissionStatusBadge`) with different styles.
- Home page shows very large product cards (2 per row), no filters/sort beside search.
- `ProfilePage.jsx` is one 673-line page holding account, products, wallet and top-up.
- Admin Hub: Review Queue, Users, Revenue/Payout, Violations, Audit are 3–5 line placeholders; header "Admin Hub" link goes to Permission & Role.
- Publisher Hub: Payment and Statistics are placeholders.
- Admin and Publisher use different layouts (`AdminLayout` vs `PublisherHubLayout`).
- Prices are shown in VND (`formatVnd`, "31.000 ₫"); decided to keep this.

## 3. Design system (Phase 1)

### 3.1 Tokens — `src/styles/tokens.css`
- Theme set by `data-theme="light|dark"` on `<html>`; default = **light** (system preference is not used); choice saved in `localStorage` (small zustand store `useThemeStore`), applied before first paint (inline script in `index.html`) to avoid a flash.
- **Color** (semantic names only, never raw hex in modules):
  - `--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-text-inverse`
  - Brand teal scale `--brand-50 … --brand-900`, mapped to `--color-primary`, `--color-primary-hover`, `--color-primary-soft`
  - Status: `--color-success`, `--color-warning`, `--color-danger`, `--color-info` (+ `-soft` backgrounds)
  - All text/background pairs meet WCAG AA (4.5:1) in both themes.
- **Type:** IBM Plex Sans 400/500/600/700 for UI, JetBrains Mono 400/500 for technical values; `.woff2` files self-hosted in `src/assets/fonts` with `font-display: swap` (no Google Fonts request); fallback `system-ui, 'Segoe UI', sans-serif`; scale 12/14/16/18/20/24/30/36; body 15–16 px (current 18 px is too large for dense hubs).
- **Spacing** 4 px scale (`--space-1` … `--space-12`); **radius** 6/10/16/full; **shadow** sm/md/lg (softer in dark); **focus ring** `--focus-ring` used by every interactive element.
- **Layout:** content max-width 1280 px; breakpoints 640 / 768 / 1024 / 1280.

### 3.2 Shared components — `src/common/components/ui/`
Button (primary/secondary/ghost/danger, sizes, loading), IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, FormField (label + help + error), SearchInput, Badge + **one StatusBadge** with a status→tone map (replaces the three badges), Card, Tabs, Table (sticky header, sort, row actions, loading/empty/error rows), Pagination, Dialog (replaces `Modal`), ConfirmDialog, Drawer, Toast, Tooltip, DropdownMenu, Avatar, Skeleton, EmptyState, ErrorState, PageHeader (title, description, actions, breadcrumbs), StatCard, Stepper, ThemeToggle.

Each component: keyboard accessible, visible focus, works in both themes, English-only text.

### 3.3 Cleanup
Replace leftover Vite template CSS in `index.css`/`App.css` with a small `reset.css` + `tokens.css` + `globals.css`.

## 4. App shell and navigation (Phase 1)

- **Public header:** logo · Marketplace · Desktop Launcher · Studio · global search · Coin balance chip (opens Wallet) · theme toggle · account menu (Profile, My products, Orders, Wallet, Publisher Hub*, Admin Hub*, Sign out). *Shown by role/permission as today.
- **Mobile header:** hamburger drawer with the same items.
- **Footer:** Terms, Privacy, Launcher/Studio downloads, copyright.
- **One `HubLayout`** shared by Publisher Hub and Admin Hub: collapsible left sidebar with grouped items, top bar (hub name, theme toggle, account menu, "Back to Marketplace"), `PageHeader` with breadcrumbs. On tablet the sidebar collapses to icons; on phone it becomes a drawer.
- "Admin Hub" entry goes to an Admin overview (Review Queue first) instead of Permission & Role.
- Route paths stay as they are; new pages are added as sub-routes only where needed (e.g. `/profile?tab=wallet`, `/admin/users/:userId`).

## 5. Per-area UX changes

### 5.1 Public marketplace (Phase 2)
- **Home:** compact hero (one line + search), then catalog: filter bar (category/tag, price type, sort: newest / popular / price), product grid 4 → 3 → 2 → 1 columns, smaller cards (icon/cover, name, publisher, short description, price, latest version, compatibility badge), skeleton loading, empty state for "no results", pagination kept.
- **Product detail:** two columns — left: media gallery, tabs *Overview / Versions & release notes / Requirements* (runtime compatibility, capabilities, supported devices); right: **sticky purchase panel** (license tiers, price, buy/get button, entitlement limits: Windows machines, concurrent emulators, duration). Owned state shows "Owned · Open in Launcher" and entitlement expiry instead of buy. Publisher card links to publisher page.
- **Public publisher page:** header (avatar, name, joined date, product count), product grid with the same card.
- **Launcher / Studio pages:** one shared download layout: what it does, download button with version + size + SHA-256, system requirements, short "how it fits" (Studio → Marketplace → Launcher) diagram, changelog of releases from the existing launcher/studio release APIs.
- **Auth (login, register, forgot password):** one split layout (brand panel + form), inline validation, password visibility toggle, consistent error banners.
- **Legal pages:** readable document width, sticky table of contents, version/effective date.

### 5.2 Customer profile & wallet (Phase 3)
Split `ProfilePage` into tabs (URL `?tab=` so links work):
1. **Account** — avatar, display name, email, change password, become publisher (existing `ActivatePublisherModal` flow, restyled as a card with terms).
2. **My products** — entitlements list: product, tier, expiry, machine/emulator limits, status, "Open in Launcher" / "View product".
3. **Orders** — table with status and order detail drawer.
4. **Wallet** — Coin balance, Top up (existing VietQR/SePay `TopUpModal`, redesigned as a step flow: amount → QR → waiting → done), transaction history with filters.

### 5.3 Publisher Hub (Phase 4)
- **Overview (Statistics)** — new, from `publisher-earnings/summary`: earnings, products, pending submissions, latest releases, quick actions.
- **Lifecycle stepper** visible on a product: Project → Product listing → Submission → Release, with current state and next action — makes the Studio → Web → Admin → `.a2m` flow obvious.
- **Projects / Products / Submissions / Releases:** same master–detail pattern for all four (searchable list on the left or table, detail on the right), unified StatusBadge, consistent empty states with the next action ("Create your first product").
- **Product editor:** sectioned form (Listing info, Media, Pricing & license tiers, Visibility) with sticky save bar and unsaved-changes guard.
- **Workflow preview:** React Flow canvas themed for light/dark (`colorMode`), node drawer restyled.
- **Payment** — new, from `publisher-earnings` + `withdrawals`: Coin balance, earnings history, request withdrawal, withdrawal status list.

### 5.4 Admin Hub (Phase 5)
Sidebar groups: *Moderation* (Review Queue, Violations), *Users & Access* (Users, Permissions & Roles), *Finance* (Revenue & Payouts), *Platform* (Terms, Launcher Releases, Audit Log).
- **Review Queue** — new: pending submissions table → detail with listing snapshot, scan results, workflow preview, approve/reject with reason (`PUT submissions/:id/review`).
- **Users** — new: table with search/filter by role/status, user detail with wallet (`admin/users/:id/wallet`) and lock/unlock (`PUT admin/users/:id/status`).
- **Revenue & Payouts** — new: withdrawal requests (approve / reject / mark paid), wallet transactions, reconciliation view, manual Coin grant.
- **Permissions & Roles, Terms, Launcher Releases** — restyled with shared Table/Dialog/Form components (no behavior change).
- **Violations, Audit Log** — no API yet → EmptyState "Not available yet".

## 6. Phases and done criteria

| Phase | Content | Done when |
|---|---|---|
| 0 | Create branch `feat/khuyentv-ui-redesign` from FE `main` (after checking that `fix/khuyentv-profile-publisher` is merged or deciding to base on it) | Branch exists, app runs |
| 1 | Tokens, theme toggle, shared components, header/footer, HubLayout | Every existing page renders with new shell in both themes, no visual regressions that block use |
| 2 | Public marketplace + auth + legal | Pages in §5.1 done |
| 3 | Profile & wallet | Tabs in §5.2 done |
| 4 | Publisher Hub | §5.3 done incl. Overview and Payment |
| 5 | Admin Hub | §5.4 done incl. Review Queue, Users, Revenue & Payouts |
| 6a | Admin Hub pages rebuilt on the UI kit | Every admin page in §13.2 uses the shared components; no page-local table, tab or dialog code left |
| 6b | Publisher Hub: master–detail + product editor | §13.3 done: one master–detail layout for the four lists, sectioned editor with unsaved-changes guard |
| 6c | Final cleanup | §13.4 done: standard root font size, lint clean, docs updated |

One PR per phase into FE `main`. Each phase is checked before its PR:
- Run against the **local** backend (`localhost:9999`) only — never production (`a2matex-prod`).
- Screenshot check of every touched page in light + dark at 1440, 768 and 375 px.
- Loading, empty and error states shown for each data view.
- No Vietnamese text on screen (code comments excepted); `npm run lint` and `npm run build` pass.
- `ui-ux-pro-max` pre-delivery checklist: contrast 4.5:1 in both themes, visible focus, `prefers-reduced-motion`, hover transitions 150–300 ms, no horizontal scroll at 375 px.

## 7. Phase 1 notes (implemented)

- Branch `feat/khuyentv-ui-redesign` is a separate git worktree at `code/a2matex-marketplace-fe-redesign`, based on `origin/main` (5f06b28). `origin/main` already has real Admin pages for Users, Publishers, Products, Entitlements, Wallet Transactions, Submissions, Studio Releases and System Settings, so Phase 5 is smaller than §5.4 assumed: Review Queue, Revenue/Payout, Violations and Audit are still placeholders.
- **Theme rollout:** 76 legacy CSS modules hard-code ~4,260 dark colors. To avoid half-light pages, a page only follows the user's theme once its route is listed in `src/common/theme/themeReadiness.js` (and the inline script in `index.html`); every other page is forced dark and the theme toggle is hidden there. Each phase adds its routes. *(Done after Phase 5: every route is themed, so the list, `themeReadiness.js`, was removed and the toggle shows everywhere.)*
- The root font size stays 18px/16px until all pages are migrated (legacy modules use `rem`); tokens use `px`.
- Light-theme logo variant: `src/assets/text-logo-light.svg` (white "MaTe" letters recolored to navy).
- Dev-only style guide at `/design-system` (not in production builds).
- New shared components live in `src/common/components/ui/`; the old `common/Button` and `common/Input` stay until their pages are migrated.

## 8. Phase 2 notes (implemented)

- Themed routes now: `/`, `/products/*`, `/publishers/*`, `/launcher`, `/studio`, `/terms`, `/privacy`, `/login`, `/register`, `/auth/*` (exact-path support added for `/`).
- Home: hero with search, product video and the Studio → Marketplace → Launcher steps; 4-column catalog (12 per page). **No category/sort filters** — the catalog API only supports `q`, `page`, `limit`.
- Product detail: sticky purchase panel with the plan picker inside it; tabs Overview / How to use / Requirements. Purchase confirmation and top-up dialogs moved to tokens and the new Button/FormField.
- Publisher page: profile, bio, links. **No product list** — the public publisher API doesn't return products.
- Launcher and Studio pages share `components/download/DownloadPage` + `useDesktopRelease` (version, release date, release notes from the API). Removed unverifiable copy: "450+ tools", "30-day offline mode", fake launcher mockup; fixed the Vietnamese "180 MB cho Launcher core".
- Auth: one split layout, `TextField`/`PasswordInput` added to the UI kit, password-reset success message on sign-in, admin sign-in lands on `/admin/submissions`.
- Shared long-text styles in `src/styles/prose.module.css`.
- Found while testing (not caused by the redesign): the local backend returns 404 for `GET /entitlements/me` and `GET /orders/me`, so product pages show "Retry access check" when signed in.

## 9. Phase 3 notes (implemented)

- Account area: `features/profile/components/account/AccountLayout` (avatar, name, roles, balance + Top up) with tab links Profile / My products / Orders / Wallet. Routes kept; **new route `/wallet`** (signed-in only) on `GET /wallet-transactions`.
- Profile: personal info, links, photo, password in cards; sticky save bar that tracks unsaved changes; publisher call-to-action rewritten (removed the inaccurate "85% payout / DRM Enclave / .exe" copy, fake "2FA: ACTIVE" and "VERIFIED" badges, and "Available Fuel … CR").
- My products cards, Orders table (click a row for detail), Order detail cards; commerce badges/pagination/states now use the shared UI kit.
- Avatar upload and publisher-activation modals moved to tokens; Publisher Terms HTML in the activation modal is now sanitized with DOMPurify.
- Balance is labelled VND everywhere (header chip now opens `/wallet`).
- Checked on 08/12/2026 against a freshly reset local database (all migrations applied).

## 10. Phase 4 notes (implemented)

- Publisher Hub is themed (light + dark): `/publisher` added to the themed prefixes. About 1,200 hard-coded colours in 20 publisher CSS modules were mapped to tokens (surfaces, borders, text, status colours, focus rings); React Flow uses `colorMode` and themed edges, minimap and dots.
- **New Overview** (`/publisher/overview`, the hub's home): balance, net earnings, live products, waiting for review; a "Publishing flow" card (Studio → Product → Submission → Release) with counts, the current step and what to do next; latest 5 submissions. Counts come from the existing list APIs (`totalItems`).
- **New Earnings & payouts** (`/publisher/earnings`, replaces the Payment and Statistics placeholders, old URLs redirect): summary cards from `GET /publisher-earnings/summary`; Sales tab from `GET /publisher-earnings`; Withdrawals tab from `GET /withdrawals/me`; Request withdrawal dialog (`POST /withdrawals` with an `Idempotency-Key` per set of details); cancel a pending request (`POST /withdrawals/:id/cancel`). Bank account numbers are masked in the list. The balance in the header updates from `balanceAfter`.
- Sidebar regrouped: Home / Publishing flow / Money.
- Project, product, submission and release badges now use the shared `StatusBadge`.
- Fixed: version inputs on Create submission overflowed their card (no `box-sizing`); the workflow viewer's loading screen used the removed placeholder.
- Removed dead code: `PublisherHub.jsx` and the components only it used (`ProductForm`, `ProjectSidebar`, `ProjectItem`, publisher `LicenseTier`, `GalleryUpload`, `IconUpload`, `usePublisherData`, `useProductForm`) — its imports pointed at paths that no longer exist.
- **Not done in Phase 4:** sectioned product editor with an unsaved-changes guard, and one master–detail pattern for the four lists. The existing pages keep their layout; they are only themed.
- Backend notes: the cooldown error drops `nextAllowedAt` (the FE shows the time if it arrives); the publisher withdrawal list returns 403 `Error.PublisherNotActivated` until the account is activated.

## 11. Phase 5 notes (implemented)

- Admin Hub is themed (light + dark): `/admin` added to the themed prefixes (and the inline script in `index.html`). About 1,300 hard-coded colours in 14 admin CSS modules were mapped to tokens; solid red/green/blue buttons use `--color-text-inverse` so their labels stay readable in both themes.
- **New Withdrawals page** (`/admin/withdrawals`, replaces the Revenue & Payout placeholder; `/admin/revenue` redirects): counts To review / To pay / Paid; status tabs (To review, To pay, Paid, Rejected, Cancelled, All) on `GET /admin/withdrawals`; Approve (`POST …/approve`), Reject with a reason shown to the publisher (`POST …/reject`, pending or approved), Mark paid with the bank transfer reference (`POST …/mark-paid`). The dialog shows the full bank account so the admin can make the transfer; lists show it masked. Link to Wallet transactions for the ledger.
- Sidebar regrouped as in §5.4: Moderation (Submission Review, Product Releases, Publisher Moderation, Violations), Users & Access (Users, Roles & Permissions), Finance (Withdrawals, Wallet Transactions, Entitlements, Orders), Platform (Launcher/Studio Releases, Terms & Policy, System Settings, Audit Log). Violations, Orders and Audit Log have no API yet: shown as "Soon" in the sidebar, and `/admin/violations` and `/admin/audit` show a "Not available yet" state instead of the bare placeholder text.
- Review Queue already exists as Submission Review (`/admin/review-queue` redirects there); Users, Permissions & Roles, Terms, Launcher/Studio Releases keep their layout and behaviour and are only themed.
- Review pass after the first conversion (08/12/2026): translucent white overlays had become solid grey (icon circles on Ban user / Grant access), grey-blue colours had become blue (outline buttons, chips), and "soft" accents had become solid. The admin CSS was converted again from the original with those rules fixed. Every admin font size under 12px was raised (8–9px → 11px, 10–11px → 12px), since the old pages used 8–10px labels. An automatic check (text 4.5:1, icons 3:1, horizontal overflow) now passes on all admin pages, admin dialogs, and the Publisher Hub and customer pages, in both themes. Also fixed: workflow node accents (shared with the Publisher Hub), the product editor scrolling 36px sideways (missing `box-sizing`), Terms page height, and invented copy in the Draft terms dialog ("Staging environment", "Signed with Admin Key ID A2-SEC-KEY-9941").
- **Not done in Phase 5:** an admin dashboard (no aggregate API) and rebuilding the legacy admin pages on the shared Table/Dialog components.
- Backend defects found (logged, not fixed): `GET /admin/withdrawals` does not apply its query schema — a single `status=X` reaches Prisma as a string and returns 500 (the FE sends the status in list form, `status=X&status=X`, which works), and `page`/`limit` are ignored (always the first 10 rows). Pre-existing FE lint errors in `PermissionRolePage.jsx` (`setShowRevokeConfirm` is not defined — the revoke confirmation can crash) and `TermsPage.jsx` are unchanged.

## 12. 404, error page and cleanup (implemented)

- `src/features/system/pages/StatusPage.jsx`: `NotFoundPage` is a catch-all `*` route inside `AppLayout`, so unknown URLs get the header, footer and a "Page not found" message instead of React Router's developer screen. `RouteErrorPage` is the root `errorElement`: a standalone page (logo, "Something went wrong", Reload / Go to marketplace) shown when a page throws.
- Theme: all routes are themed, so the per-route allow-list (`themeReadiness.js` and its copy in `index.html`) is gone; the saved preference applies everywhere, including the 404 page.
- Removed dead code no route or component imported: the old `common/components/common` Button, Input, Modal and Loading; `ReviewSection` (ratings are out of MVP scope); the old `StudioPage`; `PublishToolPage`; `ReviewQueue` (the route redirects to `/admin/submissions`); the old `Sidebar`; `providers.jsx`; `useDebounce` / `usePagination`; and 8 orphaned CSS modules left from earlier phases. `common/Avatar` stays (still used).

## 13. Phase 6 plan (6a implemented, 6b and 6c not started)

### 13.1 Why

After Phase 5 every page follows light/dark and passes the contrast check, but most Admin pages and four Publisher lists were only **re-themed**: their CSS was converted to tokens, while each page still builds its own layout, table, tabs, dialogs and empty states. They look and behave slightly differently from the pages built on the UI kit (Withdrawals, Publisher Overview/Earnings, Wallet). Phase 6 rebuilds them on the shared components so the whole app is consistent, and removes the page-local code that duplicates the kit.

Rules (same as every phase): no behaviour change unless stated, no backend changes (missing or wrong API data is logged as a BE defect), English-only UI, tested against the local backend only.

### 13.2 Phase 6a — Admin Hub (one PR)

Target pattern, as on `AdminWithdrawalsPage`: `AdminPage` wrapper → `PageHeader` (eyebrow, title, actions) → optional `StatCard` row → `Tabs` for status filters → `Table` with `EmptyState` / `ErrorState` / `Skeleton` → `Pagination` → actions in `Dialog` / `ConfirmDialog` with `FormField` + `TextField` / `Textarea` / `Select` → result in a toast. Data loading goes through `useApiResource`.

Order by how often the page is used in the MVP flows (Publisher flow first):

| # | Page (route) | Size today (JSX / CSS lines) | Main work |
|---|---|---|---|
| 1 | Submission Review (`/admin/submissions`, detail, workflow) | 1,396 / 846 | Queue → `Tabs` + `Table` (fixes the tight columns after the Phase 5 font bump); detail as `Card` sections (listing snapshot, scan results, workflow preview); approve/reject in `ConfirmDialog` with a required reason |
| 2 | Product Releases (`/admin/products…`) | 1,566 / 791 | 6 dialog files → `Dialog`; release list → `Table` + `StatusBadge`; keep the JSON inspector as a `<pre>` in a `Card` |
| 3 | Publisher Moderation (`/admin/publishers`, detail) | 936 / 191 | `Table` + filters; detail with `Card`s; suspend/restore in `ConfirmDialog` |
| 4 | Users (`/admin/users`, detail) | 989 / 1,174 | `SearchInput` + role/status `Select` + `Table`; detail with wallet `StatCard`s; Ban user / Grant access in `Dialog` (the header buttons flagged in Phase 5 review) |
| 5 | Entitlements (`/admin/entitlements`) | 1,130 / 671 | 5 dialog files → `Dialog`; grant / revoke / extend forms on `FormField` |
| 6 | Wallet Transactions (`/admin/wallet-transactions`) | 409 / 46 | `Table` + filters + `Pagination` (small) |
| 7 | Roles & Permissions (`/admin/permission-role`) | 1,091 / 1,083 | Role list + permission matrix with `Checkbox`; **fix the existing bug**: `setShowRevokeConfirm` is called but never defined, so revoking crashes |
| 8 | Terms & Policy (`/admin/terms`) | 669 / 921 | Version list → `Table`; `CreateTermModal` → `Dialog` with `Textarea`; publish in `ConfirmDialog` |
| 9 | System Settings (`/admin/system-settings`) | 923 / 472 | Settings grouped in `Card`s with `Switch` / `TextField`; save bar like Profile |
| 10 | Launcher / Studio Releases (`/admin/launcher-releases`, `/admin/studio-releases`) | 602 / 350 (shared) | Upload/activate in `Dialog`; list → `Table` |
| 11 | Revenue & Products (`/admin/analytics`, from `feat/admin-analytics`) | 837 / 287 | Filters → `FormField`s, KPIs → `StatCard`; charts stay (Recharts, already themed); format numbers like the rest of the app (`VND`, `.` decimal) — coordinate with the branch owner first |

Expected result: roughly 6,000 lines of page CSS reduced to small layout-only modules. Each page is one commit so the PR can be reviewed page by page.

### 13.3 Phase 6b — Publisher Hub (one PR)

- **Master–detail layout** (`src/common/components/layout/MasterDetail.jsx`, new): searchable list on the left (selected row highlighted, `EmptyState` with the next action), detail on the right; on ≤768 px the list and detail become two screens with a Back button. Selection is kept in the URL (`/publisher/products/:productId`) so links and Back work. Applied to:
  - Projects (`ProjectsDraftsPage` + `ProjectDirectoryPane` / `ProjectDraftOverview`)
  - Products (`ProductsOffersPage` + `ProductDirectory`)
  - Submissions (`SubmissionsPage` + `SubmissionDirectory` / `SubmissionDetail`)
  - Releases (`ProductReleasesPage` + `ReleaseDirectory` / `ReleaseDetail`)
- **Product editor** (`ProductEditor`, 1,850 / 1,031 lines in `products/`): sections Listing info · Media (`ProductMediaSection` already exists) · Pricing & license tiers (`ProductOfferEditor`, `LicenseTier`) · Visibility, with a side nav that jumps between sections; sticky save bar showing unsaved changes; `useBlocker` guard when leaving with unsaved edits.
- **Lifecycle stepper** (`Stepper`) at the top of a product: Project → Listing → Submission → Release, with the next action.

### 13.4 Phase 6c — Final cleanup (small PR, or last commits of 6b)

- Root font size: `src/index.css` still sets `18px` (16px on small screens) for legacy pages. Only one real `rem` value is left, so the risk is text that inherits the root size without its own `font-size`. Switch to the token body size (`--text-md`), then run the screenshot and contrast scripts on every page and fix what shrinks.
- Lint: fix the pre-existing errors left after 6a in `common/components/common/Avatar.jsx`, `publisher/pages/hooks/useStaticImage.js` and `auth/pages/ForgotPasswordPage.jsx` (all setState in an effect); `npm run lint` passes with no errors. (`PermissionRolePage.jsx` and `TermsPage.jsx` were fixed in 6a.)
- Delete page-local components and CSS made unused by 6a/6b (same "nothing imports it" check as §12).
- Update this plan and hand the screen list to whoever updates the SRS wireframes and the Report 5 screen test cases.

### 13.5 Done criteria and checks

Same checklist as §6 for every rebuilt page (light + dark at 1440 / 768 / 375 px, loading/empty/error states, contrast 4.5:1, no horizontal scroll at 375 px except intended table scroll, lint + build), plus:
- Each admin action (approve, reject, mark paid, grant, revoke, suspend, publish term) is run once against the local backend and its result shown in a toast.
- No new hard-coded colours (`grep` for `#hex` / `rgb(` in changed CSS).
- Screenshots of every rebuilt page in `redesign-screenshots/<date>-phase6/`.

### 13.6 Known blockers to log, not fix

- `GET /admin/withdrawals`: one `status` value → 500, `page`/`limit` ignored (FE workaround in place).
- Backend crashes on a dropped Redis connection (unhandled `SocketClosedUnexpectedlyError`).
- `feat/admin-analytics`: `npm test` references a missing `scripts/register-test-aliases.mjs`.

### 13.7 Phase 6a notes (implemented)

Branch `feat/khuyentv-ui-redesign-phase6a`, one commit per page, in the §13.2 order.

- **Shared frame:** `admin/components/layout/AdminPage.module.css` holds the layout every rebuilt page uses (page width, toolbar, stat rows, detail layout with a sticky side column, `facts` / `fields` lists, timeline, avatar). Each page keeps only a small module for its own layout. `PersonAvatar` shows a profile image or initials. `RequireRole` now shows the shared 403 / checking-access pages.
- **Pattern:** hooks, models and API calls are unchanged. Status filters are `Tabs`, rows open the detail page on click, results show as toasts, and the copy is rewritten in plain English.
- **Behaviour fixes made along the way:**
  - Roles & Permissions: saving a role with no permissions crashed (`setShowRevokeConfirm` was never defined). It now asks for confirmation. `window.confirm` is replaced by kit dialogs, and the Edit Role / Clone buttons, which did nothing, are removed.
  - Terms: publishing asks for confirmation (it archives the current version). Dates use the English format instead of `vi-VN`. The editor follows the theme. The selected version is derived instead of set from effects, which fixes the lint errors.
  - Entitlements: the detail is a `Drawer`. The grant dialog keeps its two steps (fill in, then review what is sent).
  - Launcher / Studio releases: the wording changes from "Activate / Deactivate" to "Make live / Take offline", and the version rules are explained in plain words.
- **Analytics** (`/admin/analytics`): only the page chrome changed (filters, KPI `StatCard`s, chart `Card`s, ranking table). The queries, charts and number formatting (`30,00%`, `438.000 ₫`) are untouched until the branch owner agrees on a format.
- **Removed:** `UserManage.module.css` (1,174 lines), `AdminSubmissionReview.module.css`, `AdminProductGovernance.module.css`, `AdminPublisherModeration.module.css`, `RequireRole.module.css`, `CreateTermModal.module.css`, the old entitlement dialog shell and the submission filter/dialog components. Every other page CSS was replaced by a much smaller module.
- **Colours:** the one hard-coded colour is the white behind the VietQR image on System Settings, kept so the code scans in dark mode.
- **Checks:** lint is clean for every admin file and the build passes. Contrast and overflow audits run on all admin pages in light and dark. Every create/edit/confirm dialog was opened headlessly in both themes. Screenshots are in `redesign-screenshots/2026-12-09-phase6a/`.
- **Admin actions (09/12/2026, local backend):** ran through the UI, each ending in a toast. Screenshots are in `redesign-screenshots/2026-12-09-phase6a-actions/`.
  - Ban / unban a user.
  - Grant / revoke access.
  - Create a role, save its permissions, remove all, delete the role.
  - Save the commission setting.
  - Suspend / reactivate a product.
  - Block / unblock a publisher.
  - Request changes on a submission.
  - Mark a withdrawal paid.
  - Publish a term.
  - Fix made: the roles list showed "0 permissions" for roles whose count was not loaded.
- **Not run on purpose:** approving a submission (it starts a build) and uploading a Launcher/Studio release. Both write to the object storage the local backend uses, which is a Cloudflare R2 bucket and may be shared with production. Release lists are still unseen with data.
- **To log, not fix:**
  - Role permissions are cached in Redis with no expiry. After a DB reset the cache served an old permission list.
  - One seeded workflow revision has no `contentHash`, so its submission (`30e831e0…`) cannot be opened: the FE contract check rejects the whole response.
  - The submission page uses US date format ("Dec 8, 2026, 4:30 PM") while the other admin pages use "8 Dec 2026, 16:30".

## 14. Risks and open questions

- **Merge conflicts:** the redesign touches almost every page; other FE branches (`feat/admin`, `feat/publisher-hub`, …) should be merged first or frozen per phase.
- **Docs impact:** SRS III.2 wireframes (43 screens) and Report 5 test cases describing screens will be outdated after each phase — schedule an update after Phase 6 (§13.4).
- **New pages depend on API shapes** not yet used by the FE (earnings, withdrawals, admin users); any missing field is logged as a BE defect, not patched in FE.
