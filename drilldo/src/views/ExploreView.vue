<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'

import QuestionModel from '../models/question'
import QuestionComponent from '../components/QuestionComponent.vue'
import QuestionControlComponent from '../components/QuestionControlComponent.vue'
import router from '../router/index'
import { t } from '@/i18n'
import { categoriesOf } from '@/questionSet'

const questionRepo = useRepo(QuestionModel)
const store = useViewerStore()

questionRepo.where('showResults', false).update({ showResults: true })

store.showMobileMenu = false
store.viewMode = true

if (questionRepo.all().length === 0) {
  router.push('/')
}

const all = questionRepo
  .with('answers', (q) => q.orderBy('order'))
  .orderBy('number')
  .get()
const query = ref('')
// case and diacritics insensitive, so "uzemneni" finds "uzemnění"
const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
const searchable = all.map((q) =>
  norm([q.question, q.explanation, q.category, ...q.answers.map((a) => a.text)].join(' ')),
)
const categories = categoriesOf(all)
// the remembered filter may belong to another set
if (!categories.includes(store.exploreCategory)) store.exploreCategory = null
const list = computed(() => {
  const q = norm(query.value.trim())
  const c = store.exploreCategory
  return all.filter((x, i) => (c === null || x.category === c) && (!q || searchable[i].includes(q)))
})

// one-by-one position, remembered per set as the question number: ids change whenever a set is loaded again
const saved = computed({
  get: () => store.explorePos[store.source],
  set: (number) => (store.explorePos = { ...store.explorePos, [store.source]: number }),
})
const savedIndex = () =>
  Math.max(
    0,
    list.value.findIndex((q) => q.number === saved.value),
  )
const atStart = computed(() => !saved.value || saved.value === list.value[0]?.number)

// one-by-one view pages through the search results with the shared controls
const { questions, index } = storeToRefs(store)
watch(
  list,
  (l) => {
    questions.value = l
    index.value = savedIndex()
  },
  { immediate: true },
)
watch(index, (i) => {
  if (!store.exploreAsList && list.value[i]) saved.value = list.value[i].number
})

function fromStart() {
  saved.value = list.value[0]?.number
  index.value = 0
  window.scrollTo(0, 0)
}
</script>

<template>
  <div class="page">
    <h1>{{ t('explore.title') }}</h1>
    <div class="toolbar">
      <input
        v-model="query"
        type="search"
        :placeholder="t('explore.search')"
        :aria-label="t('explore.search')" />
      <select
        v-if="categories.length"
        v-model="store.exploreCategory"
        :aria-label="t('category.label')">
        <option :value="null">{{ t('category.all') }}</option>
        <option v-for="c in categories" :key="c" :value="c">
          {{ c || t('category.none') }}
        </option>
      </select>
      <div class="seg" role="group" :aria-label="t('explore.view')">
        <button :aria-pressed="store.exploreAsList" @click="store.exploreAsList = true">
          {{ t('explore.list') }}
        </button>
        <button :aria-pressed="!store.exploreAsList" @click="store.exploreAsList = false">
          {{ t('explore.single') }}
        </button>
      </div>
      <button
        v-if="!store.exploreAsList"
        class="button light"
        :disabled="atStart"
        @click="fromStart()">
        {{ t('explore.fromStart') }}
      </button>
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
.toolbar select {
  flex: 0 0 auto;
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
  min-height: var(--control);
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
@media (max-width: 599px) {
  /* narrow screens: the category picker shares a row with the view toggle */
  .toolbar select {
    flex: 1 1 120px;
    min-width: 0;
  }
}
</style>
