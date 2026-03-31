# UI Design

## Layout

```
┌─────────────────────────────────────────────────┐
│                    TopBar                        │
├──────────────┬──────────────────┬───────────────┤
│              │                  │               │
│  LeftSidebar │   MainPanel      │ RightSidebar  │
│    (20%)     │    (60%)         │   (20%)       │
│              │                  │               │
│ • Topics     │ • QuestionCard   │ • FileUpload  │
│ • Weak areas │ • AnswerInput    │ • DocumentList│
│ • TAC select │ • FeedbackPanel  │ • AI Analysis │
│ • Generate   │ • NavControls    │ • Stats cards │
└──────────────┴──────────────────┴───────────────┘
```

## Component Tree
- App → AuthContext + QuizContext + UserContext
  - DashboardLayout → LeftSidebar + MainPanel + RightSidebar
    - QuizSession → QuizEngine → QuestionCard + AnswerInput + FeedbackPanel
