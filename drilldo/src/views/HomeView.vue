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
    <div>
      <h1>Drilldo</h1>
      <p class="muted">{{ t('home.tagline') }}</p>
    </div>
    <BuiltInTestsComponent />
    <section v-if="questionRepo.all().length" class="card stack">
      <p class="muted">{{ t('home.exploreText') }}</p>
      <button class="button" @click="$router.push('/explore')">
        {{ t('home.exploreButton') }}
      </button>
      <p class="muted">{{ t('home.testText') }}</p>
      <button class="button" @click="$router.push('/test')">{{ t('home.testButton') }}</button>
    </section>
    <section class="card stack">
      <h2>{{ t('home.loadHeading') }}</h2>
      <p class="muted">{{ t('home.loadText') }}</p>
      <button class="button light" @click="$router.push('/load')">
        {{ t('home.loadButton') }}
      </button>
    </section>
    <KeyboardShortcuts />
  </div>
</template>
