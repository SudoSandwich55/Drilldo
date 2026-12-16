import { useRepo } from 'pinia-orm'
import QuestionModel from './models/question'
import AnswerModel from './models/answer'
import { useViewerStore } from './stores/viewer'

// Moodle-style: each selected correct answer +1/k, each selected wrong one −1/k, clamped to 0..1
export function score(answers, isSelected) {
  const k = answers.filter((a) => a.correct).length
  const selected = answers.filter(isSelected)
  if (k === 0) return selected.length ? 0 : 1
  const s = selected.reduce((sum, a) => sum + (a.correct ? 1 : -1) / k, 0)
  return Math.min(1, Math.max(0, s))
}

// single choice: the one picked answer must be correct
export function scoreSingle(answers, isSelected) {
  const selected = answers.filter(isSelected)
  if (!answers.some((a) => a.correct)) return selected.length ? 0 : 1
  return selected.length === 1 && selected[0].correct ? 1 : 0
}

// ordering, Moodle's grading types; p[i] = correct position of the item shown at position i
export function scoreOrder(p, grading) {
  const n = p.length
  if (n < 2) return 1
  const at = []
  p.forEach((v, i) => (at[v] = i)) // at[v] = where item v was placed
  const count = (f) => p.reduce((sum, v, i) => sum + f(v, i), 0)
  switch (grading) {
    case 'allOrNothing':
      return p.every((v, i) => v === i) ? 1 : 0
    case 'relativeToCorrect':
      return count((v, i) => n - 1 - Math.abs(v - i)) / (n * (n - 1))
    case 'nextExcludeLast':
      return count((v) => (v < n - 1 && at[v + 1] === at[v] + 1 ? 1 : 0)) / (n - 1)
    case 'nextIncludeLast':
      return count((v) => ((v < n - 1 ? at[v + 1] === at[v] + 1 : at[v] === n - 1) ? 1 : 0)) / n
    case 'previousAndNext':
      return (
        count(
          (v) =>
            (v > 0 ? at[v - 1] === at[v] - 1 : at[v] === 0) +
            (v < n - 1 ? at[v + 1] === at[v] + 1 : at[v] === n - 1),
        ) /
        (2 * n)
      )
    case 'allPreviousAndNext':
      return (
        count((v) => p.filter((u) => (u < v ? at[u] < at[v] : u > v && at[u] > at[v])).length) /
        (n * (n - 1))
      )
    case 'longestOrdered': {
      // longest increasing subsequence, a single item doesn't count
      const best = p.map(() => 1)
      p.forEach((v, i) =>
        p.slice(0, i).forEach((u, j) => u < v && (best[i] = Math.max(best[i], best[j] + 1))),
      )
      const len = Math.max(...best)
      return len < 2 ? 0 : len / n
    }
    case 'longestContiguous': {
      let len = 1
      let run = 1
      for (let i = 1; i < n; i++) len = Math.max(len, (run = p[i] === p[i - 1] + 1 ? run + 1 : 1))
      return len < 2 ? 0 : len / n
    }
    default: // 'absolute'
      return count((v, i) => (v === i ? 1 : 0)) / n
  }
}

// SI prefixes; µ (micro sign), μ (Greek mu) and u all mean micro
const PREFIXES = {
  Y: 1e24,
  Z: 1e21,
  E: 1e18,
  P: 1e15,
  T: 1e12,
  G: 1e9,
  M: 1e6,
  k: 1e3,
  h: 1e2,
  da: 1e1,
  d: 1e-1,
  c: 1e-2,
  m: 1e-3,
  µ: 1e-6,
  μ: 1e-6,
  u: 1e-6,
  n: 1e-9,
  p: 1e-12,
  f: 1e-15,
  a: 1e-18,
  z: 1e-21,
  y: 1e-24,
}
// 8000, 8 000, 8,5, .5, then optionally e3 / E+3 / *10^3 / ·10^-3 / × 10^(3)
const NUMBER =
  /^([+-]?(?:\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d*)?|[.,]\d+))(?:\s*[eE]\s*([+-]?\d+)|\s*[*×·⋅x]\s*10\s*\^\s*\(?\s*([+-]?\d+)\s*\)?)?/

// "8*10^3 kV" → { value: 8000, unit: 'kV' }; null when the text doesn't start with a number
export function parseValue(text) {
  const s = String(text).trim().replace(/−/g, '-')
  const m = s.match(NUMBER)
  if (!m) return null
  const mantissa = Number(m[1].replace(/[ \u00a0\u202f]/g, '').replace(',', '.'))
  // separators inside the unit don't matter: N·m = N m = Nm
  return {
    value: mantissa * 10 ** Number(m[2] ?? m[3] ?? 0),
    unit: s.slice(m[0].length).replace(/[\s·⋅*]/g, ''),
  }
}

