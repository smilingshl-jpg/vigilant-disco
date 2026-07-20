# UI/UX Audit — Don's Den (ai-study-coach)
_Audited: 2026-07-12 | Stack: React 18 + Vite + Tailwind + Framer Motion_

> **Visual audit note:** Playwright MCP was not configured at audit time. All findings are code-derived.
> To take screenshots: add `playwright` MCP to `~/.claude/settings.json` and re-run `/goal`.

---

## Quick Wins Applied (this session)

| Fix | Files Changed | Status |
|-----|--------------|--------|
| Animation durations slowed 40–50% | `tailwind.config.js`, `globals.css` | ✅ Done |
| PageTransition 0.2s → 0.4s | `PageTransition.jsx` | ✅ Done |
| Dashboard `py-12` → `py-6`, tab `mb-8` → `mb-4` | `Dashboard.jsx` | ✅ Done |
| Central `TAC_COLORS` constant | `constants/tac.js` → Profile, StudySession | ✅ Done |
| Hardcoded `#6366f1/#818cf8` gradients → CSS vars | 8 files | ✅ Done |

---

## Remaining Issues — Full Catalogue

### A. Error Handling — 3 inconsistent patterns
**Severity: High** | Affects every page

Current patterns found:
1. **Red toast** (Login, Register, ForgotPassword, ResetPassword, Feedback, Upload):
   ```jsx
   <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 px-3 py-2.5 rounded-xl">
   ```
2. **Inline ErrorCard** (StudySession.jsx:21-33) — a local component defined only here
3. **Bare `alert()`** (Admin.jsx) — blocks the UI thread
4. **Red border box** (TestMode.jsx:213) — different markup yet again

**UX problems:**
- Errors disappear only when user clears the form (no auto-dismiss)
- No toast notification system — errors are buried in forms
- `alert()` in Admin is inaccessible and can't be styled

**Fix — shadcn components:**
- Install **`Sonner`** (toast) for transient action errors (submit failed, upload error)
- Install **`Alert`** for persistent inline form errors (validation, server errors)
- Install **`Alert Dialog`** to replace `alert()` in Admin (confirm approve/reject)

**Files to update:** Login, Register, ForgotPassword, ResetPassword, Feedback, Upload, StudySession, TestMode, Admin

---

### B. Chat Interface — Custom bubbles, no scroll anchoring
**Severity: High** | File: `Chat.jsx`

Current issues:
- Custom bubble divs with role-based position switching (`justify-end` / `justify-start`) — no semantic markup
- `scrollIntoView({ behavior: 'smooth' })` on every message — jumpy on large history loads
- No "scroll to bottom" button when user scrolls up
- No timestamp display between message groups
- Starter questions grid disappears entirely (not preserved as empty state after first message)
- AI messages have different background from the rest of the dark theme (`var(--card-hi-bg)`)

**Fix — shadcn components:**
- **`Message`** + **`Bubble`** (new shadcn components): semantically correct chat messages with avatar, header, grouping
- **`Message Scroller`** (new shadcn): proper scroll anchoring — opens transcripts, follows streamed responses, loads history without jumping, "jump to bottom" button
- **`Marker`** (new shadcn): timestamp separators between message groups

**Files to update:** `Chat.jsx`

---

### C. File Upload — No attachment metadata, inconsistent status UI
**Severity: Medium** | File: `Upload.jsx`

Current issues:
- Upload queue items are custom `div` rows with manual icon/color mapping for file type (hardcoded hex: `#f87171` for PDF, `#818cf8` for DOCX, etc.)
- No file size display, no preview thumbnail for images
- Error state per-file is a small colored icon only — easy to miss
- No retry button on failed uploads
- Processing progress bar per document is a raw `div` with `width: X%` inline style

**Fix — shadcn components:**
- **`Attachment`** (new shadcn): each queued file becomes an Attachment component with media, metadata (name, size, type), upload state (uploading/done/error), and action buttons (retry, remove)
- **`Progress`**: replace inline progress divs with the semantic Progress component

**Files to update:** `Upload.jsx`

---

### D. Dashboard Tabs — Custom, not keyboard-accessible
**Severity: Medium** | File: `Dashboard.jsx:108-134`

