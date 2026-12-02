const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./learning-fixtures.cjs');
const e = load('src/learning/engine.ts');
test('normal practice and exam questions map to the same stable learning evidence', () => {
  const exams = load('src/data/exams.ts');
  for (const id of ['wb1-drill', 'wb2-drill']) {
    const questions = exams.getExamPool(exams.getExamBlueprint(id));
    assert(questions.length > 0);
    for (const question of questions) assert(c.findLearningQuestion(question), `Unmapped exam question: ${question.id}`);
  }
  for (const question of c.LEARNING_QUESTIONS) assert.equal(c.findLearningQuestion(question).id, question.id);
});
const c = load('src/learning/catalog.ts');
const placementSummary = load('src/learning/placementSummary.ts');
const now = new Date(2026, 10, 30, 12);
const day = e.localDay(now);
const question = c.LEARNING_QUESTIONS[0];
const correct = question.correct;
const wrong = (correct + 1) % question.options.length;
function placed() {
  let state = e.startPlacement(e.initialLearningState(), c.placementQuestionIds(), now);
  for (const id of state.placement.questionIds) {
    const q = c.QUESTION_BY_ID.get(id);
    state = e.answerPlacement(state, q, q.correct, c.LEARNING_SKILLS, now);
  }
  return state;
}
test('10 distinct placement questions cover every curriculum unit', () => {
  const ids = c.placementQuestionIds();
  assert.equal(ids.length, 10);
  assert.equal(new Set(ids).size, 10);
  assert.equal(new Set(ids.map(id => c.QUESTION_BY_ID.get(id).unitId)).size, 7);
  assert.equal(new Set(c.LEARNING_QUESTIONS.map(q => q.id)).size, c.LEARNING_QUESTIONS.length);
});
test('diagnostic is resumable and completion is idempotent', () => {
  let state = e.startPlacement(e.initialLearningState(), c.placementQuestionIds(), now);
  const q = c.QUESTION_BY_ID.get(state.placement.questionIds[0]);
  state = e.answerPlacement(state, q, q.correct, c.LEARNING_SKILLS, now);
  assert.equal(state.placement.completedAt, null);
  assert.equal(e.parseLearningState(JSON.stringify(state)).placement.answers[q.id], q.correct);
  assert.strictEqual(e.answerPlacement(state, q, wrong, c.LEARNING_SKILLS, now), state);
  const complete = placed();
  assert.equal(complete.placement.accuracy, 100);
  assert.equal(complete.placement.level, 'advancing');
  assert(complete.placement.baselineScore < 100);
  assert.strictEqual(e.startPlacement(complete, c.placementQuestionIds(), now), complete);
});
test('placement result breakdown uses only saved answers and reconciles to the total', () => {
  const completed = placed().placement;
  const summary = placementSummary.summarizePlacement(completed);
  assert.equal(summary.answered, completed.questionIds.length);
  assert.equal(summary.correct, Object.entries(completed.answers).filter(([id, answer]) => c.QUESTION_BY_ID.get(id)?.correct === answer).length);
  assert.equal(summary.topics.reduce((sum, topic) => sum + topic.answered, 0), summary.answered);
  assert.equal(summary.topics.reduce((sum, topic) => sum + topic.correct, 0), summary.correct);

  const partial = { ...completed, answers: Object.fromEntries(completed.questionIds.slice(0, 3).map(id => [id, completed.answers[id]])) };
  const partialSummary = placementSummary.summarizePlacement(partial);
  assert.equal(partialSummary.answered, 3);
  assert(partialSummary.topics.some(topic => topic.percentage === null));
});
test('unassessed is not zero and one answer does not claim complete mastery', () => {
  assert(e.skillMastery(e.initialLearningState(), c.LEARNING_SKILLS).every(s => s.score === null));
  let state = e.recordAnswer(e.initialLearningState(), question, { id: 'first', selected: correct, kind: 'practice', now });
  assert.equal(e.skillMastery(state, c.LEARNING_SKILLS).find(s => s.id === question.skillId).score, 67);
  state = e.recordAnswer(state, question, { id: 'next-day', selected: wrong, kind: 'review', now: new Date(2026, 11, 1, 12) });
  assert.equal(e.skillMastery(state, c.LEARNING_SKILLS).find(s => s.id === question.skillId).score, 50);
});
test('duplicate clicks and same-day retries cannot farm mastery', () => {
  let state = e.recordAnswer(e.initialLearningState(), question, { id: 'first', selected: wrong, kind: 'practice', now });
  assert.strictEqual(e.recordAnswer(state, question, { id: 'first', selected: correct, kind: 'practice', now }), state);
  state = e.recordAnswer(state, question, { id: 'retry', selected: correct, kind: 'retry', helped: true, now });
  state = e.recordAnswer(state, question, { id: 'repeat', selected: correct, kind: 'practice', now });
  const skill = e.skillMastery(state, c.LEARNING_SKILLS).find(s => s.id === question.skillId);
  assert.equal(skill.attempts, 1);
  assert.equal(skill.score, 33);
  assert.equal(state.reviews[question.id].dueDay, e.addDays(day, 1));
});
test('misses return tomorrow; successful spaced retrieval advances the schedule', () => {
  let state = e.recordAnswer(e.initialLearningState(), question, { id: 'miss', selected: wrong, kind: 'practice', now });
  state = e.recordAnswer(state, question, { id: 'early', selected: correct, kind: 'review', now });
  assert.equal(state.reviews[question.id].intervalDays, 1);
  const tomorrow = new Date(2026, 11, 1, 12);
  state = e.recordAnswer(state, question, { id: 'due', selected: correct, kind: 'review', now: tomorrow });
  assert.equal(state.reviews[question.id].intervalDays, 3);
  assert.equal(state.reviews[question.id].dueDay, '2026-12-04');
});
test('daily plan is deterministic, resumable and ordered', () => {
  let state = placed();
  const plan = e.buildDailyPlan(state, c.LEARNING_QUESTIONS, c.LEARNING_SKILLS, c.CONCEPT_CLIPS, day);
  state = { ...state, plans: { [day]: plan } };
  assert.strictEqual(e.buildDailyPlan(state, [], [], [], day), plan);
  assert.equal(e.planProgress(state, plan).completedSteps, 0);
  const q = c.QUESTION_BY_ID.get(plan.practiceIds[0]);
  assert.throws(() => e.answerPlanQuestion(state, q, 'practice', q.correct, day, now));
  state = e.finishPlanClip(state, plan.clipId, day);
  for (const id of plan.practiceIds) {
    const item = c.QUESTION_BY_ID.get(id);
    state = e.answerPlanQuestion(state, item, 'practice', item.correct, day, now);
  }
  for (const id of plan.reviewIds) {
    const item = c.QUESTION_BY_ID.get(id);
    state = e.answerPlanQuestion(state, item, 'review', item.correct, day, now);
  }
  assert.equal(e.planProgress(state, plan).complete, true);
  assert.equal(e.planProgress(e.parseLearningState(JSON.stringify(state)), plan).completedSteps, 3);
  assert.equal(e.buildDailyPlan(e.initialLearningState(), [], [], [], day), null);
});
test('all 46 concept clips are real bounded assets with aligned practice and no fabricated narration', () => {
  assert.equal(c.CONCEPT_CLIPS.length, 46);
  for (const clip of c.CONCEPT_CLIPS) {
    assert(clip.endSec > clip.startSec && clip.endSec - clip.startSec <= 180);
    assert(clip.questionIds.length >= 2 && clip.questionIds.length <= 3);
    assert(clip.questionIds.every(id => c.QUESTION_BY_ID.get(id).lessonId === clip.lessonId));
    assert.equal(clip.narrationAvailable, false);
  }
  const first = c.CONCEPT_CLIPS.filter(clip => clip.lessonId === 'u1-l1');
  assert.equal(first.length, 3);
  assert.equal(first[0].endSec, first[1].startSec);
  assert.equal(first[1].endSec, first[2].startSec);
  assert.equal(first[2].endSec, 300.032);
});
test('lessons are capped at five minutes and split videos play in order as ~1-minute snaps', () => {
  const g = load('src/data/grade12.ts');
  const m = load('src/media/lessonMedia.ts');
  const ids = g.ALL_UNITS[0].lessons.map(lesson => lesson.id);
  assert.deepEqual(ids, ['u1-l1', 'u1-l1-p2', 'u1-l1-p3', 'u1-l1-p4', 'u1-l2', 'u1-l2-p2', 'u1-l2-p3']);
  for (const unit of g.ALL_UNITS) for (const lesson of unit.lessons) {
    const media = m.getLessonMediaBlueprint(lesson, unit);
    assert(media.videoDurationSec <= 300, `${lesson.id} is ${media.videoDurationSec}s`);
    const snaps = m.getLessonSnaps(lesson, media);
    for (const [i, snap] of snaps.entries()) {
      assert(snap.endSec - snap.startSec <= 80, `${lesson.id} snap ${i}`);
      if (i) assert.equal(snap.startSec, snaps[i - 1].endSec);
    }
    assert(lesson.practiceQ.length >= 2, lesson.id);
  }
  const parts = g.ALL_UNITS[0].lessons.filter(lesson => lesson.mediaLessonId === 'u1-l1');
  assert.equal(parts.at(-1).snaps.at(-1).endSec, 1064.35);
  assert.equal(g.findLessonById('u2-l1').lesson.snaps.length, 4);
});
test('partial video positions resume without prematurely completing the concept', () => {
  let state = placed();
  const plan = e.buildDailyPlan(state, c.LEARNING_QUESTIONS, c.LEARNING_SKILLS, c.CONCEPT_CLIPS, day);
  state = { ...state, plans: { [day]: plan } };
  const clip = c.CLIP_BY_ID.get(plan.clipId);
  state = e.savePlanClipPosition(state, clip, day, clip.startSec + 12);
  assert.equal(state.plans[day].clipPositionSec, clip.startSec + 12);
  assert.equal(e.planProgress(state, plan).lessonDone, false);
  assert.equal(e.parseLearningState(JSON.stringify(state)).plans[day].clipPositionSec, clip.startSec + 12);
  assert.strictEqual(e.savePlanClipPosition(state, clip, day, clip.endSec + 2), state);
});
test('hint-assisted practice remains activity, not independent mastery evidence', () => {
  const q = c.LEARNING_QUESTIONS[0];
  const state = e.recordAnswer(e.initialLearningState(), q, { id: 'hinted', selected: q.correct, helped: true, kind: 'practice', now: new Date(`${day}T12:00:00`) });
  assert.equal(state.attempts.length, 1);
  assert.equal(e.learningSummary(state, c.LEARNING_SKILLS, day).score, null);
});
test('calendar schedules, coverage, streak and improvement are honest', () => {
  assert.equal(e.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(e.addDays('2026-12-31', 1), '2027-01-01');
  const summary = e.learningSummary(placed(), c.LEARNING_SKILLS, day);
  assert.equal(summary.streak, 1);
  assert.equal(summary.improvement, 0);
  assert(summary.assessedSkills < summary.totalSkills);
  assert.equal(summary.weeklyQuestions, 10);
  assert.equal(summary.weeklyActiveDays, 1);
});
test('account namespaces are disjoint; unreadable progress is never silently reset', () => {
  const keys = [null, 'guest', 'student-a', 'student-b', 'a/b'].map(e.learningStorageKey);
  assert.equal(new Set(keys).size, keys.length);
  assert(keys.every(key => !key.startsWith('@mastery_')));
  assert.throws(() => e.parseLearningState('{broken'));
  assert.throws(() => e.parseLearningState('{"version":2}'));
  assert.deepEqual(e.parseLearningState(null), e.initialLearningState());
});
