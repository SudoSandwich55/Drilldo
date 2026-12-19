<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import router from '../router/index'
import { t } from '@/i18n'
import { categoriesOf } from '@/questionSet'
import { evaluate, formatPoints, grade, isEvaluated, points, ratingOf } from '@/scoring'
import { shuffleAnswers } from '@/utils'
import { cardsOf, dueAt, isDue, pickNext, review, untilText } from '@/srs'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const store = useViewerStore()

store.showMobileMenu = false

if (questionRepo.all().length === 0) {
  router.push('/')
}

const all = questionRepo
  .with('answers', (q) => q.orderBy('order'))
  .orderBy('number')
  .get()
const query = ref('')
// case and diacritics insensitive, so "uzemneni" finds "uzemnění"
const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
const searchable = all.map((q) =>
  norm([q.question, q.explanation, q.category, ...q.answers.map((a) => a.text)].join(' ')),
)
const categories = categoriesOf(all)
// the remembered filter may belong to another set
if (!categories.includes(store.exploreCategory)) store.exploreCategory = null
const list = computed(() => {
  const q = norm(query.value.trim())
  const c = store.exploreCategory
  return all.filter((x, i) => (c === null || x.category === c) && (!q || searchable[i].includes(q)))
})

// one-by-one position, remembered per set as the question number: ids change whenever a set is loaded again
const saved = computed({
  get: () => store.explorePos[store.source],
  set: (number) => (store.explorePos = { ...store.explorePos, [store.source]: number }),
})
const savedIndex = () =>
  Math.max(
    0,
    list.value.findIndex((q) => q.number === saved.value),
  )
const atStart = computed(() => !saved.value || saved.value === list.value[0]?.number)

// one-by-one view and practice page through the search results with the shared controls
const { questions, index } = storeToRefs(store)
const practice = computed(() => store.exploreView === 'practice')
const current = computed(() => questions.value[index.value])

// practice: each question shown is a fresh attempt (nothing picked or typed, answers shuffled);
// the copy goes into store.questions, where the controls and order questions work with it
const attemptNo = ref(0)
function attempt(i) {
  const id = list.value[i].id
  answerRepo.where('questionId', id).update({ isSelected: false })
  questionRepo.save({ id, showResults: false, responses: {}, rating: null })
  store.reordered = store.reordered.filter((x) => x !== id)
  const copy = questionRepo.with('answers').find(id)
  shuffleAnswers(copy)
  questions.value[i] = copy
  attemptNo.value++
}
// the index watch below starts the attempt, staying on the same index needs it done here
function show(i) {
  if (i === index.value) attempt(i)
  else index.value = i
}
// without FSRS in order from where browsing stopped, round and round; with it FSRS picks
function practiseNext(first = false) {
  const l = list.value
  if (!l.length) return
  if (!store.useSrs) return show(first ? savedIndex() : (index.value + 1) % l.length)
  show(l.indexOf(pickNext(l, cardsOf(), new Date(), first ? null : l[index.value].id)))
}
function check() {
  const q = current.value
  if (isEvaluated(q)) return
  evaluate(q, true)
  if (store.useSrs) review(q, points(q))
}
// grading a flashcard is the whole answer, Anki-like: it's checked right away
watch(
  () => current.value && ratingOf(current.value),
  (r) => practice.value && r !== null && r !== undefined && check(),
)
const feedback = computed(() => {
  const q = current.value
  if (!practice.value || !q || !isEvaluated(q)) return null
  const p = points(q)
  const card = store.useSrs && cardsOf()[q.number]
  return {
    grade: grade(p),
    points: formatPoints(p, store.locale),
    due: card ? untilText(dueAt(card), store.locale) : '',
  }
})
const queue = computed(() => {
  const cards = cardsOf()
  const now = new Date()
  return {
    due: list.value.filter((q) => isDue(cards[q.number], now)).length,
    fresh: list.value.filter((q) => !cards[q.number]).length,
  }
})

// sync: the attempt must be ready before the question renders, or its answers would flash;
// declared before the watch below, which already moves the index
watch(
  index,
  (i) => {
    if (!list.value[i]) return
    if (store.exploreView === 'single' || (practice.value && !store.useSrs))
      saved.value = list.value[i].number
    if (practice.value) attempt(i)
  },
  { flush: 'sync' },
)
watch(
  [list, () => store.exploreView, () => store.useSrs],
  () => {
    store.viewMode = !practice.value
    if (practice.value) {
      questions.value = [...list.value] // attempts replace items, list must stay as it is
      practiseNext(true)
    } else {
      // browsing shows every question with its correct answers
      questionRepo.where('showResults', false).update({ showResults: true })
      questions.value = list.value
      index.value = savedIndex()
    }
  },
  { immediate: true },
)

