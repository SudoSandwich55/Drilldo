<script setup>
import { ref } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import SourceInfo from '../components/SourceInfo.vue'
import router from '../router/index'
import { shuffle } from '@/utils'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const store = useViewerStore()

questionRepo.where('showResults', true).update({ showResults: false })
// clear leftovers from a previous test, otherwise they skew the score
questionRepo.where('score', (value) => value !== 0).update({ score: 0 })
answerRepo.where('isSelected', true).update({ isSelected: false })
questionRepo
  .where('maxScore', (value) => {
    return value >= 1
  })
  .update({ maxScore: 0 })

store.index = 0
store.showMobileMenu = false
store.viewMode = false
store.editMode = false
const { index } = storeToRefs(store)
const { questions } = storeToRefs(store)

const questionNumber = ref(questionRepo.all().length)
const maxAnswerNumber = ref(4)
const weightedSorting = ref(true)
const testReady = ref(false)

if (questionRepo.all().length === 0) {
  router.push('/')
}

function testSetup() {
  const testQuestions = shuffle(questionRepo.with('answers').get())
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
  // keep only the desired number of questions (from the start)
  if (questionNumber.value >= 0) {
    testQuestions.length = questionNumber.value
    shuffle(testQuestions)
  }

  testQuestions.forEach(function (question) {
    shuffle(question.answers)

    // keep only the desired number of answers, with at least one correct if the question has any
    const max = maxAnswerNumber.value
    if (max > 0 && max < question.answers.length) {
      let tempAnswers = question.answers.slice(0, max)
      while (question.answers.some((a) => a.correct) && !tempAnswers.some((a) => a.correct)) {
        tempAnswers = shuffle([...question.answers]).slice(0, max)
      }
      question.answers = tempAnswers
    }

    question.maxScore = question.answers.filter((a) => a.correct).length
    questionRepo.where('id', question.id).update({ maxScore: question.maxScore })
  })

  questions.value = testQuestions
  testReady.value = !testReady.value
}
function validateQuestionNumber() {
  if (questionNumber.value > questionRepo.all().length) {
    questionNumber.value = questionRepo.all().length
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
  <div v-if="!testReady" class="page">
    <div>
      <h1>{{ t('test.setupTitle') }}</h1>
      <SourceInfo />
    </div>
    <div class="card stack">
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
      <button class="button" @click="testSetup()">{{ t('test.start') }}</button>
    </div>
  </div>
  <div v-else class="page">
    <div>
      <h1>{{ t('test.title') }}</h1>
      <SourceInfo />
    </div>
    <QuestionComponent
      v-if="questions.length >= 1"
      :key="questions[index].id"
      :question="questions[index]" />
    <QuestionControlComponent />
  </div>
</template>

<style scoped>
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
.field input[type='checkbox'] {
  margin: 0 8px;
}
</style>
