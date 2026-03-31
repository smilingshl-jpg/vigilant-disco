# User Flow

## Full Journey

```
Landing Page
    ↓
Register / Login
    ↓
Dashboard
    ↓
Upload Document  ──────────────────────┐
    ↓                                  │
AI processes document                  │
(extracts concepts, stores embeddings) │
    ↓                                  │
Start Quiz Session ◄───────────────────┘
    ↓
AI Diagnostic Quiz (4 questions)
    ↓
Skill Assessment
(AI determines level + weak areas)
    ↓
Personalised Practice Session
    ↓
┌───────────────────────────────┐
│  Answer Question              │
│      ↓                        │
│  Submit Answer                │
│      ↓                        │
│  AI Evaluates                 │
│      ↓                        │
│  Show Explanation + Mistakes  │
│      ↓                        │
│  Difficulty Adjusts           │
│      ↓                        │
│  Next Question ───────────────┘
└───────────────────────────────┘
    ↓
Session Complete
    ↓
Progress Saved to Skill Profile
    ↓
Dashboard Updated
```

---

## Screen-by-Screen

| Screen | User Action | System Response |
|---|---|---|
| Landing | Clicks "Get Started" | Redirect to register |
| Register | Fills form | Creates account, redirects to dashboard |
| Dashboard | Views stats | Shows weak concepts, recent sessions |
| Upload | Drops PDF | Processes file, extracts concepts |
| Quiz Start | Selects topic | AI runs 4 diagnostic questions |
| Quiz | Answers question | AI grades, shows feedback |
| Results | Views explanation | AI explains mistakes step by step |
| Profile | Views skill chart | Shows mastery per concept |

---

## Error States

| Situation | What Happens |
|---|---|
| Upload fails | Error message, retry button |
| AI times out | Fallback message, manual retry |
| No concepts found | Prompt user to re-upload clearer document |
| Session interrupted | Progress auto-saved, resume on return |