// a unit read as [prefix factor, base unit]: kV → [1, 'kV'] and [1e3, 'V']; the base can't be empty
const readings = (unit) => [
  [1, unit],
  ...Object.entries(PREFIXES)
    .filter(([p]) => unit.length > p.length && unit.startsWith(p))
    .map(([p, f]) => [f, unit.slice(p.length)]),
]

// typed answer vs one accepted answer: text equal (case and spaces aside), or the same number
// in the same base unit, any notation and SI prefix; tolerance is absolute, in the answer's unit
export function matches(response, answer, tolerance = 0) {
  const text = (s) => String(s).trim().replace(/\s+/g, ' ').toLocaleLowerCase()
  if (text(response) === text(answer)) return true
  const r = parseValue(response)
  const a = parseValue(answer)
  if (!r || !a) return false
  return readings(a.unit).some(([fa, base]) =>
    readings(r.unit).some(([fr, rBase]) => {
      if (rBase !== base) return false
      const x = a.value * fa
      const y = r.value * fr
      // float slack, so 0.1 + 0.2 style rounding doesn't fail an exact answer
      return Math.abs(x - y) <= tolerance * fa + 1e-9 * Math.max(Math.abs(x), Math.abs(y))
    }),
  )
}

// input question fields: [label, accepted answers], in order of first appearance;
// answers without a label make the one unlabelled field
export function fieldsOf(answers) {
  const fields = new Map()
  answers.forEach((a) => fields.set(a.label ?? '', [...(fields.get(a.label ?? '') ?? []), a]))
  return [...fields]
}

// a field is right when it matches any of its answers; an empty one never is,
// even against an empty answer row left in the editor
export const fieldRight = (accepted, response = '') =>
  response.trim() !== '' && accepted.some((a) => matches(response, a.text, a.tolerance))

// responses: { label: typed text }; each field is worth the same share of the point
export function scoreInput(answers, responses) {
  const fields = fieldsOf(answers)
  if (!fields.length) return 0
  return fields.filter(([label, list]) => fieldRight(list, responses[label])).length / fields.length
}

const isSelected = (a) => useRepo(AnswerModel).find(a.id)?.isSelected

// question.answers are the answers shown in the test (possibly trimmed, in the user's order for
// order questions), selections live in the repo
export function points(question) {
  if (question.type === 'order')
    return scoreOrder(
      question.answers.map((a) => a.order),
      question.grading,
    )
  if (question.type === 'single') return scoreSingle(question.answers, isSelected)
  if (question.type === 'input') return scoreInput(question.answers, responseOf(question))
  if (question.type === 'flashcard') return ratingOf(question) ?? 0
  return score(question.answers, isSelected)
}
// the typed answer of an input question, kept in the repo like isSelected
export const responseOf = (question) => useRepo(QuestionModel).find(question.id)?.responses ?? {}
// a flashcard's self-assessment, 0 / 0.5 / 1, null until graded
export const ratingOf = (question) => useRepo(QuestionModel).find(question.id)?.rating ?? null
export const answered = (question) =>
  question.type === 'order'
    ? useViewerStore().reordered.includes(question.id)
    : question.type === 'input'
      ? Object.values(responseOf(question)).some((r) => r.trim() !== '')
      : question.type === 'flashcard'
        ? ratingOf(question) !== null
        : question.answers.some(isSelected)
export const isEvaluated = (question) => useRepo(QuestionModel).find(question.id)?.showResults
export const grade = (p) => (p >= 0.999 ? 'full' : p > 0 ? 'part' : 'zero')
export const formatPoints = (p, locale) => (Math.round(p * 100) / 100).toLocaleString(locale)

// reveal the results and count the attempt in the stats; unanswered questions are only counted
// when evaluated on purpose, so finishing a test early doesn't mark the skipped ones as mistakes
export function evaluate(question, countUnanswered) {
  const repo = useRepo(QuestionModel)
  const stored = repo.find(question.id)
  if (stored.showResults) return
  const update = { id: question.id, showResults: true }
  if (countUnanswered || answered(question)) {
    if (points(question) >= 0.999) update.numCorrect = stored.numCorrect + 1
    else update.numIncorrect = stored.numIncorrect + 1
  }
  repo.save(update)
}

