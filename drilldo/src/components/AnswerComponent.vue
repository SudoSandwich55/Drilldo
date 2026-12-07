<script setup>
import { computed } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'
import { useRepo } from 'pinia-orm'

import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import { t } from '@/i18n'

const answerRepo = useRepo(AnswerModel)
const questionRepo = useRepo(QuestionModel)

const props = defineProps(['questionId', 'answerId', 'type'])
const store = useViewerStore()
const { viewMode } = storeToRefs(store)

const answer = computed(() => answerRepo.find(props.answerId))
const showResults = computed(() => questionRepo.find(props.questionId).showResults)
const state = computed(() => ({
  selected: answer.value.isSelected && !(showResults.value && viewMode.value),
  correct: showResults.value && answer.value.correct,
  incorrect:
    showResults.value && !viewMode.value && !answer.value.correct && answer.value.isSelected,
  // a correct answer the user didn't pick, in a test
  missed: showResults.value && !viewMode.value && answer.value.correct && !answer.value.isSelected,
}))

function toggleSelection() {
  const select = !answer.value.isSelected
  // single choice: picking an answer clears the others
  if (select && props.type === 'single') {
    answerRepo.where('questionId', props.questionId).update({ isSelected: false })
  }
  answerRepo.save({ id: props.answerId, isSelected: select })
}
</script>

<template>
  <button
    class="answer"
    :class="[state, type]"
    :aria-pressed="state.selected"
    :disabled="showResults"
    @click="toggleSelection()">
    <span class="mark" aria-hidden="true">{{
      state.incorrect ? '✗' : state.selected || state.correct ? '✓' : ''
    }}</span>
    <span class="text">{{ answer.text }}</span>
    <span v-if="state.missed" class="missed-label">{{ t('answer.missed') }}</span>
  </button>
</template>
