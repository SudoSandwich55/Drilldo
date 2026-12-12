<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import UploadJsonComponent from '../components/UploadJsonComponent.vue'
import QuestionModel from '../models/question'
import { builtinSets, loadBuiltin, applyStats } from '@/questionSet'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()
</script>

<template>
  <section class="card stack">
    <h2>{{ t('builtin.heading') }}</h2>
    <!-- once a set is loaded, starting the test is the main action, not picking a set -->
    <button
      v-for="set in builtinSets"
      :key="set.file"
      class="button"
      :class="{ light: questionRepo.all().length }"
      @click="loadBuiltin(set)">
      {{ set.name }}
    </button>
    <button class="button light" @click="$router.push('/load')">{{ t('home.upload') }}</button>
    <template v-if="questionRepo.all().length > 0 && !store.statsLoaded">
      <p class="muted">{{ t('stats.optional') }}</p>
      <UploadJsonComponent :button-text="t('stats.loadButton')" @data="applyStats" />
    </template>
  </section>
</template>
