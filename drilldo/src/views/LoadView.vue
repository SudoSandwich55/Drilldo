<script setup>
import UploadJsonComponent from '../components/UploadJsonComponent.vue'
import SourceInfo from '../components/SourceInfo.vue'
import QuestionModel from '../models/question'
import AnswerModel from '../models/answer'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const answerRepo = useRepo(AnswerModel)
const store = useViewerStore()

store.showMobileMenu = false

function getData(data, source) {
  store.source = source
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
      image: item.image,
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
  <div class="page">
    <div>
      <h1>{{ t('load.title') }}</h1>
      <SourceInfo />
    </div>
    <section v-if="questionRepo.all().length === 0" class="card stack">
      <p>{{ t('load.first') }}</p>
      <UploadJsonComponent :button-text="t('load.button')" @data="getData" />
    </section>
    <template v-else>
      <section v-if="!store.statsLoaded" class="card stack">
        <p class="muted">{{ t('load.statsText') }}</p>
        <UploadJsonComponent :button-text="t('stats.loadButton')" @data="getStats" />
      </section>
      <section class="card stack">
        <p class="muted">{{ t('home.exploreText') }}</p>
        <button class="button" @click="$router.push('/explore')">
          {{ t('home.exploreButton') }}
        </button>
        <p class="muted">{{ t('home.testText') }}</p>
        <button class="button" @click="$router.push('/test')">{{ t('home.testButton') }}</button>
      </section>
      <section class="card stack">
        <p class="muted">{{ t('load.resetText') }}</p>
        <button
          class="button red"
          @click="
            () => {
              questionRepo.flush()
              answerRepo.flush()
              store.source = ''
            }
          ">
          {{ t('load.resetButton') }}
        </button>
      </section>
    </template>
  </div>
</template>
