<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import BuiltInTestsComponent from '../components/BuiltInTestsComponent.vue'
import KeyboardShortcuts from '../components/KeyboardShortcuts.vue'
import QuestionModel from '../models/question'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

store.showMobileMenu = false
</script>

<template>
  <div class="page">
    <h1>{{ t('home.title') }}</h1>
    <div v-if="questionRepo.all().length" class="button-row start">
      <button class="button" @click="$router.push('/test')">{{ t('home.testButton') }}</button>
      <button class="button light" @click="$router.push('/explore')">
        {{ t('home.exploreButton') }}
      </button>
    </div>
    <BuiltInTestsComponent />
    <KeyboardShortcuts />
  </div>
</template>

<style scoped>
/* the main thing to do here, so bigger than the other buttons */
.start .button {
  min-height: calc(var(--control) + 12px);
  font-size: 1.05rem;
}
@media (pointer: fine) {
  .start .button {
    min-height: calc((var(--control) + 12px) * 0.8);
    font-size: 0.95rem;
  }
}
</style>
