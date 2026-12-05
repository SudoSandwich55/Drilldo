<script setup>
import { nextTick } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import { downloadString } from '@/utils'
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
  let stats = JSON.parse(JSON.stringify(questionRepo.all()))

  // keep only the statistics related attributes of the objects
  stats.forEach(function (item, index) {
    stats[index] = {
      number: item.number,
      numCorrect: item.numCorrect,
      numIncorrect: item.numIncorrect,
    }
  })
  stats = stats.sort((a, b) => a.number - b.number)
  downloadString(JSON.stringify(stats, null, 2), 'text/json', 'stats.json')
}
</script>

<template>
  <div class="question-control">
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
          v-model="store.index"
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
    <div v-if="!viewMode && !editMode" class="button-row">
      <button
        v-if="!questionRepo.find(questions[index].id).showResults"
        class="button light"
        @click="showRes()">
        {{ t('ctrl.results') }}
      </button>
      <button class="button light" @click="downloadData()">
        {{ t('ctrl.downloadStats') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
/* stays reachable at the bottom of the screen on long questions */
.question-control {
  position: sticky;
  bottom: 0;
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
