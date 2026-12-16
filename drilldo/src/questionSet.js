import { ref } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from './models/question'
import AnswerModel from './models/answer'
import { t } from '@/i18n'

const dataUrl = import.meta.env.BASE_URL + 'data/'

// built-in sets, listed in data/index.json
export const builtinSets = ref([])
fetch(dataUrl + 'index.json')
  .then((response) => response.json())
  .then((list) => {
    builtinSets.value = list.map((s) => ({ ...s, source: `${s.name} (${s.file})` }))
  })
  .catch((err) => console.log(`Error: ${err}`))

export function currentStats() {
  return useRepo(QuestionModel)
    .all()
    .map((q) => ({ number: q.number, numCorrect: q.numCorrect, numIncorrect: q.numIncorrect }))
    .sort((a, b) => a.number - b.number)
}

export function applyStats(stats) {
  if (!Array.isArray(stats)) return alert(t('set.notList'))
  const questionRepo = useRepo(QuestionModel)
  if (stats.length != questionRepo.all().length) {
    console.error("Error loading stats: Number of questions doesn't match")
  }
  stats.forEach(function (item) {
    questionRepo
      .where('number', item.number)
      .update({ numCorrect: item.numCorrect, numIncorrect: item.numIncorrect })
  })
  useViewerStore().statsLoaded = true
}

// shortcut: stats are keyed by set name, so two uploaded files with the same name share them;
// key by a content hash if that ever matters
function rememberStats() {
  const store = useViewerStore()
  if (store.source && useRepo(QuestionModel).all().length) {
    store.savedStats[store.source] = currentStats()
  }
}

function flush() {
  useRepo(QuestionModel).flush()
  useRepo(AnswerModel).flush()
}

export const TYPES = ['multi', 'single', 'order', 'input', 'flashcard']
// Moodle's ordering grading types (qtype_ordering), the first one is Moodle's default
export const GRADINGS = [
  'absolute',
  'allOrNothing',
  'relativeToCorrect',
  'nextExcludeLast',
  'nextIncludeLast',
  'previousAndNext',
  'allPreviousAndNext',
  'longestOrdered',
  'longestContiguous',
]

// sets are hand-written JSON: fall back to defaults on typos and report them as [i18n key, values].
// Items are questions (no category), or categories { category, questions: [...] } holding theirs.
export function normalize(data) {
  const warnings = []
  const questions = []
  let i = 0 // position of the question in the file, for messages and missing numbers
  const add = (item, category) => {
    i++
    if (!item || typeof item !== 'object') return warnings.push(['warn.item', { i }])
    const number = Number.isFinite(item.number) ? item.number : i
    if (number !== item.number) warnings.push(['warn.number', { i, n: number }])
    const n = number
    let type = item.type ?? 'multi'
    if (!TYPES.includes(type)) {
      warnings.push(['warn.type', { n, v: type }])
      type = 'multi'
    }
    let grading = item.grading ?? 'absolute'
    if (!GRADINGS.includes(grading)) {
      warnings.push(['warn.grading', { n, v: grading }])
      grading = 'absolute'
    }
    if (!Array.isArray(item.answers)) warnings.push(['warn.answers', { n }])
    const raw = Array.isArray(item.answers) ? item.answers : []
    // order, input and flashcard questions don't use "correct": every answer is right
    if (
      !['order', 'input', 'flashcard'].includes(type) &&
      raw.some((a) => a?.correct !== undefined && typeof a.correct !== 'boolean')
    ) {
      warnings.push(['warn.correct', { n }])
    }
    const validTolerance = (v) => Number.isFinite(v) && v >= 0
    if (raw.some((a) => a?.tolerance !== undefined && !validTolerance(a.tolerance))) {
      warnings.push(['warn.tolerance', { n }])
    }
    const answers = raw.map((a, order) => ({
      text: String(a?.text ?? ''),
      correct: a?.correct === true,
      order,
      tolerance: validTolerance(a?.tolerance) ? a.tolerance : 0,
      label: a?.label == null ? '' : String(a.label).trim(),
    }))
    const k = answers.filter((a) => a.correct).length
    if (type === 'single' && k !== 1) warnings.push(['warn.single', { n, k }])
    questions.push({
      number,
      question: String(item.question ?? ''),
      image: typeof item.image === 'string' ? item.image : '',
      explanation: typeof item.explanation === 'string' ? item.explanation : '',
      explanationImage: typeof item.explanationImage === 'string' ? item.explanationImage : '',
      type,
      grading,
      category,
      answers,
    })
  }
  data.forEach((item, c) => {
    if (!Array.isArray(item?.questions)) return add(item, '')
    let name = item.category
    if (typeof name !== 'string') {
      warnings.push(['warn.category', { c: c + 1 }])
      name = ''
    }
    item.questions.forEach((q) => add(q, name.trim()))
  })
  return { questions, warnings }
}

