<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import ModifyQuestionComponent from '../components/ModifyQuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import { downloadString } from '@/utils'
import { isChanged, saveQuestion } from '@/questionSet'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

questionRepo.where('showResults', false).update({ showResults: false })

store.showMobileMenu = false
store.viewMode = false

// edit one category at a time, null = all; shown once the set has a named category
const category = ref(null)
const categories = computed(() => {
  const list = [...new Set(questionRepo.all().map((q) => q.category))]
  return list.some(Boolean) ? list.sort((a, b) => (a === '') - (b === '')) : []
})
function load() {
  const c = category.value
  store.questions = questionRepo
    .with('answers', (q) => q.orderBy('order'))
    .orderBy('number')
    .get()
    .filter((q) => c === null || q.category === c)
  if (store.questions.length === 0) store.questions = [questionRepo.make()]
  store.index = 0
}
load()

// unsaved edits: the dialog lists them and asks to save them, throw them away, or stay;
// resolves to true when it's fine to go on
const leaveDialog = ref(null)
const unsaved = ref([])
async function settle() {
  unsaved.value = store.questions.filter(isChanged)
  if (!unsaved.value.length) return true
  const dialog = leaveDialog.value
  dialog.returnValue = '' // Esc closes it without a value: stay
  dialog.showModal()
  const choice = await new Promise((resolve) =>
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true }),
  )
  if (choice === 'save') unsaved.value.forEach((q) => saveQuestion(q))
  return choice === 'save' || choice === 'discard'
}
onBeforeRouteLeave(settle)
// reload or closing the tab: only the browser's own prompt is possible there
const warnUnload = (e) => store.questions.some(isChanged) && e.preventDefault()
onMounted(() => window.addEventListener('beforeunload', warnUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnload))

// switching the category rebuilds the list, so it asks too; staying puts the choice back
let loaded = null
watch(category, async (c, old) => {
  if (c === loaded) return
  if (await settle()) {
    loaded = c
    load()
  } else category.value = old
})

const { index } = storeToRefs(store)
const { questions } = storeToRefs(store)
// right after the current question, in the chosen category (none under all), and shown at once;
// when its number is taken, saving it moves the following questions up (validateQuestionNumber)
function addQuestion() {
  const current = questions.value[index.value]
  const added = questionRepo.make({ number: current.number + 1, category: category.value ?? '' })
  questions.value.splice(index.value + 1, 0, added)
  index.value++
}
function deleteQuestion() {
  questionRepo.destroy(questions.value[index.value].id)
  questions.value.splice(index.value, 1)
  store.previous()
  // the category's last question gone: back to all
  if (questions.value.length === 0) {
    if (category.value === null) load()
    else category.value = null
  }
}
function downloadQuestions() {
  let questions = JSON.parse(
    JSON.stringify(questionRepo.with('answers', (q) => q.orderBy('order')).get()),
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
  downloadString(JSON.stringify(file, null, 2), 'text/json', 'questions.json')
}
</script>

<template>
  <div class="page">
    <div>
      <h1>{{ t('edit.title') }}</h1>
      <p class="muted">{{ t('edit.note') }}</p>
    </div>
    <select v-if="categories.length" v-model="category" :aria-label="t('category.label')">
      <option :value="null">{{ t('category.all') }}</option>
      <option v-for="c in categories" :key="c" :value="c">{{ c || t('category.none') }}</option>
    </select>
    <ModifyQuestionComponent
      v-if="store.questions.length >= 1"
      :key="questions[index].id"
      :question-id="questions[index].id" />
    <div class="button-row">
      <button class="button red" @click="deleteQuestion()">{{ t('edit.delete') }}</button>
      <button class="button light" @click="downloadQuestions()">{{ t('edit.download') }}</button>
      <button class="button green" @click="addQuestion()">{{ t('edit.add') }}</button>
    </div>
    <QuestionControlComponent />
    <dialog ref="leaveDialog" class="card leave-dialog">
      <form method="dialog" class="stack">
        <p>{{ t('edit.unsaved') }}</p>
        <ul>
          <li v-for="q in unsaved" :key="q.id">
            {{ q.number }}. {{ q.question || t('edit.untitled') }}
          </li>
        </ul>
        <div class="button-row">
          <button class="button" value="save">{{ t('edit.saveAll') }}</button>
          <button class="button red" value="discard">{{ t('edit.discard') }}</button>
          <button class="button light" value="stay" autofocus>{{ t('edit.stay') }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.leave-dialog {
  /* the global reset zeroes margins, auto is what centres a modal dialog */
  margin: auto;
  width: min(520px, calc(100vw - 32px));
  color: var(--text);
}
.leave-dialog::backdrop {
  background: rgb(0 0 0 / 0.4);
}
.leave-dialog ul {
  /* 10 questions, then it scrolls; a low screen gets fewer */
  max-height: min(15em, 50vh);
  overflow: auto;
  padding-left: 20px;
}
.leave-dialog li {
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
