import { createEmptyCard, fsrs, Rating } from 'ts-fsrs'
import { useViewerStore } from './stores/viewer'

const scheduler = fsrs()

// FSRS cards of the loaded set, { question number: card }; numbers, because ids change whenever
// a set is loaded again. Cards come back from localStorage with dates as strings, ts-fsrs takes both.
export const cardsOf = () => {
  const store = useViewerStore()
  return store.srsCards[store.source] ?? {}
}

// a practice answer moves the question's card on: full point = Good, partly right = Hard, else Again
export function review(question, p, now = new Date()) {
  const store = useViewerStore()
  const rating = p >= 0.999 ? Rating.Good : p > 0 ? Rating.Hard : Rating.Again
  const old = cardsOf()[question.number] ?? createEmptyCard(now)
  const card = scheduler.next(old, now, rating).card
  store.srsCards = { ...store.srsCards, [store.source]: { ...cardsOf(), [question.number]: card } }
}

export const dueAt = (card) => new Date(card.due)
export const isDue = (card, now) => card && dueAt(card) <= now

// new questions by the statistics: most mistakes first, then fewest right answers; sort is
// stable, so ties keep the list order
const byMistakes = (a, b) => b.numIncorrect - a.numIncorrect || a.numCorrect - b.numCorrect

// what to practise next: due questions (most overdue first), then new ones by the statistics,
// then the soonest due ahead of time; never the question just shown, unless it's the only one
export function pickNext(list, cards, now, lastId) {
  const pool = list.length > 1 ? list.filter((q) => q.id !== lastId) : list
  const seen = pool
    .filter((q) => cards[q.number])
    .sort((a, b) => dueAt(cards[a.number]) - dueAt(cards[b.number]))
  if (seen.length && isDue(cards[seen[0].number], now)) return seen[0]
  return pool.filter((q) => !cards[q.number]).sort(byMistakes)[0] ?? seen[0]
}

// "in 10 minutes", "za 2 dny"
export function untilText(date, locale, now = new Date()) {
  const min = (date - now) / 60000
  const [value, unit] =
    min < 60 ? [min, 'minute'] : min < 60 * 24 ? [min / 60, 'hour'] : [min / 60 / 24, 'day']
  return new Intl.RelativeTimeFormat(locale).format(Math.max(1, Math.round(value)), unit)
}

if (import.meta.env?.DEV) {
  const now = new Date('2026-01-10T12:00:00Z')
  const at = (min) => ({ due: new Date(now.getTime() + min * 60000).toISOString() })
  const list = [1, 2, 3, 4].map((n) => ({ id: 'q' + n, number: n, numIncorrect: 0, numCorrect: 0 }))
  const pick = (cards, last) => pickNext(list, cards, now, last)?.number
  console.assert(pick({}) === 1, 'srs: new questions in order')
  console.assert(pick({ 1: at(5), 2: at(-1), 3: at(-9) }) === 3, 'srs: most overdue first')
  console.assert(pick({ 1: at(5) }) === 2, 'srs: nothing due, a new one next')
  console.assert(pick({ 1: at(-5) }, 'q1') === 2, 'srs: not the same question twice')
  const all = { 1: at(9), 2: at(3), 3: at(7), 4: at(60) }
  console.assert(pick(all) === 2, 'srs: all seen, the soonest ahead of time')
  console.assert(pickNext(list.slice(0, 1), {}, now, 'q1')?.number === 1, 'srs: only one question')
  const stats = list.map((q, i) => ({
    ...q,
    numIncorrect: [0, 2, 2, 0][i],
    numCorrect: [0, 3, 1, 0][i],
  }))
  console.assert(pickNext(stats, {}, now)?.number === 3, 'srs: new, most mistakes first')
  console.assert(pickNext(stats, { 3: at(5) }, now)?.number === 2, 'srs: new, then fewer right')
  console.assert(untilText(new Date(now.getTime() + 10 * 60000), 'en', now) === 'in 10 minutes')
}