// categories in order of first appearance, '' (no category) last; a set without categories,
// or with just one, gets none, so the filters stay hidden and everything is "all"
export function categoriesOf(questions) {
  const list = [...new Set(questions.map((q) => q.category))].sort(
    (a, b) => (a === '') - (b === ''),
  )
  return list.length > 1 ? list : []
}

function report(warnings) {
  if (!warnings?.length) return
  const lines = warnings
    .slice(0, 10)
    .map(([key, vars]) =>
      Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), t(key)),
    )
  if (warnings.length > 10) lines.push(t('warn.more').replace('{n}', warnings.length - 10))
  alert([t('set.warnings'), ...lines].join('\n'))
}

// returns the warnings, or null when the data isn't a question set at all (current set is kept)
export function loadSet(data, source) {
  if (!Array.isArray(data)) {
    alert(t('set.notList'))
    return null
  }
  const store = useViewerStore()
  const questionRepo = useRepo(QuestionModel)
  const { questions, warnings } = normalize(data)
  rememberStats()
  flush()
  questions.forEach((q) => questionRepo.save(q))
  store.source = source
  store.statsLoaded = false
  const saved = store.savedStats[source]
  if (saved) applyStats(saved)
  return warnings
}

export function loadBuiltin(set) {
  return fetch(dataUrl + set.file)
    .then((response) => response.json())
    .then((data) => report(loadSet(data, set.source)))
    .catch((err) => console.log(`Error: ${err}`))
}

export function clearSet() {
  rememberStats()
  flush()
  useViewerStore().source = ''
  useViewerStore().statsLoaded = false
}

// uploaded sets live in IndexedDB: localStorage is capped at ~5 MB, shared by the whole github.io origin
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('drilldo', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('sets')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('sets', mode)
      let request
      try {
        request = fn(tx.objectStore('sets'))
      } catch (e) {
        reject(e)
        return
      }
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = tx.onerror = () => reject(tx.error)
    }
  })
}

function touch(source) {
  const store = useViewerStore()
  store.uploadedSets = store.uploadedSets
    .filter((s) => s.source !== source)
    .concat({ source, lastUsed: Date.now() })
}

function forget(source) {
  const store = useViewerStore()
  store.uploadedSets = store.uploadedSets.filter((s) => s.source !== source)
}

// makes room for a new question numbered `from`: the questions from there on move one up, with
// their FSRS cards and browsing position (both keyed by number); `newId` is the new question itself
export function shiftNumbers(from, newId) {
  const store = useViewerStore()
  const repo = useRepo(QuestionModel)
  const up = (n) => (Number(n) >= from ? Number(n) + 1 : Number(n))
  repo
    .all()
    .filter((q) => q.number >= from)
    .forEach((q) => repo.save({ id: q.id, number: q.number + 1 }))
  // the editor's copies, so saving one later doesn't put the old number back
  store.questions.forEach((q) => q.id !== newId && (q.number = up(q.number)))
  const cards = store.srsCards[store.source]
  if (cards)
    store.srsCards = {
      ...store.srsCards,
      [store.source]: Object.fromEntries(Object.entries(cards).map(([n, c]) => [up(n), c])),
    }
  const pos = store.explorePos[store.source]
  if (pos) store.explorePos = { ...store.explorePos, [store.source]: up(pos) }
}

// a new question goes in at its number and the ones from there on move up;
// an existing question can't take a used number and keeps its own
function validateNumber(q) {
  const repo = useRepo(QuestionModel)
  const stored = repo.find(q.id)
  q.number = Math.round(Number(q.number))
  if (!(q.number >= 1)) q.number = stored?.number ?? 1
  const taken = repo.where('number', q.number).first()
  if (!taken || taken.id === q.id) return
  if (stored) q.number = stored.number
  else shiftNumbers(q.number, q.id)
}

