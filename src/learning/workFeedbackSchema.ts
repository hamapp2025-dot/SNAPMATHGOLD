export type WorkStepFeedback = { index: number; status: 'correct' | 'incorrect' | 'uncertain'; explanation: string };
export type WorkFeedback = { steps: WorkStepFeedback[]; firstWrongStep: number | null; hint: string; summary: string };
export const MAX_STUDENT_STEPS = 12;
const boundedText = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export function parseWorkFeedback(reply: string, stepCount: number): WorkFeedback {
  const value = JSON.parse(reply.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  if (!value || !Array.isArray(value.steps) || value.steps.length !== stepCount || stepCount < 1 || stepCount > MAX_STUDENT_STEPS
    || !boundedText(value.hint, 1000) || !boundedText(value.summary, 1000)) throw new Error('Incomplete work feedback');
  const steps: WorkStepFeedback[] = value.steps.map((item: unknown, i: number) => {
    const raw = Array.isArray(item) ? { index: i + 1, status: item[0], explanation: item[1] } : item as WorkStepFeedback;
    if (!raw || raw.index !== i + 1 || !['correct', 'incorrect', 'uncertain'].includes(raw.status)
      || !boundedText(raw.explanation, 1200)) throw new Error('Unmatched feedback step');
    return { index: raw.index, status: raw.status, explanation: raw.explanation.trim() };
  });
  const firstWrongStep = steps.find(step => step.status === 'incorrect')?.index ?? null;
  if (value.firstWrongStep !== firstWrongStep
    || (firstWrongStep !== null && steps.some(step => step.index < firstWrongStep && step.status === 'uncertain'))) {
    throw new Error('Cannot confidently identify the first wrong step');
  }
  return { steps, firstWrongStep, hint: value.hint.trim(), summary: value.summary.trim() };
}

export function validateStudentWork(questionText: string, lines: string[]) {
  if (!questionText.trim() || questionText.length > 2000 || lines.length < 1 || lines.length > MAX_STUDENT_STEPS
    || lines.some(line => !line.trim() || line.length > 600 || /\[(?:unclear|illegible)\]/i.test(line))
    || lines.join('\n').length > 6000) throw new Error('Please clarify the question and your steps');
}
