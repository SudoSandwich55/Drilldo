<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'

import QuestionModel from '../models/question'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import SourceInfo from '../components/SourceInfo.vue'
import router from '../router/index'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

questionRepo.where('showResults', false).update({ showResults: true })

store.index = 0
store.showMobileMenu = false
store.viewMode = true
store.editMode = false
store.questions = questionRepo.with('answers').get()
const { index } = storeToRefs(store)
const { questions } = storeToRefs(store)

if (questionRepo.all().length === 0) {
  router.push('/')
}
</script>

<template>
  <div class="page">
    <div>
      <h1>{{ t('explore.title') }}</h1>
      <SourceInfo />
    </div>
    <QuestionComponent
      v-if="questions.length >= 1"
      :key="questions[index].id"
      :question="questions[index]" />
    <QuestionControlComponent />
  </div>
</template>
