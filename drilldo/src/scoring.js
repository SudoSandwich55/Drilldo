import { useRepo } from 'pinia-orm'
import QuestionModel from './models/question'
import AnswerModel from './models/answer'

// Moodle-style: each selected correct answer +1/k, each selected wrong one −1/k, clamped to 0..1
export function score(answers, isSelected) {
  const k = answers.filter((a) => a.correct).length
  const selected = answers.filter(isSelected)
  if (k === 0) return selected.length ? 0 : 1
  const s = selected.reduce((sum, a) => sum + (a.correct ? 1 : -1) / k, 0)
  return Math.min(1, Math.max(0, s))
}

const isSelected = (a) => useRepo(AnswerModel).find(a.id)?.isSelected

// question.answers are the answers shown in the test (possibly trimmed), selections live in the repo
export const points = (question) => score(question.answers, isSelected)
export const answered = (question) => question.answers.some(isSelected)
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
}
