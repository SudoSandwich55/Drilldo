<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import QuestionModel from '../models/question'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import SourceInfo from '../components/SourceInfo.vue'
import router from '../router/index'
import { t } from '@/i18n'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

questionRepo.where('showResults', false).update({ showResults: true })

store.showMobileMenu = false
store.viewMode = true

if (questionRepo.all().length === 0) {
  router.push('/')
}

const all = questionRepo.with('answers').orderBy('number').get()
const query = ref('')
// case and diacritics insensitive, so "uzemneni" finds "uzemnění"
const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
const searchable = all.map((q) =>
  norm([q.question, q.explanation, ...q.answers.map((a) => a.text)].join(' ')),
)
const list = computed(() => {
  const q = norm(query.value.trim())
  return q ? all.filter((_, i) => searchable[i].includes(q)) : all
})

// one-by-one view pages through the search results with the shared controls
const { questions, index } = storeToRefs(store)
watch(
  list,
  (l) => {
    questions.value = l
    index.value = 0
  },
  { immediate: true },
)
</script>

<template>
  <div class="page">
    <div>
      <h1>{{ t('explore.title') }}</h1>
      <SourceInfo />
    </div>
    <div class="toolbar">
      <input
        v-model="query"
        type="search"
        :placeholder="t('explore.search')"
        :aria-label="t('explore.search')" />
      <div class="seg" role="group" :aria-label="t('explore.view')">
        <button :aria-pressed="store.exploreAsList" @click="store.exploreAsList = true">
          {{ t('explore.list') }}
        </button>
        <button :aria-pressed="!store.exploreAsList" @click="store.exploreAsList = false">
          {{ t('explore.single') }}
        </button>
      </div>
    </div>
    <p class="muted" aria-live="polite">{{ t('explore.count') }} {{ list.length }}</p>
    <template v-if="store.exploreAsList">
      <QuestionComponent v-for="q in list" :key="q.id" :question="q" />
    </template>
    <template v-else-if="list[index]">
      <QuestionComponent :key="list[index].id" :question="list[index]" />
      <QuestionControlComponent mode="browse" />
    </template>
    <p v-if="!list.length" class="muted">{{ t('explore.none') }}</p>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.toolbar input {
  flex: 1;
  min-width: 200px;
}
.seg {
  display: flex;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}
.seg button {
  min-height: 44px;
  padding: 0 14px;
  border: 0;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.seg button + button {
  border-left: 1px solid var(--border);
}
.seg button[aria-pressed='true'] {
  background: var(--primary);
  color: var(--primary-text);
  font-weight: 600;
}
</style>
