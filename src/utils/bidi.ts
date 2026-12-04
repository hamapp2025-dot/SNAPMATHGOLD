const INLINE_LTR_OR_MATH =
  /((?:[+\-−](?=[A-Za-z0-9\u0660-\u0669π(√]))?[A-Za-z0-9\u0660-\u0669\u06F0-\u06F9\u0370-\u03FFπ∞∫√∆∑∏∂∇([{\[][A-Za-z0-9\u0660-\u0669\u06F0-\u06F9\u0370-\u03FFπ∞∫√∆∑∏∂∇()[\]{}+\-−=÷×/*^<>,.:;!?'"%&|~·_\u00B0\u00B1-\u00B3\u00B9\u00D7\u00F7\u2070-\u209F\u2190-\u21FF\s]*)/g;

/** Left-to-right isolate: the formula keeps its own order whatever surrounds it. */
export const LRI = '\u2066';
export const PDI = '\u2069';
const NBSP = '\u00A0';
const MAX_UNBROKEN_MATH = 28;
const ISOLATE_MARKS = /[\u2066-\u2069]/;
const ARABIC_LETTER = /[\u0600-\u065F\u066E-\u06EF\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
/**
 * Sentence punctuation or a dangling operator at the edge of a math run belongs to
 * the Arabic sentence, not the formula ("P(a) = باقي…", "…= 0؟"). Leaving it inside
 * the isolate makes it appear on the wrong side of the formula.
 */
const TRAILING_SENTENCE = /[\s=,.:;!?،؛؟'"+\-−×÷/*^<>([{]+$/;
const LEADING_SENTENCE = /^[\s=,.:;!?،؛؟'")\]}]+/;

/**
 * In Arabic text, wraps each formula / Latin run in a left-to-right isolate so it
 * never reorders with the surrounding right-to-left sentence. Idempotent.
 */
export function stabilizeMixedMathText(text: string, isAr: boolean): string {
  if (!isAr || !text || ISOLATE_MARKS.test(text) || !ARABIC_LETTER.test(text)) return text;

  return text.replace(INLINE_LTR_OR_MATH, (match) => {
    const leading = match.match(LEADING_SENTENCE)?.[0] ?? '';
    let core = match.slice(leading.length);
    const trailing = core.match(TRAILING_SENTENCE)?.[0] ?? '';
    core = core.slice(0, core.length - trailing.length);
    if (!core) return match;
    return `${leading}${LRI}${keepTogether(core)}${PDI}${trailing}`;
  });
}

function keepTogether(core: string) {
  // A line break inside a short math run splits it across lines, which in an
  // Arabic paragraph makes the terms look reordered. Keep short runs together.
  return core.length <= MAX_UNBROKEN_MATH ? core.replace(/ /g, NBSP) : core;
}

export type MathSegment = { text: string; math: boolean };

/** Splits an already-stabilized string into sentence and formula segments. */
export function splitMathSegments(text: string): MathSegment[] {
  const out: MathSegment[] = [];
  const re = /\u2066([^\u2069]*)\u2069/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), math: false });
    out.push({ text: m[0], math: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), math: false });
  return out;
}

/** True when the run reads as a formula (operator, function or variable), not a plain number or word. */
export function isFormulaRun(run: string): boolean {
  const core = run.replace(/[\u2066-\u2069]/g, '');
  return /[=+\-−×÷/^√∫π<>²³⁴ⁿ]|[A-Za-z]\s*\(|\b[a-z]\b/.test(core);
}
