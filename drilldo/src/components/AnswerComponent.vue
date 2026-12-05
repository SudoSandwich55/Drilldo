<script setup>
import { computed } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'
import { useRepo } from 'pinia-orm'

import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'

const answerRepo = useRepo(AnswerModel)
const questionRepo = useRepo(QuestionModel)

const props = defineProps(['questionId', 'answerId'])
const store = useViewerStore()
const { viewMode } = storeToRefs(store)

const answer = computed(() => answerRepo.find(props.answerId))
const showResults = computed(() => questionRepo.find(props.questionId).showResults)
const state = computed(() => ({
  selected: answer.value.isSelected && !(showResults.value && viewMode.value),
  correct: showResults.value && answer.value.correct,
  incorrect:
    showResults.value && !viewMode.value && !answer.value.correct && answer.value.isSelected,
}))

function toggleSelection() {
  answerRepo.save({
    id: props.answerId,
    isSelected: !answerRepo.find(props.answerId).isSelected,
  })

  // counting the score
  if (
    (answerRepo.find(props.answerId).isSelected && answerRepo.find(props.answerId).correct) ||
    (!answerRepo.find(props.answerId).isSelected && !answerRepo.find(props.answerId).correct)
  ) {
    questionRepo.save({
      id: props.questionId,
      score: Number(questionRepo.find(props.questionId).score) + 1,
    })
  } else {
    questionRepo.save({
      id: props.questionId,
      score: Number(questionRepo.find(props.questionId).score) - 1,
    })
  }
}
</script>

<template>
  <button
    class="answer"
    :class="state"
    :aria-pressed="state.selected"
    :disabled="showResults"
    @click="toggleSelection()">
    <span class="mark" aria-hidden="true">{{
      state.incorrect ? '✗' : state.selected || state.correct ? '✓' : ''
    }}</span>
    <span>{{ answer.text }}</span>
  </button>
</template>

<style scoped>
.answer {
  --c: var(--primary);
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  text-align: left;
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition:
    border-color 0.15s,
    background-color 0.15s;
}
.answer:disabled {
  cursor: default;
}
.mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  border: 2px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
}
.answer.correct {
  --c: var(--success);
  background: var(--success-soft);
}
.answer.incorrect {
  --c: var(--danger);
  background: var(--danger-soft);
}
.answer.selected:not(.correct, .incorrect) {
  background: var(--primary-soft);
}
.answer.selected,
.answer.correct,
.answer.incorrect {
  border-color: var(--c);
}
.answer.correct .mark,
.answer.incorrect .mark {
  border-color: var(--c);
  color: var(--c);
}
.answer.selected .mark {
  background: var(--c);
  border-color: var(--c);
  color: var(--on-color);
}
.answer.selected {
  font-weight: 600;
}

@media (hover: hover) {
  .answer:not(:disabled):hover {
    border-color: var(--primary);
  }
}
</style>