function fromStart() {
  saved.value = list.value[0]?.number
  index.value = 0
  window.scrollTo(0, 0)
}
</script>

<template>
  <div class="page">
    <div class="head">
      <h1>{{ t('explore.title') }}</h1>
      <button
        class="icon-button"
        :title="t('explore.tools')"
        :aria-label="t('explore.tools')"
        :aria-expanded="store.exploreTools"
        aria-controls="explore-tools"
        @click="store.exploreTools = !store.exploreTools">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M3 5h10v2H3zm14 0h4v2h-4zm-3-2h2v6h-2zM3 11h4v2H3zm8 0h10v2H11zm-3-2h2v6H8zM3 17h10v2H3zm14 0h4v2h-4zm-3-2h2v6h-2z" />
        </svg>
      </button>
    </div>
    <div v-show="store.exploreTools" id="explore-tools" class="tools">
      <div class="toolbar">
        <input
          v-model="query"
          type="search"
          :placeholder="t('explore.search')"
          :aria-label="t('explore.search')" />
        <!-- right after the search, so showing it only narrows the search and the rest stays put -->
        <button
          v-if="store.exploreView === 'single' || (practice && !store.useSrs)"
          class="button light"
          :disabled="atStart"
          @click="fromStart()">
          {{ t('explore.fromStart') }}
        </button>
        <select
          v-if="categories.length"
          v-model="store.exploreCategory"
          :aria-label="t('category.label')">
          <option :value="null">{{ t('category.all') }}</option>
          <option v-for="c in categories" :key="c" :value="c">
            {{ c || t('category.none') }}
          </option>
        </select>
        <div class="seg" role="group" :aria-label="t('explore.view')">
          <button
            v-for="v in ['list', 'single', 'practice']"
            :key="v"
            :aria-pressed="store.exploreView === v"
            @click="store.exploreView = v">
            {{ t('explore.' + v) }}
          </button>
        </div>
        <label v-if="practice" class="srs" :title="t('practice.srsHint')">
          <input v-model="store.useSrs" type="checkbox" />
          {{ t('practice.srs') }}
        </label>
      </div>
      <p class="muted" aria-live="polite">
        {{ t('explore.count') }} {{ list.length }}
        <template v-if="practice && store.useSrs">
          · {{ t('practice.queue').replace('{due}', queue.due).replace('{fresh}', queue.fresh) }}
        </template>
      </p>
      <p v-if="practice && store.useSrs && list.length && !queue.due && !queue.fresh" class="muted">
        {{ t('practice.ahead') }}
      </p>
    </div>
    <template v-if="store.exploreView === 'list'">
      <QuestionComponent v-for="q in list" :key="q.id" :question="q" />
    </template>
    <template v-else-if="practice && current">
      <!-- a new key per attempt, so the same question asked again starts clean -->
      <QuestionComponent :key="attemptNo" :question="current" />
      <p v-if="feedback" class="feedback" :class="feedback.grade">
        {{ t('feedback.' + feedback.grade) }},
        {{ t('feedback.points').replace('{p}', feedback.points) }}
        <template v-if="feedback.due">
          · {{ t('practice.again').replace('{when}', feedback.due) }}
        </template>
      </p>
      <QuestionControlComponent
        :mode="store.useSrs ? 'srs' : 'practice'"
        @check="check()"
        @next="practiseNext()" />
    </template>
    <template v-else-if="list[index]">
      <QuestionComponent :key="list[index].id" :question="list[index]" />
      <QuestionControlComponent mode="browse" />
    </template>
    <p v-if="!list.length" class="muted">{{ t('explore.none') }}</p>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
/* same spacing as the page, which this wrapper would otherwise collapse */
.tools {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.toolbar select {
  flex: 0 0 auto;
}
.srs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
  white-space: nowrap;
  cursor: pointer;
}
.toolbar input[type='search'] {
  flex: 1;
  min-width: 200px;
}
.seg {
  display: flex;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}
.seg button {
  min-height: var(--control);
  padding: 0 14px;
  border: 0;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.seg button + button {
  border-left: 1px solid var(--border);
}
.seg button[aria-pressed='true'] {
  background: var(--primary);
  color: var(--primary-text);
  font-weight: 600;
}
@media (max-width: 599px) {
  /* narrow screens: the category picker shares a row with the view toggle */
  .toolbar select {
    flex: 1 1 120px;
    min-width: 0;
  }
}
</style>