// the loaded set in the file format, as downloaded and as kept in IndexedDB
export function exportSet() {
  let questions = JSON.parse(
    JSON.stringify(
      useRepo(QuestionModel)
        .with('answers', (q) => q.orderBy('order'))
        .get(),
    ),
  )

  // keep only the attributes required
  questions.forEach(function (item, index) {
    item.answers.forEach(function (answer, index) {
      // order questions: the list order is the answer, "correct" doesn't apply (nor for flashcards);
      // input questions: every answer is an accepted value, with an optional field label and tolerance
      item.answers[index] =
        item.type === 'order' || item.type === 'flashcard'
          ? { text: answer.text }
          : item.type === 'input'
            ? {
                ...(answer.label && { label: answer.label }),
                text: answer.text,
                ...(answer.tolerance > 0 && { tolerance: answer.tolerance }),
              }
            : { text: answer.text, correct: answer.correct }
    })
    questions[index] = {
      number: item.number,
      question: item.question,
      image: item.image,
      explanation: item.explanation,
      ...(item.explanationImage && { explanationImage: item.explanationImage }),
      category: item.category, // used for grouping below
      type: item.type,
      ...(item.type === 'order' && { grading: item.grading }),
      answers: item.answers,
    }
  })
  questions = questions.sort((a, b) => a.number - b.number)
  // same structure as the input files: { category, questions } groups, uncategorized at the end
  const groups = new Map()
  questions.forEach((q) => {
    const category = q.category
    delete q.category
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(q)
  })
  const file = [...groups]
    .filter(([category]) => category)
    .map(([category, list]) => ({ category, questions: list }))
    .concat(groups.get('') ?? [])
  return file
}

// the editor's saves go into the kept copy of the set too, so they outlive switching sets and
// reloads; a built-in set (or one made from scratch) becomes the user's own copy first
export function persistSet() {
  const store = useViewerStore()
  const builtin = builtinSets.value.find((s) => s.source === store.source)
  if (builtin || !store.source) {
    const base = builtin ? t('set.editedName').replace('{name}', builtin.name) : t('set.ownName')
    const taken = (name) =>
      store.uploadedSets.some((s) => s.source === name) ||
      builtinSets.value.some((s) => s.source === name)
    let name = base
    for (let i = 2; taken(name); i++) name = `${base} ${i}`
    rememberStats() // the built-in set keeps its statistics, the copy starts with the same
    const copy = (o) => (store.source in o ? { ...o, [name]: o[store.source] } : o)
    store.srsCards = copy(store.srsCards)
    store.explorePos = copy(store.explorePos)
    store.source = name
    alert(t('set.copied').replace('{name}', name))
  }
  // set synchronously above, so saves right after this one write to the same copy
  keepUploaded(exportSet(), store.source).catch((e) => console.log(`Error: ${e}`))
}

// stores the editor's copies of questions, and the set with them
export function saveQuestions(list) {
  list.forEach(saveQuestion)
  persistSet()
}

// stores the editor's copy of a question
function saveQuestion(q) {
  validateNumber(q)
  // the editor's list order is the file order, and the correct order for order questions
  q.answers.forEach((a, i) => (a.order = i))
  useRepo(AnswerModel).where('questionId', q.id).delete()
  useRepo(QuestionModel).save(q)
}

// what the editor can change in a question, to tell an edited copy from the stored one
const editable = (q) =>
  JSON.stringify([
    Number(q.number),
    q.question,
    q.image,
    q.explanation,
    q.explanationImage,
    q.type,
    q.grading,
    q.category,
    (q.answers ?? []).map((a) => [a.text, a.correct, a.label, a.tolerance]),
  ])
// the editor's copy differs from the stored question; a new one counts once something is filled in
export function isChanged(q) {
  const stored = useRepo(QuestionModel)
    .with('answers', (a) => a.orderBy('order'))
    .find(q.id)
  if (!stored)
    return Boolean(
      q.question || q.answers?.length || q.explanation || q.image || q.explanationImage,
    )
  return editable(q) !== editable(stored)
}

