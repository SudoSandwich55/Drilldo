<script>
// the test left for another page, restored on return; in memory only, gone on reload
// shortcut: questions edited meanwhile come back as they were in the test, drop it on edit if it matters
let saved = null
</script>

<script setup>
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import QuestionGrid from '../components/QuestionGrid.vue'
import TestResults from '../components/TestResults.vue'
import router from '../router/index'
import { shuffle, shuffleAnswers } from '@/utils'
import { answered, evaluate, formatPoints, grade, isEvaluated, points } from '@/scoring'
import { t } from '@/i18n'
import { categoriesOf } from '@/questionSet'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const store = useViewerStore()

store.index = 0
store.showMobileMenu = false
store.viewMode = false
const { index } = storeToRefs(store)
const { questions } = storeToRefs(store)

// test from the chosen categories, all of them by default
const categories = categoriesOf(questionRepo.all())
const chosen = ref([...categories])
const pool = computed(() =>
  questionRepo.all().filter((q) => !categories.length || chosen.value.includes(q.category)),
)
const countIn = (c) => questionRepo.all().filter((q) => q.category === c).length
const questionNumber = ref(pool.value.length)
watch(pool, (p) => (questionNumber.value = p.length))
const maxAnswerNumber = ref(4)
const weightedSorting = ref(true)
// 'setup' | 'run' | 'results'; a finished test is reviewed in 'run' with every question evaluated
const phase = ref('setup')
const finished = ref(false)

if (questionRepo.all().length === 0) {
  router.push('/')
}

// clear leftovers from a previous test, otherwise they would count as answers
function reset() {
  questionRepo.where('showResults', true).update({ showResults: false })
  answerRepo.where('isSelected', true).update({ isSelected: false })
  questionRepo.where('type', 'input').update({ responses: {} })
  questionRepo.where('type', 'flashcard').update({ rating: null })
}
reset()

// answers, ratings and evaluations live in the repo, which Explore reuses: keep them aside
onBeforeRouteLeave(() => {
  if (phase.value === 'setup') return void (saved = null)
  const ids = questions.value.map((q) => q.id)
  saved = {
    source: store.source,
    phase: phase.value,
    finished: finished.value,
    index: index.value,
    questions: questions.value, // shuffled and trimmed copies, in the user's order for order questions
    flagged: store.flagged,
    reordered: store.reordered,
    state: questionRepo
      .find(ids)
      .map(({ id, showResults, responses, rating }) => ({ id, showResults, responses, rating })),
    selected: answerRepo
      .where('isSelected', true)
      .get()
      .filter((a) => ids.includes(a.questionId))
      .map((a) => a.id),
  }
})
// another set, or a question of the test deleted meanwhile: start over
if (
  saved?.source === store.source &&
  questionRepo.find(saved.state.map((s) => s.id)).length === saved.state.length
) {
  questionRepo.save(saved.state)
  answerRepo.save(saved.selected.map((id) => ({ id, isSelected: true })))
  questions.value = saved.questions
  store.flagged = saved.flagged
  store.reordered = saved.reordered
  index.value = saved.index
  finished.value = saved.finished
  phase.value = saved.phase
}
saved = null

const current = computed(() => questions.value[index.value])
const controlMode = computed(() => (finished.value ? 'review' : store.evalAtEnd ? 'end' : 'each'))
const feedback = computed(() => {
  if (!current.value || !isEvaluated(current.value)) return null
  const p = points(current.value)
  return { grade: grade(p), points: formatPoints(p, store.locale) }
})

// a fresh run over the given questions: shuffled order, shuffled answers, answer count trimmed
function startRun(ids) {
  reset()
  const found = questionRepo.with('answers').find(ids)
  const list = shuffle(found)
  list.forEach((question) => shuffleAnswers(question, maxAnswerNumber.value))
  questions.value = list
  store.flagged = []
  store.reordered = []
  index.value = 0
  finished.value = false
  phase.value = 'run'
}

// always shuffled; to go through the set in order there is practice without FSRS (Explore)
function testSetup() {
  const testQuestions = shuffle([...pool.value])
  if (weightedSorting.value) {
    // sort is stable, so ties keep the random order from the shuffle above
    testQuestions.sort((a, b) => {
      const aTried = a.numIncorrect + a.numCorrect
      const bTried = b.numIncorrect + b.numCorrect
      if ((aTried === 0) !== (bTried === 0)) {
        // if one of the compared questions hasn't been tested yet it has a preference
        return aTried - bTried
      } else if (a.numIncorrect !== b.numIncorrect) {
        // more mistakes == more preference
        return b.numIncorrect - a.numIncorrect
      }
      // more correct tries == less preference
      return a.numCorrect - b.numCorrect
    })
  }
  // keep only the desired number of questions (from the start); empty input = all
  startRun(testQuestions.slice(0, questionNumber.value || undefined).map((q) => q.id))
}

