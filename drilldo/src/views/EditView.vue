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
import { exportSet, isChanged, persistSet, saveQuestions } from '@/questionSet'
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
  if (choice === 'save') saveQuestions(unsaved.value)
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
// another set picked in the menu: show its questions, from all categories; no dialog, the
// saved edits are kept with the set. A built-in set turned into the user's copy keeps the list.
watch(
  () => store.source,
  () => {
    if (store.questions.some((q) => questionRepo.find(q.id))) return
    loaded = null // the category watch above then doesn't ask
    category.value = null
    load()
  },
)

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
  const id = questions.value[index.value].id
  const stored = questionRepo.find(id) // an unsaved new question isn't in the kept set either
  questionRepo.destroy(id)
  questions.value.splice(index.value, 1)
  store.previous()
  // the category's last question gone: back to all
  if (questions.value.length === 0) {
    if (category.value === null) load()
    else category.value = null
  }
  if (stored) persistSet()
}
function downloadQuestions() {
  downloadString(JSON.stringify(exportSet(), null, 2), 'text/json', 'questions.json')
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
