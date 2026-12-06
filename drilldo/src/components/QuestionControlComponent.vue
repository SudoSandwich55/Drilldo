<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useViewerStore } from '@/stores/viewer'
import { evaluate, isEvaluated } from '@/scoring'
import { t } from '@/i18n'

// mode: none = editor (slider only), 'browse' = explore one by one, 'each' = evaluate per question,
// 'end' = submit at the end, 'review' = browsing a finished test
const props = defineProps(['mode'])
const emit = defineEmits(['finish', 'results'])
const store = useViewerStore()
const { index, questions } = storeToRefs(store)

const current = computed(() => questions.value[index.value])
const isLast = computed(() => index.value === questions.value.length - 1)
const currentEvaluated = computed(() => isEvaluated(current.value))

function next() {
  if (props.mode === 'each' && !currentEvaluated.value) evaluate(current.value, true)
  else if (props.mode === 'each' && isLast.value) emit('finish')
  else store.next()
}
</script>

<template>
  <div class="question-control">
    <!-- arrows last, so they sit at the very bottom in every mode -->
    <div v-if="mode && mode !== 'browse'" class="button-row">
      <!-- disabled rather than hidden, so the bar keeps its height -->
      <template v-if="mode === 'each'">
        <button class="button light" :disabled="currentEvaluated" @click="evaluate(current, true)">
          {{ t('ctrl.results') }}
        </button>
        <button class="button light" @click="emit('finish')">{{ t('ctrl.finish') }}</button>
      </template>
      <button v-else-if="mode === 'end'" class="button light" @click="emit('finish')">
        {{ t('ctrl.submit') }}
      </button>
      <button v-else class="button light" @click="emit('results')">
        {{ t('ctrl.backToResults') }}
      </button>
    </div>
    <div class="controls-container">
      <button
        v-if="mode"
        class="button light"
        :disabled="index === 0"
        :aria-label="t('ctrl.previous')"
        @click="store.previous()">
        ‹ <span class="label">{{ t('ctrl.previous') }}</span>
      </button>
      <div class="slider-container">
        <input
          v-model.number="store.index"
          class="slider"
          type="range"
          min="0"
          :max="questions.length - 1"
          step="1"
          :aria-label="t('ctrl.position')" />
        <div class="slider-index muted">{{ index + 1 }} / {{ questions.length }}</div>
      </div>
      <button
        v-if="mode"
        class="button"
        :disabled="mode !== 'each' && isLast"
        :aria-label="t('ctrl.next')"
        @click="next()">
        <span class="label">{{ t('ctrl.next') }}</span> ›
      </button>
    </div>
  </div>
</template>

<style scoped>
/* rests at the bottom of the screen (margin-top: auto) and stays there on long questions (sticky) */
.question-control {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
  background: var(--bg);
  border-top: 1px solid var(--border);
}
.controls-container {
  display: flex;
  align-items: center;
  gap: 12px;
}
.controls-container > .button {
  min-width: 56px;
}
.slider-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.slider {
  width: 100%;
}
.slider-index {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 479px) {
  .label {
    display: none;
  }
}
</style>
