// QuizEngine.jsx — Manages question flow and state transitions
// States: IDLE → LOADING → QUESTION → SUBMITTED → NEXT → COMPLETE
// Calls questionService.generate() and questionService.submitAnswer().
// Delegates difficulty selection to AdaptiveEngine.
