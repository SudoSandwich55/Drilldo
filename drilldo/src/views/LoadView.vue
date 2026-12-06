<script setup>
import UploadJsonComponent from '../components/UploadJsonComponent.vue'
import SourceInfo from '../components/SourceInfo.vue'
import QuestionModel from '../models/question'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import { loadUpload, applyStats, clearSet } from '@/questionSet'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

store.showMobileMenu = false
</script>

<template>
  <div class="page">
    <div>
      <h1>{{ t('load.title') }}</h1>
      <SourceInfo />
    </div>
    <section class="card stack">
      <p>{{ t('load.first') }}</p>
      <UploadJsonComponent :button-text="t('load.button')" @data="loadUpload" />
    </section>
    <template v-if="questionRepo.all().length">
      <section v-if="!store.statsLoaded" class="card stack">
        <p class="muted">{{ t('load.statsText') }}</p>
        <UploadJsonComponent :button-text="t('stats.loadButton')" @data="applyStats" />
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
        <button class="button red" @click="clearSet()">
          {{ t('load.resetButton') }}
        </button>
      </section>
    </template>
  </div>
</template>