// removes the loaded set with everything kept about it: questions, stats, FSRS plan, browsing position
export async function deleteSet() {
  const store = useViewerStore()
  const source = store.source
  const without = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== source))
  flush()
  store.source = ''
  store.statsLoaded = false
  store.savedStats = without(store.savedStats)
  store.srsCards = without(store.srsCards)
  store.explorePos = without(store.explorePos)
  forget(source)
  try {
    await idb('readwrite', (sets) => sets.delete(source))
  } catch (e) {
    console.log(`Error: ${e}`)
  }
}

// keep an uploaded set; when it doesn't fit, offer to drop the least recently used ones
async function keepUploaded(data, source) {
  const store = useViewerStore()
  for (;;) {
    try {
      await idb('readwrite', (sets) => sets.put(data, source))
      touch(source)
      return
    } catch (e) {
      if (e?.name !== 'QuotaExceededError') throw e
      const oldest = store.uploadedSets
        .filter((s) => s.source !== source)
        .sort((a, b) => a.lastUsed - b.lastUsed)[0]
      if (!oldest) {
        alert(t('set.tooBig').replace('{new}', source))
        return
      }
      if (!confirm(t('set.full').replace('{new}', source).replace('{old}', oldest.source))) return
      await idb('readwrite', (sets) => sets.delete(oldest.source))
      forget(oldest.source)
    }
  }
}

export async function loadUpload(data, source) {
  const warnings = loadSet(data, source)
  if (!warnings) return
  report(warnings)
  try {
    await keepUploaded(data, source)
  } catch (e) {
    console.log(`Error: ${e}`)
  }
}

export async function loadUploaded(source) {
  try {
    const data = await idb('readonly', (sets) => sets.get(source))
    if (!data) {
      // the browser may evict IndexedDB under storage pressure
      forget(source)
      alert(t('set.missing').replace('{name}', source))
      return
    }
    loadSet(data, source)
    touch(source)
  } catch (e) {
    console.log(`Error: ${e}`)
  }
}

if (import.meta.env?.DEV) {
  const { questions: q, warnings: w } = normalize([
    { number: 1, question: 'ok', answers: [{ text: 'a', correct: true }] },
    { number: 2, type: 'sinlge', grading: 'nope', answers: [{ text: 'a', correct: 'true' }] },
    { question: 'no number, no answers' },
    'junk',
    {
      category: ' Elektro ',
      questions: [
        {
          number: 5,
          type: 'order',
          grading: 'longestOrdered',
          answers: [{ text: 'x' }, { text: 'y' }],
        },
      ],
    },
    { category: 7, questions: [] },
    {
      number: 9,
      type: 'input',
      answers: [{ text: '8 V', tolerance: 0.1, label: ' U = ' }, { tolerance: -1 }],
    },
  ])
  const keys = w.map(([key]) => key).join()
  console.assert(q.length === 5, 'normalize: junk item skipped')
  console.assert(
    q[1].type === 'multi' && q[1].grading === 'absolute',
    'normalize: defaults on typos',
  )
  console.assert(q[1].answers[0].correct === false, 'normalize: "true" string is not true')
  console.assert(
    q[2].number === 3 && q[2].answers.length === 0,
    'normalize: number and answers fallback',
  )
  console.assert(q[3].answers.map((a) => a.order).join() === '0,1', 'normalize: order from file')
  console.assert(
    keys ===
      'warn.type,warn.grading,warn.correct,warn.number,warn.answers,warn.item,warn.category,warn.tolerance',
    'normalize: warnings ' + keys,
  )
  console.assert(
    q[4].type === 'input' && q[4].answers.map((a) => a.tolerance).join() === '0.1,0',
    'normalize: input tolerance',
  )
  console.assert(
    q[4].answers.map((a) => a.label).join('|') === 'U =|',
    "normalize: input label trimmed, none = ''",
  )
  console.assert(q[3].category === 'Elektro' && q[0].category === '', 'normalize: category')
  console.assert(categoriesOf(q).join('|') === 'Elektro|', 'categories: named first, none last')
  console.assert(
    categoriesOf([{ category: '' }, { category: '' }]).length === 0,
    'categories: none',
  )
}
