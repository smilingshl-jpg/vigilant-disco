const adaptiveService = require('../services/adaptiveService');
const supabase = require('../config/supabase');

async function getStats(req, res, next) {
  try {
    const summary = await adaptiveService.getPerformanceSummary(req.user.id);

    // Confidence vs. actual performance (V2 #9). Guarded: before the 006 migration
    // runs, the confidence column doesn't exist — just omit the breakdown.
    let confidence_summary = [];
    const { data: confRows, error: confErr } = await supabase
      .from('attempts')
      .select('confidence, score, correct')
      .eq('user_id', req.user.id)
      .not('confidence', 'is', null)
      .order('created_at', { ascending: false })
      .limit(500);
    if (!confErr && confRows?.length) {
      const byLevel = {};
      for (const r of confRows) {
        const b = byLevel[r.confidence] || (byLevel[r.confidence] = { count: 0, total: 0, wrong: 0 });
        b.count += 1;
        b.total += r.score || 0;
        if (!r.correct) b.wrong += 1;
      }
      confidence_summary = ['low', 'medium', 'high']
        .filter((l) => byLevel[l])
        .map((level) => ({
          level,
          count: byLevel[level].count,
          avg_score: Math.round(byLevel[level].total / byLevel[level].count),
          wrong: byLevel[level].wrong,
        }));
    }

    // Most-skipped concepts (Issue #19) — same pre-migration guard
    let most_skipped = [];
    const { data: skipRows, error: skipErr } = await supabase
      .from('attempts')
      .select('questions(concept_name)')
      .eq('user_id', req.user.id)
      .eq('skipped', true)
      .limit(500);
    if (!skipErr && skipRows?.length) {
      const counts = {};
      for (const r of skipRows) {
        const c = r.questions?.concept_name;
        if (c) counts[c] = (counts[c] || 0) + 1;
      }
      most_skipped = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([concept, count]) => ({ concept, count }));
    }

    res.json({ ...summary, confidence_summary, most_skipped });
  } catch (err) { next(err); }
}

async function getConcepts(req, res, next) {
  try {
    const [{ data: concepts, error }, { data: profile }] = await Promise.all([
      supabase
        .from('concepts')
        .select('id, name, difficulty, document_id, created_at')
        .eq('user_id', req.user.id)
        .order('name'),
      supabase
        .from('skill_profile')
        .select('concept, accuracy, difficulty_level, attempt_count')
        .eq('user_id', req.user.id),
    ]);
    if (error) throw error;

    // Aggregate skill_profile rows by concept name (one row per tac_type)
    const profileMap = {};
    for (const p of (profile || [])) {
      if (!profileMap[p.concept]) {
        profileMap[p.concept] = { total_accuracy: 0, count: 0, difficulty_level: 2, attempt_count: 0 };
      }
      profileMap[p.concept].total_accuracy += p.accuracy;
      profileMap[p.concept].count += 1;
      profileMap[p.concept].attempt_count += p.attempt_count;
      profileMap[p.concept].difficulty_level = Math.max(profileMap[p.concept].difficulty_level, p.difficulty_level);
    }

    const enriched = (concepts || []).map((c) => {
      const perf = profileMap[c.name];
      return {
        ...c,
        concept_id: c.id,
        avg_score: perf ? Math.round(perf.total_accuracy / perf.count) : null,
        difficulty_level: perf?.difficulty_level ?? c.difficulty ?? 2,
        attempt_count: perf?.attempt_count ?? 0,
      };
    });

    res.json({ concepts: enriched });
  } catch (err) { next(err); }
}

async function updateAttempt(req, res, next) {
  try {
    const { question_id, score, time_taken } = req.body;
    if (question_id === undefined || score === undefined)
      return res.status(400).json({ error: 'question_id and score are required' });

    const { data: question } = await supabase
      .from('questions').select('concept_name, tac_type').eq('id', question_id).single();

    if (!question) return res.status(404).json({ error: 'Question not found' });

    const result = await adaptiveService.updateSkillProfile(
      req.user.id,
      question.concept_name,
      question.tac_type,
      score,
      time_taken || 0
    );

    res.json({ success: true, ...result });
  } catch (err) { next(err); }
}

