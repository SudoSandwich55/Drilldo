<script setup>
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

store.index = 0
store.showMobileMenu = false
store.viewMode = false
store.questions = questionRepo.with('answers', (q) => q.orderBy('order')).get()
if (questionRepo.all().length === 0) {
  store.questions = [questionRepo.make()]
}

const { index } = storeToRefs(store)
const { questions } = storeToRefs(store)
function addQuestion() {
  const number = Math.max(...questions.value.map((o) => o.number)) + 1
  questions.value.push(questionRepo.make({ number: number }))
}
function deleteQuestion() {
  questionRepo.destroy(questions.value[index.value].id)
  questions.value.splice(index.value, 1)
  store.previous()
  if (questionRepo.all().length === 0) {
    store.questions = [questionRepo.make()]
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
