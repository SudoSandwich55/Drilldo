<script setup>
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from '../models/question'
import { t } from '@/i18n'

const store = useViewerStore()
const questionRepo = useRepo(QuestionModel)
</script>

<template>
  <p v-if="questionRepo.all().length" class="source muted">
    {{ t('source.label') }}
    <strong>{{ store.source || t('source.unknown') }}</strong>
    · {{ t('source.count') }} {{ questionRepo.all().length }}
  </p>
</template>

<style scoped>
.source {
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}
.source strong {
  color: var(--text);
  font-weight: 600;
}
</style>
