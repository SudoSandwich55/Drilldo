<script setup>
import { computed, onMounted, ref } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { points, grade, formatPoints } from '@/scoring'
import { currentStats } from '@/questionSet'
import { downloadString } from '@/utils'
import { t } from '@/i18n'

const emit = defineEmits(['review', 'retry', 'weak', 'new'])
const store = useViewerStore()
const list = ref(null)
onMounted(() => window.MathJax?.typeset?.([list.value]))

const rows = computed(() =>
  store.questions.map((q) => {
    const p = points(q)
    return { q, p, grade: grade(p) }
  }),
)
const total = computed(() => rows.value.reduce((sum, r) => sum + r.p, 0))
const n = computed(() => rows.value.length)
const pct = computed(() => (n.value ? (total.value / n.value) * 100 : 0))
const count = (g) => rows.value.filter((r) => r.grade === g).length
const fmt = (p) => formatPoints(p, store.locale)

function downloadStats() {
  downloadString(JSON.stringify(currentStats(), null, 2), 'text/json', 'stats.json')
}
</script>

<template>
  <section class="card stack">
    <p class="total">
      <span class="value">{{ fmt(total) }}</span>
      <span class="muted">{{
        t('results.outOf').replace('{n}', n).replace('{pct}', fmt(pct))
      }}</span>
    </p>
    <div class="meter" aria-hidden="true"><i :style="{ width: pct + '%' }" /></div>
    <div class="split">
      <div class="full">
        <b>{{ count('full') }}</b>{{ t('results.full') }}
      </div>
      <div class="part">
        <b>{{ count('part') }}</b>{{ t('results.part') }}
      </div>
      <div class="zero">
        <b>{{ count('zero') }}</b>{{ t('results.zero') }}
      </div>
    </div>
    <div class="button-row">
      <button v-if="count('full') < n" class="button" @click="emit('weak')">
        {{ t('results.weak') }} ({{ n - count('full') }})
      </button>
      <button class="button light" @click="emit('retry')">{{ t('results.retry') }}</button>
      <button class="button light" @click="emit('review', 0)">{{ t('results.review') }}</button>
      <button class="button light" @click="emit('new')">{{ t('results.new') }}</button>
      <button class="button light" @click="downloadStats()">{{ t('ctrl.downloadStats') }}</button>
    </div>
  </section>

  <h2>{{ t('results.questions') }}</h2>
  <div ref="list" class="rows">
    <button
      v-for="(r, i) in rows"
      :key="r.q.id"
      class="row"
      :class="r.grade"
      @click="emit('review', i)">
      <span class="muted">{{ i + 1 }}.</span>
      <span class="text">{{ r.q.question }}</span>
      <span
        v-if="store.flagged.includes(r.q.id)"
        class="flag-mark"
        :title="t('flag.flagged')"
        :aria-label="t('flag.flagged')"
        >⚑</span
      >
      <span class="pts">{{ fmt(r.p) }} {{ t('results.pts') }}</span>
    </button>
  </div>
</template>

<style scoped>
.total {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
}
.value {
  font-size: clamp(2.5rem, 10vw, 3.5rem);
  font-weight: 800;
  line-height: 1;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}
.meter {
  height: 10px;
  border-radius: 5px;
  background: var(--bg);
  border: 1px solid var(--border);
  overflow: hidden;
}
.meter i {
  display: block;
  height: 100%;
  background: var(--primary);
}
.split {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.split div {
  padding: 10px 12px;
  border-radius: var(--radius);
  font-size: 0.85rem;
  color: var(--muted);
}
.split b {
  display: block;
  font-size: 1.4rem;
  font-variant-numeric: tabular-nums;
}
.split .full {
  background: var(--success-soft);
}
.split .full b {
  color: var(--success);
}
.split .part {
  background: var(--warning-soft);
}
.split .part b {
  color: var(--warning);
}
.split .zero {
  background: var(--danger-soft);
}
.split .zero b {
  color: var(--danger);
}
.rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: var(--control);
  padding: 6px 12px;
  text-align: left;
  font: inherit;
  font-size: 0.95rem;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-left-width: 4px;
  border-radius: var(--radius);
  cursor: pointer;
}
.row .text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flag-mark {
  color: var(--danger);
}
.row .pts {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.row.full {
  border-left-color: var(--success);
}
.row.full .pts {
  color: var(--success);
}
.row.part {
  border-left-color: var(--warning);
}
.row.part .pts {
  color: var(--warning);
}
.row.zero {
  border-left-color: var(--danger);
}
.row.zero .pts {
  color: var(--danger);
}
@media (hover: hover) {
  .row:hover {
    border-color: var(--primary);
  }
}
</style>
