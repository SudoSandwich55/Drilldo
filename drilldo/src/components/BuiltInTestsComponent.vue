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
    <button v-for="set in builtinSets" :key="set.file" class="button" @click="loadBuiltin(set)">
      {{ set.name }}
    </button>
    <template v-if="questionRepo.all().length > 0 && !store.statsLoaded">
      <p class="muted">{{ t('stats.optional') }}</p>
      <UploadJsonComponent :button-text="t('stats.loadButton')" @data="applyStats" />
    </template>
  </section>
</template>
