<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useViewerStore } from '@/stores/viewer'
import { points, grade, answered, isEvaluated } from '@/scoring'
import { t } from '@/i18n'

const store = useViewerStore()
const { questions, index } = storeToRefs(store)

const state = (q) => (isEvaluated(q) ? grade(points(q)) : answered(q) ? 'answered' : '')
const answeredCount = computed(() => questions.value.filter(answered).length)
</script>

<template>
  <!-- long tests start collapsed so the grid doesn't push the question off screen -->
  <details class="grid-box" :open="questions.length <= 30">
    <summary>
      {{ t('grid.title') }}
      {{ t('grid.answered').replace('{a}', answeredCount).replace('{n}', questions.length) }}
    </summary>
    <div class="grid">
      <button
        v-for="(q, i) in questions"
        :key="q.id"
        class="cell"
        :class="[state(q), { current: i === index, flagged: store.flagged.includes(q.id) }]"
        :aria-current="i === index"
        :aria-label="
          `${t('grid.question')} ${i + 1}` +
          (store.flagged.includes(q.id) ? `, ${t('flag.flagged')}` : '')
        "
        @click="index = i">
        {{ i + 1 }}
      </button>
    </div>
  </details>
</template>

<style scoped>
summary {
  cursor: pointer;
  color: var(--muted);
  font-size: 0.9rem;
}
.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.cell {
  position: relative;
  width: 40px;
  height: 36px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--muted);
  font: inherit;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.cell.answered {
  background: var(--primary-soft);
  color: var(--text);
}
.cell.full {
  background: var(--success-soft);
  border-color: var(--success);
  color: var(--success);
}
.cell.part {
  background: var(--warning-soft);
  border-color: var(--warning);
  color: var(--warning);
}
.cell.zero {
  background: var(--danger-soft);
  border-color: var(--danger);
  color: var(--danger);
}
.cell.flagged::after {
  content: '';
  position: absolute;
  top: -1px;
  right: -1px;
  border-top-right-radius: 8px;
  border-style: solid;
  border-width: 0 14px 14px 0;
  border-color: transparent var(--danger) transparent transparent;
}
.cell.current {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary);
  font-weight: 700;
}
</style>
