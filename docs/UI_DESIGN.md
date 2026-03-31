# UI Design

## Pages

### Landing Page
- Hero section: "Study smarter with AI"
- Upload area (drag and drop)
- "Start Quiz" button
- Feature highlights (3 cards)

---

### Dashboard (after login)
- Skill radar chart (concept mastery)
- Weak topics list (sorted by lowest score)
- Recent session history
- "Start Practice" button
- Document list with status badges

---

### Quiz Page (active session)
```
┌────────────────────────────────────────────────────┐
│                     TopBar                         │
├────────────────┬───────────────────┬───────────────┤
│                │                   │               │
│ LeftSidebar    │   MainPanel       │ RightSidebar  │
│                │                   │               │
│ • Topics       │ • QuestionCard    │ • FileUpload  │
│ • Weak areas   │ • AnswerInput     │ • DocumentList│
│ • TAC filter   │ • FeedbackPanel   │ • Session stats│
│ • Difficulty   │ • NavControls     │               │
└────────────────┴───────────────────┴───────────────┘
```

---

### Results / Feedback (after submit)
- Score badge (0–100 with colour)
- Correct answer display
- Step-by-step explanation
- Mistakes section ("You wrote X, but Y because Z")
- Hint for next time
- "Next Question" button

---

### Profile / Settings Page
- User info (name, email)
- Performance chart (score over time)
- TAC preference toggle
- Default difficulty selector
- Notification settings

---

## Design Tokens (theme.css)

| Token | Value | Usage |
|---|---|---|
| `--color-base` | `#0B0F14` | Page background |
| `--color-surface` | `#11161D` | Card backgrounds |
| `--color-surface-elevated` | `#1c2025` | Active panel |
| `--color-primary` | `#3B82F6` | Buttons, links |
| `--color-secondary` | `#8B5CF6` | Accents |
| `--color-accent` | `#14B8A6` | Success, highlights |
| `--color-text` | `#c2c6d6` | Body text |
| `--font-display` | Manrope | Headlines |
| `--font-body` | Inter | Body text |

---

## Component States

### QuestionCard states
- `idle` — shows question, awaiting answer
- `submitted` — dims question, shows FeedbackPanel
- `loading` — skeleton placeholder while AI generates next question

### AnswerInput states
- `empty` — placeholder visible, submit disabled
- `typing` — text entered, submit enabled
- `submitted` — input locked, cannot re-edit

### FeedbackPanel states
- `hidden` — before answer submission
- `correct` — green score badge, positive feedback
- `incorrect` — red score badge, mistake breakdown
- `partial` — amber badge, partial credit

---

## Interaction Rules
- No modal dialogs — everything inline
- Transitions: 150–250ms fade/slide
- Skeleton states instead of spinners for AI loading
- Answered questions collapse but remain visible in history
- Mobile-first layout (stack panels vertically on small screens)
