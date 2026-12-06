<script setup>
import { nextTick } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import { downloadString } from '@/utils'
import { currentStats } from '@/questionSet'
import { t } from '@/i18n'

const MathJax = window.MathJax

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

const { index } = storeToRefs(store)
const { viewMode } = storeToRefs(store)
const { editMode } = storeToRefs(store)
const { questions } = storeToRefs(store)

async function showRes() {
  const questionId = questions.value[index.value].id
  questionRepo.save({
    id: questionId,
    showResults: true,
  })
  if (!viewMode.value) {
    if (questionRepo.find(questionId).score === questionRepo.find(questionId).maxScore) {
      questionRepo.save({
        id: questionId,
        numCorrect: Number(questionRepo.find(questionId).numCorrect) + 1,
      })
    } else {
      questionRepo.save({
        id: questionId,
        numIncorrect: Number(questionRepo.find(questionId).numIncorrect) + 1,
      })
    }
  }
  await nextTick()
  MathJax.typeset()
}
async function next() {
  const questionId = questions.value[index.value].id
  if (!questionRepo.find(questionId).showResults) {
    showRes()
  } else {
    store.next()
  }
  await nextTick()
  MathJax.typeset()
}
function previous() {
  store.previous()
}
function downloadData() {
  downloadString(JSON.stringify(currentStats(), null, 2), 'text/json', 'stats.json')
}
</script>

<template>
  <div class="question-control">
    <!-- arrows last, so they sit at the very bottom in every mode -->
    <div v-if="!viewMode && !editMode" class="button-row">
      <!-- disabled rather than hidden, so the bar keeps its height -->
      <button
        class="button light"
        :disabled="questionRepo.find(questions[index].id).showResults"
        @click="showRes()">
        {{ t('ctrl.results') }}
      </button>
      <button class="button light" @click="downloadData()">
        {{ t('ctrl.downloadStats') }}
      </button>
    </div>
    <div class="controls-container">
      <button
        v-if="!editMode"
        class="button light"
        :aria-label="t('ctrl.previous')"
        @click="previous()">
        ‹ <span class="label">{{ t('ctrl.previous') }}</span>
      </button>
      <div class="slider-container">
        <input
          v-model.number="store.index"
          class="slider"
          type="range"
          min="0"
          :max="questions.length - 1"
          step="1"
          :aria-label="t('ctrl.position')"
          :disabled="!store.viewMode && !store.editMode" />
        <div class="slider-index muted">{{ 1 + Number(index) }} / {{ questions.length }}</div>
      </div>
      <button v-if="!editMode" class="button" :aria-label="t('ctrl.next')" @click="next()">
        <span class="label">{{ t('ctrl.next') }}</span> ›
      </button>
    </div>
  </div>
</template>

<style scoped>
/* rests at the bottom of the screen (margin-top: auto) and stays there on long questions (sticky) */
.question-control {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
  background: var(--bg);
  border-top: 1px solid var(--border);
}
.controls-container {
  display: flex;
  align-items: center;
  gap: 12px;
}
.controls-container > .button {
  min-width: 56px;
}
.slider-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.slider {
  width: 100%;
}
.slider-index {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 479px) {
  .label {
    display: none;
  }
}
</style>
