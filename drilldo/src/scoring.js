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
  return score(question.answers, isSelected)
}
export const answered = (question) =>
  question.type === 'order'
    ? useViewerStore().reordered.includes(question.id)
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
  console.assert(close(scoreOrder([3, 2, 1, 0], 'relativeToCorrect'), 4 / 12), 'order: reversed')
}
