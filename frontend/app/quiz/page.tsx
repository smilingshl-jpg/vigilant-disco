// page.tsx — Quiz session page (route: /quiz)
// Protected route.
// On load: runs 4-question diagnostic quiz to assess current skill level.
// Main state machine: DIAGNOSTIC → ASSESSMENT → PRACTICE → COMPLETE
// Uses QuizSession feature component.
// Reads concept + difficulty from URL search params (?concept=Derivatives&difficulty=3)