function finish() {
  const pending = questions.value.filter((q) =>
    store.evalAtEnd ? !answered(q) : !isEvaluated(q),
  ).length
  const notes = []
  if (pending) notes.push(t('test.pending').replace('{n}', pending))
  if (store.flagged.length) notes.push(t('test.flaggedCount').replace('{n}', store.flagged.length))
  if (notes.length && !confirm([...notes, t('test.confirmFinish')].join('\n'))) return
  questions.value.forEach((q) => evaluate(q, false))
  finished.value = true
  phase.value = 'results'
}

// like Moodle's "flag question": a reminder to come back to it
const isFlagged = computed(() => store.flagged.includes(current.value?.id))
function toggleFlag() {
  const id = current.value.id
  store.flagged = isFlagged.value ? store.flagged.filter((x) => x !== id) : [...store.flagged, id]
}

function review(i) {
  index.value = i
  phase.value = 'run'
}
const testedIds = () => questions.value.map((q) => q.id)
const weakIds = () => questions.value.filter((q) => points(q) < 0.999).map((q) => q.id)

function validateQuestionNumber() {
  if (questionNumber.value > pool.value.length) {
    questionNumber.value = pool.value.length
  } else if (questionNumber.value < 0) {
    questionNumber.value = 1
  }
}
function validateAnswerNumber() {
  if (maxAnswerNumber.value < 0) {
    maxAnswerNumber.value = 0
  }
}
</script>

<template>
  <div v-if="phase === 'setup'" class="page">
    <h1>{{ t('test.setupTitle') }}</h1>
    <div class="card stack">
      <fieldset v-if="categories.length" class="categories">
        <legend>{{ t('test.categories') }}</legend>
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
      <label class="field">
        <span>{{ t('test.numQuestions') }}</span>
        <input v-model="questionNumber" type="number" @input="validateQuestionNumber()" />
      </label>
      <label class="field">
        <span>{{ t('test.maxAnswers') }}</span>
        <input v-model="maxAnswerNumber" type="number" @input="validateAnswerNumber()" />
      </label>
      <label class="field">
        <span>{{ t('test.weighted') }}</span>
        <input v-model="weightedSorting" type="checkbox" />
      </label>
      <label class="field">
        <span>{{ t('test.evalMode') }}</span>
        <select v-model="store.evalAtEnd">
          <option :value="true">{{ t('test.evalEnd') }}</option>
          <option :value="false">{{ t('test.evalEach') }}</option>
        </select>
      </label>
      <button class="button" :disabled="!pool.length" @click="testSetup()">
        {{ t('test.start') }}
      </button>
    </div>
  </div>

  <div v-else-if="phase === 'run'" class="page">
    <h1>{{ t('test.title') }}</h1>
    <QuestionGrid />
    <QuestionComponent v-if="current" :key="current.id" :question="current" :label="index + 1">
      <button
        class="flag"
        :class="{ on: isFlagged }"
        :aria-pressed="isFlagged"
        @click="toggleFlag()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 22V3h11l.5 2H21v11h-7.5l-.5-2H7v8z" />
        </svg>
        {{ isFlagged ? t('flag.remove') : t('flag.add') }}
      </button>
    </QuestionComponent>
    <p v-if="feedback" class="feedback" :class="feedback.grade">
      {{ t('feedback.' + feedback.grade) }},
      {{ t('feedback.points').replace('{p}', feedback.points) }}
    </p>
    <QuestionControlComponent :mode="controlMode" @finish="finish()" @results="phase = 'results'" />
  </div>

  <div v-else class="page">
    <h1>{{ t('results.title') }}</h1>
    <TestResults
      @review="review"
      @retry="startRun(testedIds())"
      @weak="startRun(weakIds())"
      @new="phase = 'setup'" />
  </div>
</template>

<style scoped>
.categories {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 0;
  padding: 0;
}
.categories legend {
  margin-bottom: 4px;
}
.categories label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.categories .all {
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
  font-weight: 600;
}
.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  cursor: pointer;
}
.field input[type='number'] {
  flex: none;
  width: 80px;
  text-align: right;
}
.field select {
  flex: none;
}
.flag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--muted);
  font: inherit;
  font-size: 0.85rem;
  white-space: nowrap;
  cursor: pointer;
}
.flag svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.flag.on {
  border-color: var(--danger);
  background: var(--danger-soft);
  color: var(--danger);
}
.flag.on svg {
  fill: currentColor;
}
.field input[type='checkbox'] {
  margin: 0 8px;
}
</style>
