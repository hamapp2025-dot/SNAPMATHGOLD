const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const filename = path.resolve('src/learning/workFeedbackSchema.ts');
const loaded = new Module(filename, module);
loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, filename);
const { parseWorkFeedback, validateStudentWork } = loaded.exports;
const wire = { steps: [['correct', 'Valid substitution.'], ['incorrect', 'The negative sign was dropped.'], ['uncertain', 'Depends on line 2.']],
  firstWrongStep: 2, hint: 'Recheck the sign in line 2.', summary: 'Check one sign before continuing.' };
test('ties each correction to the original step and identifies the first error', () => {
  const feedback = parseWorkFeedback(JSON.stringify(wire), 3);
  assert.equal(feedback.firstWrongStep, 2);
  assert.equal(feedback.steps[1].index, 2);
  assert.equal(feedback.steps[1].status, 'incorrect');
  assert(!Object.hasOwn(feedback, 'finalAnswer'));
});
test('rejects missing, fabricated, reordered and inconsistent feedback', () => {
  assert.throws(() => parseWorkFeedback(JSON.stringify(wire), 2));
  assert.throws(() => parseWorkFeedback(JSON.stringify({ ...wire, firstWrongStep: 3 }), 3));
  assert.throws(() => parseWorkFeedback(JSON.stringify({ ...wire, steps: [['uncertain', 'Unreadable'], ...wire.steps.slice(1)] }), 3));
  assert.throws(() => parseWorkFeedback('The final answer is 3', 3));
});
test('accepts honest all-correct or all-uncertain feedback without inventing an error', () => {
  for (const status of ['correct', 'uncertain']) {
    const value = { ...wire, steps: [[status, 'Check the stated condition.']], firstWrongStep: null };
    assert.equal(parseWorkFeedback(JSON.stringify(value), 1).firstWrongStep, null);
  }
});
test('uncertain OCR and empty or oversized attempts require student clarification', () => {
  assert.doesNotThrow(() => validateStudentWork('Solve x + 2 = 5', ['x = 5 - 2', 'x = 3']));
  assert.throws(() => validateStudentWork('', ['x = 3']));
  assert.throws(() => validateStudentWork('Solve x+2=5', ['[unclear] = 3']));
  assert.throws(() => validateStudentWork('Problem', Array(13).fill('x = 1')));
});
