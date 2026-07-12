const supabase = require('../config/supabase');

// ponytail: unindexed skill_profile scans per user.
// Upgrade: migration adding index on (user_id, concept) if query latency > 50ms.
const TAC_TYPES = ['K', 'A', 'T', 'C'];

// ── GET NEXT QUESTION PARAMETERS ──────────────────────────────────────────────
// Returns { difficulty, tacType } based on student's skill profile
async function getNextParams(userId, conceptName) {
  const { data: profile } = await supabase
    .from('skill_profile')
    .select('*')
    .eq('user_id', userId)
    .eq('concept', conceptName);

  if (!profile || profile.length === 0) {
    return { difficulty: 2, tacType: 'K' }; // fresh start
  }

  // Find the TAC type with the lowest accuracy
  const weakest = profile.sort((a, b) => a.accuracy - b.accuracy)[0];
  const difficulty = Math.max(1, Math.min(5, weakest.difficulty_level));
  const tacType = weakest.tac_type;

  return { difficulty, tacType };
}

// ── SELECT WEAKEST CONCEPT ────────────────────────────────────────────────────
// Returns the concept name the student struggles with most
async function getWeakestConcept(userId) {
  const { data: profile } = await supabase
    .from('skill_profile')
    .select('concept, accuracy, last_updated')
    .eq('user_id', userId)
    .order('accuracy', { ascending: true })
    .limit(1);

  return profile?.[0]?.concept || null;
}

// ── UPDATE SKILL PROFILE AFTER ATTEMPT ───────────────────────────────────────
// Uses the adaptive difficulty formula: next = current + (accuracy - 0.7) * 2
// Also checks for 3-in-a-row wrong → resets to difficulty 1, K type
async function updateSkillProfile(userId, conceptName, tacType, score, timeTaken) {
  // Fetch existing profile row
  const { data: existing } = await supabase
    .from('skill_profile')
    .select('*')
    .eq('user_id', userId)
    .eq('concept', conceptName)
    .eq('tac_type', tacType)
    .maybeSingle();

  const prevCount = existing?.attempt_count || 0;
  const prevAccuracy = existing?.accuracy || 0;
  const prevDifficulty = existing?.difficulty_level || 2;

  // Rolling average accuracy
  const newAccuracy = prevCount === 0
    ? score
    : (prevAccuracy * prevCount + score) / (prevCount + 1);

  // Difficulty adjustment formula
  const accuracyNorm = score / 100;
  const rawNext = prevDifficulty + (accuracyNorm - 0.7) * 2;
  let newDifficulty = Math.max(1, Math.min(5, Math.round(rawNext)));

  // Check 3 wrong in a row → reset
  const { data: lastAttempts } = await supabase
    .from('attempts')
    .select('correct')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(3);

  const threeWrong = lastAttempts?.length === 3 && lastAttempts.every((a) => !a.correct);
  if (threeWrong) newDifficulty = 1;
  const newTacType = threeWrong ? 'K' : tacType;

  // Upsert skill profile
  await supabase.from('skill_profile').upsert(
    {
      user_id: userId,
      concept: conceptName,
      tac_type: newTacType,
      accuracy: Math.round(newAccuracy * 100) / 100,
      difficulty_level: newDifficulty,
      attempt_count: prevCount + 1,
      last_updated: new Date().toISOString(),
    },
    { onConflict: 'user_id,concept,tac_type' }
  );

  return { new_difficulty: newDifficulty, new_tac_type: newTacType };
}

// ── GET FULL PERFORMANCE SUMMARY ──────────────────────────────────────────────
async function getPerformanceSummary(userId) {
  // Exclude skipped rows from averages; column arrives with 006 — retry without it before then
  let { data: attempts, error: attErr } = await supabase
    .from('attempts')
    .select('score, correct, created_at, skipped, questions(concept_name, tac_type)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (attErr) {
    ({ data: attempts } = await supabase
      .from('attempts')
      .select('score, correct, created_at, questions(concept_name, tac_type)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(2000));
  } else {
    attempts = (attempts || []).filter((a) => !a.skipped);
  }

  const { data: profile } = await supabase
    .from('skill_profile')
    .select('*')
    .eq('user_id', userId)
    .order('accuracy', { ascending: true });

  if (!attempts || attempts.length === 0) {
    return { overall: { avg_score: 0, total_attempts: 0 }, by_concept: [], by_tac: {} };
  }

  const totalAttempts = attempts.length;
  const avgScore = Math.round(attempts.reduce((s, a) => s + a.score, 0) / totalAttempts);

  // Group by TAC type
  const byTac = {};
  for (const t of TAC_TYPES) {
    const tacAttempts = attempts.filter((a) => a.questions?.tac_type === t);
    byTac[t] = tacAttempts.length
      ? Math.round(tacAttempts.reduce((s, a) => s + a.score, 0) / tacAttempts.length)
      : null;
  }

  // Concept breakdown from skill_profile
  const byConcept = (profile || []).map((p) => ({
    concept: p.concept,
    avg_score: p.accuracy,
    difficulty_level: p.difficulty_level,
    attempt_count: p.attempt_count,
    tac_type: p.tac_type,
  }));

  return { overall: { avg_score: avgScore, total_attempts: totalAttempts }, by_concept: byConcept, by_tac: byTac };
}

module.exports = { getNextParams, getWeakestConcept, updateSkillProfile, getPerformanceSummary };
