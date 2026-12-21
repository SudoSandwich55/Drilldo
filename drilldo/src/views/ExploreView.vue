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
// the remembered filter may belong to another set, nothing of it left means all
const kept = store.exploreCategories?.filter((c) => categories.includes(c))
store.exploreCategories = kept?.length ? kept : null
// all ticked is stored as null, so "Vše" stays ticked and covers categories added later
const chosen = computed({
  get: () => store.exploreCategories ?? categories,
  set: (v) => (store.exploreCategories = v.length === categories.length ? null : v),
})
const countIn = (c) => all.filter((q) => q.category === c).length
const filterLabel = computed(() => {
  const n = chosen.value.length
  if (n === categories.length) return t('category.all')
  if (n === 0) return t('category.noneChosen')
  if (n === 1) return chosen.value[0] || t('category.none')
  return t('category.some').replace('{n}', n).replace('{total}', categories.length)
})
// the popover lives in the top layer, placed under its button; scrolling would leave it behind
const filterButton = ref(null)
const filterMenu = ref(null)
function placeFilter(e) {
  if (e.newState !== 'open') return
  const r = filterButton.value.getBoundingClientRect()
  Object.assign(filterMenu.value.style, {
    top: `${r.bottom + 6}px`,
    left: `${r.left}px`,
    minWidth: `${r.width}px`,
    maxWidth: `calc(100vw - ${r.left + 8}px)`,
  })
  const close = () => filterMenu.value?.matches(':popover-open') && filterMenu.value.hidePopover()
  window.addEventListener('scroll', close, { once: true, passive: true })
}
const list = computed(() => {
  const q = norm(query.value.trim())
  const c = store.exploreCategories
  return all.filter(
    (x, i) => (c === null || c.includes(x.category)) && (!q || searchable[i].includes(q)),
  )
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
  roundDone.value = false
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
// the round is over: FSRS has nothing due or new left after this one, in order it was the last
const roundDone = ref(false)
function check() {
  const q = current.value
  if (isEvaluated(q)) return
  const pending = queue.value.due + queue.value.fresh
  evaluate(q, true)
  if (store.useSrs) review(q, points(q))
  roundDone.value = store.useSrs
    ? pending > 0 && !queue.value.due && !queue.value.fresh
    : index.value === list.value.length - 1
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
const countText = computed(() => {
  const text = `${t('explore.count')} ${list.value.length}`
  if (!practice.value || !store.useSrs) return text
  const q = t('practice.queue').replace('{due}', queue.value.due)
  return `${text} · ${q.replace('{fresh}', queue.value.fresh)}`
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
      <!-- the count line hides with the tools, its numbers stay here -->
      <div v-if="!store.exploreTools" class="counts" role="group" :aria-label="countText">
        <span :title="t('explore.countHint')">{{ list.length }}</span>
        <template v-if="practice && store.useSrs">
          <span class="sep" aria-hidden="true">|</span>
          <span class="due" :title="t('practice.dueHint')">{{ queue.due }}</span>
          <span class="sep" aria-hidden="true">|</span>
          <span class="fresh" :title="t('practice.freshHint')">{{ queue.fresh }}</span>
        </template>
      </div>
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
        <button
          v-if="categories.length"
          ref="filterButton"
          class="select-button"
          popovertarget="category-filter"
          :title="t('category.filter')"
          :aria-label="`${t('category.filter')}: ${filterLabel}`">
          {{ filterLabel }}
        </button>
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
      <div
        v-if="categories.length"
        id="category-filter"
        ref="filterMenu"
        popover
        class="filter-menu"
        @beforetoggle="placeFilter">
        <fieldset>
          <legend>{{ t('category.filter') }}</legend>
          <label class="all">
            <input
              type="checkbox"
              :checked="chosen.length === categories.length"
              :indeterminate="chosen.length > 0 && chosen.length < categories.length"
              @change="chosen = $event.target.checked ? [...categories] : []" />
            {{ t('category.everything') }}
          </label>
          <label v-for="c in categories" :key="c">
            <input v-model="chosen" type="checkbox" :value="c" />
            {{ c || t('category.none') }}
            <span class="muted">({{ countIn(c) }})</span>
          </label>
        </fieldset>
      </div>
      <p class="muted" aria-live="polite">{{ countText }}</p>
    </div>
    <p v-if="practice && store.useSrs && list.length && !queue.due && !queue.fresh" class="muted">
      {{ t('practice.ahead') }}
    </p>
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
      <p v-if="roundDone" class="feedback done" role="status">
        {{ t(store.useSrs ? 'practice.doneSrs' : 'practice.doneOrder') }}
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
  gap: 8px;
}
.head .icon-button {
  margin-left: auto;
}
.counts {
  display: flex;
  gap: 6px;
  font-weight: 600;
  white-space: nowrap;
  cursor: help;
}
.counts .sep {
  color: var(--muted);
  font-weight: 400;
}
.counts .due {
  color: var(--warning);
}
.counts .fresh {
  color: var(--primary);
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
.toolbar .select-button {
  flex: 0 0 auto;
  max-width: 240px;
}
.filter-menu {
  /* undo the popover's centring, placeFilter() sets the position */
  inset: auto;
  margin: 0;
  max-height: min(400px, 60vh);
  overflow: auto;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.15);
}
.filter-menu fieldset {
  display: flex;
  flex-direction: column;
  border: 0;
  padding: 0;
  margin: 0;
}
.filter-menu legend {
  padding: 4px 0;
  color: var(--muted);
  font-size: 0.85rem;
}
.filter-menu label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  cursor: pointer;
}
.filter-menu .all {
  border-bottom: 1px solid var(--border);
  font-weight: 600;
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
  .toolbar .select-button {
    flex: 1 1 120px;
    max-width: none;
  }
}
</style>
