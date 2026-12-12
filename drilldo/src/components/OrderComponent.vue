<script setup>
import { computed, nextTick } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { isEvaluated } from '@/scoring'
import { t } from '@/i18n'

const props = defineProps(['question'])
const store = useViewerStore()

const evaluated = computed(() => !store.viewMode && isEvaluated(props.question))
const interactive = computed(() => !store.viewMode && !evaluated.value)
// explore shows the correct order, a test the user's current order
const items = computed(() =>
  store.viewMode
    ? [...props.question.answers].sort((a, b) => a.order - b.order)
    : props.question.answers,
)

// the test's question object lives in the store, so the new order is kept with the test
function move(i, step) {
  const list = store.questions[store.index].answers
  const j = i + step
  if (!interactive.value || j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  const id = props.question.id
  if (!store.reordered.includes(id)) store.reordered = [...store.reordered, id]
  nextTick(() => document.querySelector(`[data-answer="${list[j].id}"]`)?.focus())
}
</script>

<template>
  <p v-if="interactive" class="muted hint">{{ t('order.hint') }}</p>
  <ol class="order">
    <li
      v-for="(a, i) in items"
      :key="a.id"
      class="answer"
      :class="{
        correct: store.viewMode || (evaluated && a.order === i),
        incorrect: evaluated && a.order !== i,
      }"
      :data-answer="a.id"
      :tabindex="interactive ? 0 : -1"
      :aria-disabled="!interactive"
      @keydown.alt.up.prevent="move(i, -1)"
      @keydown.alt.down.prevent="move(i, 1)">
      <span class="mark" aria-hidden="true">{{ i + 1 }}</span>
      <span class="text">{{ a.text }}</span>
      <span v-if="evaluated && a.order !== i" class="correct-pos">
        {{ t('order.correctPos').replace('{n}', a.order + 1) }}
      </span>
      <span v-if="interactive" class="moves">
        <button
          class="move"
          :disabled="i === 0"
          :aria-label="`${t('order.up')}: ${a.text}`"
          tabindex="-1"
          @click="move(i, -1)">
          ▲
        </button>
        <button
          class="move"
          :disabled="i === items.length - 1"
          :aria-label="`${t('order.down')}: ${a.text}`"
          tabindex="-1"
          @click="move(i, 1)">
          ▼
        </button>
      </span>
    </li>
  </ol>
</template>

<style scoped>
.hint {
  font-size: 0.9rem;
}
.order {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  padding: 0;
  margin: 0;
}
.answer {
  align-items: center;
}
.answer .mark {
  margin-top: 0;
}
.correct-pos {
  color: var(--danger);
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
}
.moves {
  display: flex;
  gap: 4px;
}
.move {
  width: calc(var(--control) - 4px);
  height: calc(var(--control) - 4px);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.move:disabled {
  opacity: 0.35;
  cursor: default;
}
@media (hover: hover) {
  .move:not(:disabled):hover {
    border-color: var(--primary);
  }
}
</style>