async function getHistory(req, res, next) {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    let { data: attempts, error } = await supabase
      .from('attempts')
      .select('id, score, correct, created_at, skipped, questions(concept_name, tac_type)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(limit * 8);
    if (error) {
      // skipped column arrives with 006 — fall back to the legacy select
      ({ data: attempts, error } = await supabase
        .from('attempts')
        .select('id, score, correct, created_at, questions(concept_name, tac_type)')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(limit * 8));
    } else {
      attempts = (attempts || []).filter((a) => !a.skipped);
    }
    if (error) throw error;

    const byDate = {};
    for (const a of (attempts || [])) {
      const day = a.created_at.slice(0, 10);
      if (!byDate[day]) byDate[day] = [];
      byDate[day].push(a);
    }

    const sessions = Object.entries(byDate).slice(0, limit).map(([date, rows]) => {
      const total = rows.length;
      const correct = rows.filter(r => r.correct).length;
      const avgScore = Math.round(rows.reduce((s, r) => s + r.score, 0) / total);
      const conceptCounts = {};
      rows.forEach(r => {
        const c = r.questions?.concept_name || 'Mixed';
        conceptCounts[c] = (conceptCounts[c] || 0) + 1;
      });
      const topic = Object.entries(conceptCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Mixed';
      return { date, topic, avg_score: avgScore, correct, total };
    });

    res.json({ sessions });
  } catch (err) { next(err); }
}

// V2 #10 — daily per-concept aggregation for the skill heatmap (last 42 days)
async function getHeatmap(req, res, next) {
  try {
    const since = new Date(Date.now() - 42 * 24 * 60 * 60 * 1000).toISOString();
    let { data: attempts, error } = await supabase
      .from('attempts')
      .select('score, created_at, skipped, questions(concept_name)')
      .eq('user_id', req.user.id)
      .gte('created_at', since);
    if (error) {
      ({ data: attempts, error } = await supabase
        .from('attempts')
        .select('score, created_at, questions(concept_name)')
        .eq('user_id', req.user.id)
        .gte('created_at', since));
    } else {
      attempts = (attempts || []).filter((a) => !a.skipped);
    }
    if (error) throw error;

    // cells[concept][date] = { total, count }
    const cells = {};
    const conceptTotals = {};
    for (const a of attempts || []) {
      const concept = a.questions?.concept_name;
      if (!concept) continue;
      const day = a.created_at.slice(0, 10);
      cells[concept] = cells[concept] || {};
      cells[concept][day] = cells[concept][day] || { total: 0, count: 0 };
      cells[concept][day].total += a.score;
      cells[concept][day].count += 1;
      conceptTotals[concept] = (conceptTotals[concept] || 0) + 1;
    }

    // Top 8 concepts by activity, each with per-day averages
    const concepts = Object.entries(conceptTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => ({
        concept: name,
        days: Object.entries(cells[name]).map(([date, c]) => ({
          date,
          avg_score: Math.round(c.total / c.count),
          count: c.count,
        })),
      }));

    res.json({ since: since.slice(0, 10), concepts });
  } catch (err) { next(err); }
}

// V3 #7 — AI-ordered learning path over the user's concepts, weighted by weakness.
// Concepts averaging >= 80% are marked complete; the first incomplete one is current.
async function getLearningPath(req, res, next) {
  try {
    const [{ data: concepts }, { data: profile }] = await Promise.all([
      supabase.from('concepts').select('name').eq('user_id', req.user.id),
      supabase.from('skill_profile').select('concept, accuracy, attempt_count').eq('user_id', req.user.id),
    ]);

    const names = [...new Set((concepts || []).map((c) => c.name))];
    if (names.length === 0) return res.json({ path: [] });

    const byName = {};
    for (const p of (profile || [])) {
      const b = byName[p.concept] || (byName[p.concept] = { total: 0, count: 0, attempts: 0 });
      b.total += p.accuracy;
      b.count += 1;
      b.attempts += p.attempt_count;
    }
    const stats = names.slice(0, 20).map((concept) => ({
      concept,
      avg_score: byName[concept] ? Math.round(byName[concept].total / byName[concept].count) : null,
      attempts: byName[concept]?.attempts || 0,
    }));

    const aiService = require('../services/aiService');
    const ordered = await aiService.generateLearningPath(stats);

    // Merge status; append any concepts the model dropped so nothing is lost
    const statFor = Object.fromEntries(stats.map((s) => [s.concept, s]));
    const seen = new Set();
    const path = [];
    for (const step of ordered) {
      const s = statFor[step.concept];
      if (!s || seen.has(step.concept)) continue;
      seen.add(step.concept);
      path.push({ ...step, avg_score: s.avg_score, status: s.avg_score !== null && s.avg_score >= 80 ? 'complete' : 'pending' });
    }
    for (const s of stats) {
      if (!seen.has(s.concept)) {
        path.push({ concept: s.concept, reason: '', avg_score: s.avg_score, status: s.avg_score !== null && s.avg_score >= 80 ? 'complete' : 'pending' });
      }
    }
    const current = path.find((p) => p.status === 'pending');
    if (current) current.status = 'current';

    res.json({ path });
  } catch (err) { next(err); }
}

module.exports = { getStats, getConcepts, updateAttempt, getHistory, getHeatmap, getLearningPath };
