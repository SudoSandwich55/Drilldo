<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import UploadJsonComponent from '../components/UploadJsonComponent.vue'
import DataFile from '../components/DataFile.vue'
import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const store = useViewerStore()

function fetchData(data, source) {
  store.source = source
  questionRepo.flush()
  answerRepo.flush()
  data.forEach(function (item) {
    let maxScore = 0
    item.answers.forEach(function (answer) {
      if (answer.correct) {
        maxScore++
      }
    })
    questionRepo.save({
      number: item.number,
      question: item.question,
      maxScore: maxScore,
      answers: item.answers,
    })
  })
}
function getStats(stats) {
  if (stats.length != questionRepo.all().length) {
    console.error("Error loading stats: Number of questions doesn't match")
  }
  stats.forEach(function (item) {
    questionRepo
      .where('number', item.number)
      .update({ numCorrect: item.numCorrect, numIncorrect: item.numIncorrect })
  })
  store.statsLoaded = true
}
</script>

<template>
  <section class="card stack">
    <h2>{{ t('builtin.heading') }}</h2>
    <DataFile name="FEKT Paragraf 4" filename="paragraf4.json" @data="fetchData" />
    <template v-if="questionRepo.all().length > 0 && !store.statsLoaded">
      <p class="muted">{{ t('stats.optional') }}</p>
      <UploadJsonComponent :button-text="t('stats.loadButton')" @data="getStats" />
    </template>
  </section>
</template>
