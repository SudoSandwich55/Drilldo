<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref } from 'vue'
import Compressor from 'compressorjs'
import { t } from '@/i18n'

import ModifyAnswerComponent from './ModifyAnswerComponent.vue'
import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import { TYPES, GRADINGS, shiftNumbers } from '@/questionSet'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const props = defineProps(['questionId'])
const store = useViewerStore()

store.editQuestion = store.questions[store.index]

const { editQuestion } = storeToRefs(store)

const fileInput = ref(null)
const explanationFileInput = ref(null)
// the set's categories to pick from, or a new one typed in; '' is not a name
const knownCategories = [...new Set(questionRepo.all().map((q) => q.category))].filter(Boolean)
const NEW = null // the select's "new category" option, never a name
const typingNew = ref(false)
const newCategoryInput = ref(null)
const categoryChoice = computed({
  get: () =>
    typingNew.value || !['', ...knownCategories].includes(editQuestion.value.category)
      ? NEW
      : editQuestion.value.category,
  set: (value) => {
    typingNew.value = value === NEW
    editQuestion.value.category = value ?? ''
    if (value === NEW) nextTick(() => newCategoryInput.value?.focus())
  },
})
// a new question goes in at its number and the ones from there on move up;
// an existing question can't take a used number and keeps its own
function validateQuestionNumber() {
  const q = editQuestion.value
  const stored = questionRepo.find(q.id)
  q.number = Math.round(Number(q.number))
  if (!(q.number >= 1)) q.number = stored?.number ?? 1
  const taken = questionRepo.where('number', q.number).first()
  if (!taken || taken.id === q.id) return
  if (stored) q.number = stored.number
  else shiftNumbers(q.number, q.id)
}
function addAnswer() {
  editQuestion.value.answers = editQuestion.value.answers.concat(
    answerRepo.make({ questionId: props.questionId }),
  )
}
function saveQuestion() {
  validateQuestionNumber()
  // the editor's list order is the file order, and the correct order for order questions
  editQuestion.value.answers.forEach((a, i) => (a.order = i))
  answerRepo.where('questionId', props.questionId).delete()
  questionRepo.save(editQuestion.value)
}
// field: 'image' or 'explanationImage'
function handleImageUpload(event, field) {
  if (event.target.files[0] !== undefined) {
    const file = event.target.files[0]
    new Compressor(file, {
      maxWidth: 600,
      convertSize: 100000,
      convertTypes: ['image/png', 'image/webp'],
      success(result) {
        var reader = new FileReader()
        reader.readAsDataURL(result)
        reader.onloadend = function () {
          var base64data = reader.result
          editQuestion.value[field] = base64data
        }
      },
      error(err) {
        console.log(err.message)
      },
    })
  }
}
</script>

<template>
  <div class="card stack">
    <div class="question-title">
      <input
        v-model="editQuestion.number"
        class="number"
        type="number"
        name="number"
        :aria-label="t('q.number')" />
      <input
        v-model="editQuestion.question"
        type="text"
        name="title"
        :placeholder="t('q.titlePlaceholder')" />
    </div>
    <div class="type-row">
      <label>
        <span>{{ t('q.type') }}</span>
        <select v-model="editQuestion.type">
          <option v-for="type in TYPES" :key="type" :value="type">{{ t('type.' + type) }}</option>
        </select>
      </label>
      <label>
        <span>{{ t('category.label') }}</span>
        <select v-model="categoryChoice">
          <option value="">{{ t('category.none') }}</option>
          <option v-for="c in knownCategories" :key="c" :value="c">{{ c }}</option>
          <option :value="NEW">{{ t('category.new') }}</option>
        </select>
        <input
          v-if="categoryChoice === NEW"
          ref="newCategoryInput"
          v-model.trim="editQuestion.category"
          type="text"
          :placeholder="t('category.newName')"
          :aria-label="t('category.newName')" />
      </label>
      <label v-if="editQuestion.type === 'order'">
        <span>{{ t('q.grading') }}</span>
        <select v-model="editQuestion.grading">
          <option v-for="g in GRADINGS" :key="g" :value="g">{{ t('grading.' + g) }}</option>
        </select>
      </label>
    </div>
    <p v-if="editQuestion.type === 'order'" class="muted">{{ t('q.orderHint') }}</p>
    <p v-if="editQuestion.type === 'input'" class="muted">{{ t('q.inputHint') }}</p>
    <p v-if="editQuestion.type === 'flashcard'" class="muted">{{ t('q.flashcardHint') }}</p>
    <div class="button-row">
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        hidden
        @change="handleImageUpload($event, 'image')" />
      <button class="button light" @click="fileInput.click()">{{ t('q.uploadImage') }}</button>
      <button v-if="editQuestion.image !== ''" class="button red" @click="editQuestion.image = ''">
        {{ t('q.deleteImage') }}
      </button>
    </div>
    <img v-if="editQuestion.image !== ''" class="image" :src="editQuestion.image" alt="" />
    <div class="stack">
      <ModifyAnswerComponent
        v-for="answer in editQuestion.answers"
        :key="answer.id"
        :answer-id="answer.id" />
    </div>
    <textarea
      v-model="editQuestion.explanation"
      rows="3"
      :placeholder="t('q.explanationPlaceholder')"
      :aria-label="t('q.explanation')" />
    <div class="button-row">
      <input
        ref="explanationFileInput"
        type="file"
        accept="image/*"
        hidden
        @change="handleImageUpload($event, 'explanationImage')" />
      <button class="button light" @click="explanationFileInput.click()">
        {{ t('q.uploadExplanationImage') }}
      </button>
      <button
        v-if="editQuestion.explanationImage"
        class="button red"
        @click="editQuestion.explanationImage = ''">
        {{ t('q.deleteExplanationImage') }}
      </button>
    </div>
    <img
      v-if="editQuestion.explanationImage"
      class="image"
      :src="editQuestion.explanationImage"
      alt="" />
    <div class="button-row">
      <button class="button" @click="saveQuestion()">{{ t('q.save') }}</button>
      <button class="button green" @click="addAnswer()">{{ t('q.addAnswer') }}</button>
    </div>
  </div>
</template>

<style scoped>
.type-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.type-row label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 200px;
  font-size: 0.9rem;
  color: var(--muted);
}
.question-title {
  display: flex;
  gap: 8px;
}
.question-title input[type='text'] {
  flex: 1;
}
.number {
  width: 80px;
  text-align: right;
}
.image {
  max-width: 100%;
  align-self: center;
  border-radius: var(--radius);
}
</style>