if (import.meta.env?.DEV) {
  const q = [{ correct: true }, { correct: true }, { correct: false }, { correct: false }]
  const pick =
    (...i) =>
    (a) =>
      i.includes(q.indexOf(a))
  console.assert(score(q, pick(0, 1)) === 1, 'scoring: all correct')
  console.assert(score(q, pick(0)) === 0.5, 'scoring: half')
  console.assert(score(q, pick(0, 2)) === 0, 'scoring: right + wrong cancel out')
  console.assert(score(q, pick(2, 3)) === 0, 'scoring: clamped at 0')
  console.assert(score(q, pick(0, 1, 2)) === 0.5, 'scoring: penalty')
  console.assert(
    score([{ correct: false }], pick()) === 1,
    'scoring: no correct answer, none picked',
  )

  const s = [{ correct: false }, { correct: true }, { correct: false }]
  const pickS =
    (...i) =>
    (a) =>
      i.includes(s.indexOf(a))
  console.assert(scoreSingle(s, pickS(1)) === 1, 'single: right')
  console.assert(scoreSingle(s, pickS(0)) === 0, 'single: wrong')
  console.assert(scoreSingle(s, pickS(0, 1)) === 0, 'single: two picked')

  // items 0 and 1 swapped: [1, 0, 2, 3]
  const close = (a, b) => Math.abs(a - b) < 1e-9
  const expected = {
    allOrNothing: 0,
    absolute: 2 / 4,
    relativeToCorrect: 10 / 12,
    nextExcludeLast: 1 / 3,
    nextIncludeLast: 2 / 4,
    previousAndNext: 3 / 8,
    allPreviousAndNext: 10 / 12,
    longestOrdered: 3 / 4,
    longestContiguous: 2 / 4,
  }
  for (const [grading, value] of Object.entries(expected)) {
    console.assert(close(scoreOrder([1, 0, 2, 3], grading), value), 'order: ' + grading)
    console.assert(scoreOrder([0, 1, 2, 3], grading) === 1, 'order: correct gives 1, ' + grading)
  }
  console.assert(scoreOrder([3, 2, 1, 0], 'longestOrdered') === 0, 'order: reversed, no subset')

  const same = [
    '8000 V',
    '8 000 V',
    '8e3 V',
    '8E+3 V',
    '8*10^3 V',
    '8 · 10^3 V',
    '8x10^(3) V',
    '8 kV',
    '8kV',
    '0,008 MV',
    '8000V',
    '8000,0 V',
  ]
  for (const r of same) console.assert(matches(r, '8000 V'), 'input: same value, ' + r)
  for (const r of ['8000', '8 mV', '8 V', '8000 A', '80 dV', 'V 8000'])
    console.assert(!matches(r, '8000 V'), 'input: different, ' + r)
  console.assert(matches('5 mm', '0.005 m') && matches('0,5 kWh', '500 Wh'), 'input: prefixes')
  console.assert(matches('3 µF', '3 uF') && matches('-2,5e-3', '−0.0025'), 'input: micro, sign')
  console.assert(matches('3,333 V', '3.33 V', 0.01), 'input: within tolerance')
  console.assert(!matches('3,35 V', '3.33 V', 0.01), 'input: outside tolerance')
  console.assert(matches('3335 mV', '3.33 V', 0.01), 'input: tolerance in the answer unit')
  console.assert(matches('3,3 kΩ', '3300 Ω') && matches('20 N·m', '20 N m'), 'input: units')
  console.assert(matches('  ohmův  ZÁKON ', 'Ohmův zákon'), 'input: text, case and spaces')
  console.assert(!matches('Ohm', 'Ohmův zákon') && !matches('', '8 V'), 'input: text differs')
  console.assert(
    scoreInput([{ text: '1 A' }, { text: '2 A' }], { '': '2000 mA' }) === 1,
    'input: any answer',
  )
  console.assert(scoreInput([{ text: '' }], { '': ' ' }) === 0, 'input: empty is never right')
  const two = [
    { label: 'I =', text: '1 A' },
    { label: 'U =', text: '2 V' },
    { label: 'U =', text: '3 V' },
  ]
  console.assert(
    fieldsOf(two)
      .map(([l, list]) => l + list.length)
      .join() === 'I =1,U =2',
    'fields',
  )
  console.assert(scoreInput(two, { 'I =': '1000 mA', 'U =': '3 V' }) === 1, 'fields: all right')
  console.assert(scoreInput(two, { 'I =': '1 A', 'U =': '5 V' }) === 0.5, 'fields: one right')
  console.assert(scoreInput(two, { 'U =': '2 V' }) === 0.5, 'fields: one empty')
  console.assert(scoreInput([], {}) === 0, 'fields: no answers')
  console.assert(close(scoreOrder([3, 2, 1, 0], 'relativeToCorrect'), 4 / 12), 'order: reversed')
}