Current issues:
- Tab bar is a `div` of `button` elements with inline `style` transitions — not a proper tab widget
- No `role="tablist"` / `role="tab"` / `aria-selected` attributes
- No keyboard navigation (left/right arrow keys don't move between tabs)
- Tab content areas have no `role="tabpanel"` or `aria-labelledby`

**Fix — shadcn component:**
- **`Tabs`** (shadcn): accessible tab widget with ARIA roles, keyboard nav, and animated indicator built in

**Files to update:** `Dashboard.jsx`

---

### E. Modals — Accessibility gaps
**Severity: Medium** | Files: StudySession, Dashboard, Lessons

Current issues:
- `Modal.jsx` exists but doesn't trap focus inside (keyboard users can tab out behind the overlay)
- No `role="dialog"` / `aria-modal="true"` / `aria-labelledby` on the modal container
- Leave-session confirmation modal (StudySession) is a generic Modal — should be a destructive Alert Dialog with red confirm button
- Onboarding modal (Dashboard) has no close-on-escape handler
- Lessons text viewer is an un-scrolled `whitespace-pre-wrap` block — no max height on the text content

**Fix — shadcn components:**
- **`Dialog`** (shadcn): replace Modal.jsx with the composable Dialog that handles focus trap, escape key, ARIA, and scroll lock
- **`Alert Dialog`** (shadcn): specifically for the leave-session confirmation (destructive action pattern — red confirm, gray cancel)

**Files to update:** `Modal.jsx` (replace implementation), `StudySession.jsx` (leave modal), `Dashboard.jsx` (onboarding)

---

### F. Lessons Accordion — Custom expand/collapse, no keyboard support
**Severity: Medium** | File: `Lessons.jsx`

Current issues:
- Each lesson item has a `useState` toggle per-item for expansion — no ARIA
- Expanded content (What/Why/How blocks) pushes page height uncontrolled
- Long lesson text content can extend far down the page with no height cap
- No smooth animation on expand/collapse — content appears/disappears instantly

**Fix — shadcn components:**
- **`Accordion`** (shadcn): replaces custom expand/collapse with animated, keyboard-navigable accordion
- **`ScrollArea`** (shadcn): wrap expanded lesson body so it scrolls internally (max-h ~200px) rather than pushing the page

**Additional fix needed:**
- `Lessons.jsx` is missing `<DashboardLayout>` and `<PageTransition>` wrappers — it renders its own nav header instead, breaking visual consistency
- Buttons use `bg-blue-600` hardcode — replace with `btn-primary` class

**Files to update:** `Lessons.jsx`

---

### G. Progress Bars — Raw div elements, no semantics
**Severity: Low** | Files: StudySession.jsx, TestMode.jsx

Current issues:
- TAC progress bar in StudySession is a `div` with stacked colored inline-width children
- No `role="progressbar"` or `aria-valuenow/aria-valuemin/aria-valuemax`
- Percentages aren't readable by screen readers

**Fix — shadcn component:**
- **`Progress`** (shadcn): semantic progress bar; use 4 stacked Progress bars with TAC color variants for the breakdown view

**Files to update:** `StudySession.jsx` (progress bar, ~line 473), `TestMode.jsx` (result score bars)

---

### H. Loading States — Inconsistent shimmer vs spinner vs nothing
**Severity: Low** | Multiple files

Current patterns:
- `Upload.jsx`: shimmer animation on processing documents (custom CSS class)
- `Dashboard.jsx`: no skeleton on lazy-loaded tabs — content just appears
- `FeedbackPanel.jsx`: `animate-pulse-soft` opacity flicker on loading state
- `Chat.jsx`: typing indicator (dots animation, custom CSS)

**Fix — shadcn components:**
- **`Skeleton`** (shadcn): replace shimmer divs with Skeleton placeholders (dashboard lazy tabs, feedback loading)
- **`Spinner`** (shadcn): replace custom dot/spin indicators for action-triggered loading states (form submits, grading)

**Files to update:** Dashboard (lazy tabs), FeedbackPanel, Upload

---

### I. TAC Type Labels — Plain styled text, no semantic badges
**Severity: Low** | Files: StudySession, QuestionCard, SavedQuestions, Dashboard

Current: TAC type shown as colored text spans with `.tac-badge` class (CSS-based styling, correct colors via `.tac-badge-K/A/T/C` classes — already in globals.css)

**Good news:** The `.tac-badge-K/A/T/C` CSS classes are already defined in globals.css with correct light/dark theming. This is a lower-priority upgrade.

**Fix — shadcn component:**
- **`Badge`** (shadcn): wraps the existing tac-badge classes for a semantic `<span>` with correct role and consistent sizing

---

### J. Missing Tooltips — Icon buttons have no accessible labels
**Severity: Medium** | Multiple files

Current issues:
- TopBar theme toggle: `title="Dark mode"` only (tooltip on hover only via browser default)
- RightSidebar action buttons: icon-only with no visible label or tooltip
- SkillRadar chart: no hover tooltips on data points
- Difficulty slider: no tooltip showing current difficulty value
- Bookmark button in QuestionCard: icon only
- Model selector dropdowns in Profile: label is present but purpose isn't described

**Fix — shadcn component:**
- **`Tooltip`** (shadcn): wrap all icon-only buttons and chart data points

**Files to update:** TopBar, RightSidebar, QuestionCard, Profile

---

### K. Empty States — Ad-hoc per-page implementations
**Severity: Low** | Files: SavedQuestions, Lessons, Chat

Current:
- SavedQuestions: `<p className="text-text-muted text-sm">` with icon — different markup per tab
- Chat starter grid: styled `div` buttons that vanish after first message (no "clear chat" empty state)
- Lessons: no empty state when no documents uploaded

**Fix — shadcn component:**
- **`Empty`** (shadcn): consistent icon + heading + description + optional CTA across all empty states

---

### L. Form Fields — Two different input patterns, no label association
**Severity: Medium** | Files: Login, Register, ForgotPassword, ResetPassword, Feedback, Profile

Current issues:
- Login/Register/Forgot/Reset: use `.input-underline` (bottom-border only) with `.panel-label` above (NOT `<label for>` — the label doesn't reference the input `id`)
- Profile/Chat: use `.input-field` (rounded, background) — completely different look
- No `htmlFor`/`id` pairing on any form field → screen readers can't associate label with control
- No visible focus indicators on `.input-underline` beyond `box-shadow: 0 0 0 3px`

**Fix — shadcn components:**
- **`Field`** (shadcn): composable label + control + help text with automatic `htmlFor`/`id` association
- **`Input`** (shadcn): consistent styled input that inherits from the design system
- **`Input Group`** (shadcn): for inputs with prefix/suffix (e.g., search bar in TopBar)

**Files to update:** Login, Register, ForgotPassword, ResetPassword, Profile, Feedback

---

### M. Select Dropdowns — Native unstyled `<select>` elements
**Severity: Low** | Files: Profile.jsx (model routing), StudySession.jsx

Current: Raw `<select>` elements with basic Tailwind classes — appearance differs from the rest of the design system in light mode especially (native OS styling bleeds through)

**Fix — shadcn component:**
- **`Select`** (shadcn): styled select with dropdown for AI model routing in Profile
- **`Native Select`** (shadcn): lighter-weight option that wraps native select with consistent design-system styling (lower LOC)

---

### N. Admin Page — Poor UX on actions
**Severity: Medium** | File: `Admin.jsx`

Current issues:
- `alert()` call for error feedback — blocks UI thread, can't be styled, accessibility failure
- No loading state on approve/reject API calls — double-click risk
- No confirm step before approve/reject
- Table of users has no hover state, no sorting, no search

**Fix — shadcn components:**
- **`Alert Dialog`**: "Are you sure you want to approve [name]?" before API call
- **`Sonner`** (toast): feedback on success ("John approved") and error ("Network error — try again")
- **`Spinner`**: show loading on the approve/reject button while API call is in flight
- **`Table`** (shadcn): replace the manual `div`-based user list with an accessible table

---

### O. Navigation Sidebar — No keyboard focus management
**Severity: Low** | File: `LeftSidebar.jsx`

Current: Custom sidebar with subject folder rows (`.folder-item`) and unit rows (`.unit-item`). No ARIA landmarks, no keyboard navigation between items, no focus ring visible in dark mode.

**Fix — shadcn component:**
- **`Sidebar`** (shadcn): composable sidebar with keyboard navigation, collapsible groups, and mobile-sheet variant (the current sidebar is hidden at `<lg` with no mobile replacement)

---

### P. StudySession Duplicate Handler Patterns
**Severity: Medium** | File: `StudySession.jsx`

Code issues (not component gaps):
1. `handleSelectOption` and `handleSubmit` — identical bodies, differ only in how `answer` is extracted → merge into `handleAnswer(answer)`
2. `handleSaveAndLeave` and `handleDiscardAndLeave` — same body, differ only in `completed` flag → merge into `handleLeave(completed)`
3. Progress bar denominator calculation repeated at lines 473 and 479 → extract to `const totalAnswered`

---

### Q. Breadcrumbs — Missing on deep pages
**Severity: Low** | Missing from: Lessons, SavedQuestions, Profile

Users can't tell where they are or how to navigate up, especially for users who deep-link to these pages.

**Fix — shadcn component:**
- **`Breadcrumb`** (shadcn): add under the TopBar (or as the first content element) on Lessons, SavedQuestions, Profile

---

## shadcn/ui Installation Guide

shadcn/ui is **not currently installed**. Before applying any component fixes:

```bash
cd frontend
npx shadcn@latest init
# Prompts:
#   Would you like to use TypeScript? → No
#   Which style would you like to use? → Default
#   Which color would you like to use as base color? → Slate
#   Where is your global CSS file? → src/styles/globals.css
#   Would you like to use CSS variables for colors? → Yes
#   Where is your tailwind.config.js? → tailwind.config.js
#   Configure the import alias for components? → @/components
#   Configure the import alias for utils? → @/lib/utils
```

**After init:** Map the existing CSS variables into shadcn's expected variable names in `globals.css`:
```css
/* Add to :root — shadcn variable aliases */
--background: var(--bg);
--foreground: var(--text);
--card: var(--surface-hi);
--card-foreground: var(--text);
--popover: var(--surface);
--popover-foreground: var(--text);
--primary: var(--primary);          /* already matches */
--primary-foreground: #ffffff;
--secondary: var(--surface-hi);
--secondary-foreground: var(--text-muted);
--muted: var(--surface-hi);
--muted-foreground: var(--text-muted);
--accent: var(--accent);
--accent-foreground: #ffffff;
--destructive: #ef4444;
--destructive-foreground: #ffffff;
--border: var(--border);
--input: var(--surface-top);
--ring: var(--primary);
--radius: 0.75rem;
```

**Install components in priority order:**
```bash
npx shadcn@latest add sonner         # Issue A — toast errors
npx shadcn@latest add dialog         # Issue E — modals
npx shadcn@latest add alert-dialog   # Issue E/N — destructive confirms
npx shadcn@latest add alert          # Issue A — inline errors
npx shadcn@latest add tabs           # Issue D — Dashboard tabs
npx shadcn@latest add accordion      # Issue F — Lessons
npx shadcn@latest add progress       # Issue G — progress bars
npx shadcn@latest add skeleton       # Issue H — loading states
npx shadcn@latest add tooltip        # Issue J — icon labels
npx shadcn@latest add badge          # Issue I — TAC labels
npx shadcn@latest add scroll-area    # Issue F — Lessons content height
npx shadcn@latest add table          # Issue N — Admin user list
npx shadcn@latest add select         # Issue M — dropdowns
```

Chat components (shadcn new):
```bash
npx shadcn@latest add bubble
npx shadcn@latest add message
npx shadcn@latest add message-scroller
npx shadcn@latest add attachment     # Upload queue
npx shadcn@latest add marker         # Chat timestamps
```

---

## Animation Reference (post-fix)

| Class | Before | After |
|-------|--------|-------|
| `animate-fade-up` | 0.45s | 0.6s |
| `animate-fade-in` | 0.4s | 0.55s |
| `animate-scale-in` | 0.4s | 0.55s |
| `animate-slide-down` | 0.35s | 0.5s |
| `animate-shake` | 0.35s | 0.5s |
| Tailwind `animate-fade-in` | 0.3s | 0.5s |
| Tailwind `animate-scale-in` | 0.25s | 0.45s |
| Tailwind `animate-slide-down` | 0.25s | 0.45s |
| PageTransition | 0.2s | 0.4s |

Dashboard stagger delays: `0.08s/0.16s/0.2s` inline styles also updated to `0.5s` base duration.

---

## Scrolling Improvements (post-fix)

| Change | Before | After | Effect |
|--------|--------|-------|--------|
| Dashboard outer padding | `py-12` | `py-6` | Saves ~3rem (48px) top+bottom |
| Dashboard tab margin | `mb-8` | `mb-4` | Saves 1rem between tab bar and content |
| Remaining: FeedbackPanel steps | Always open | → `Collapsible` | Collapses long explanation chains |
| Remaining: Lessons content | Unbounded height | → `ScrollArea` max-h | Caps expanded content |
| Remaining: Profile sections | All visible | → `Collapsible` per section | Hides AI routing/stats until needed |

---

## Priority Order for Next Session

1. **Install shadcn/ui** and map CSS variables (blocker for all component work)
2. **Sonner toast** — replace all 6+ inline error patterns (high reach, easy win)
3. **Dialog + Alert Dialog** — fix modal accessibility (focus trap, escape, ARIA)
4. **Chat overhaul** — Bubble + Message + Message Scroller (biggest UX improvement)
5. **Lessons.jsx** — DashboardLayout wrapper + Accordion + ScrollArea
6. **Admin.jsx** — Alert Dialog + Sonner + Spinner + Table
7. **Dashboard Tabs** → shadcn Tabs
8. **Tooltip** on all icon-only buttons
9. **Badge** for TAC labels
10. **StudySession** — merge duplicate handlers (code cleanup, no dep needed)
