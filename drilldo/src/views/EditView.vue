<script setup>
import { computed, ref, watch } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import ModifyQuestionComponent from '../components/ModifyQuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import { downloadString } from '@/utils'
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
watch(category, load)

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
  </div>
</template>
