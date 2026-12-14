<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useViewerStore } from '@/stores/viewer'
import { evaluate, isEvaluated } from '@/scoring'
import { t } from '@/i18n'

// mode: none = editor (slider only), 'browse' = explore one by one, 'each' = evaluate per question,
// 'end' = submit at the end, 'review' = browsing a finished test, 'practice' = explore with hidden
// answers, 'srs' = the same with FSRS picking the next question (no going back, no slider)
const props = defineProps(['mode'])
const emit = defineEmits(['finish', 'results', 'check', 'next'])
const store = useViewerStore()
const { index, questions } = storeToRefs(store)

const current = computed(() => questions.value[index.value])
const isLast = computed(() => index.value === questions.value.length - 1)
const currentEvaluated = computed(() => isEvaluated(current.value))
// practice: the parent evaluates (FSRS records it) and picks the next question
const practising = computed(() => props.mode === 'practice' || props.mode === 'srs')

function next() {
  if (practising.value) return emit(currentEvaluated.value ? 'next' : 'check')
  if (props.mode === 'each' && !currentEvaluated.value) evaluate(current.value, true)
  else if (props.mode === 'each' && isLast.value) emit('finish')
  else store.next()
}

// keyboard: ↑/↓ move between answers (Space toggles the focused one, as on any button;
// Alt+↑/↓ moves an item of an order question, see OrderComponent),
// ←/→ = Previous/Next buttons, Enter = Next; one by one in explore Space = Next too
function onKey(e) {
  if (!props.mode || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
  const onAnswer = e.target.classList?.contains('answer')
  // the typed answer field (InputComponent) only gives up Enter, the other keys edit the text
  const inResponse = e.target.classList?.contains('response')
  if (inResponse && e.key !== 'Enter') return
  // typing in a field or a focused button (grid, flag, …) keeps its own keys
  if (!onAnswer && !inResponse && e.target !== document.body) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const answers = [...document.querySelectorAll(".answer:not(:disabled, [aria-disabled='true'])")]
    if (!answers.length) return
    e.preventDefault()
    const down = e.key === 'ArrowDown'
    const i = answers.indexOf(e.target)
    // nothing focused yet: ↓ starts at the first answer, ↑ at the last
    const to = i === -1 && !down ? answers.length - 1 : i + (down ? 1 : -1)
    answers[Math.min(Math.max(to, 0), answers.length - 1)].focus()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    if (props.mode !== 'srs') store.previous()
  } else if (
    e.key === 'ArrowRight' ||
    e.key === 'Enter' ||
    (e.key === ' ' && props.mode === 'browse')
  ) {
    e.preventDefault() // also stops Enter from toggling the focused answer
    if (props.mode === 'each' || practising.value || !isLast.value) next()
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="question-control">
    <!-- arrows last, so they sit at the very bottom in every mode -->
    <div v-if="mode && mode !== 'browse'" class="button-row">
      <!-- disabled rather than hidden, so the bar keeps its height -->
      <button
        v-if="practising"
        class="button light"
        :disabled="currentEvaluated"
        @click="emit('check')">
        {{ t('ctrl.results') }}
      </button>
      <template v-else-if="mode === 'each'">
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
        v-if="mode && mode !== 'srs'"
        class="button light"
        :disabled="index === 0"
        :aria-label="t('ctrl.previous')"
        @click="store.previous()">
        ‹ <span class="label">{{ t('ctrl.previous') }}</span>
      </button>
      <div v-if="mode === 'srs'" class="slider-container" />
      <div v-else class="slider-container">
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
        :disabled="mode !== 'each' && !practising && isLast"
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
/* Evaluate / Finish centred above the arrows */
.button-row {
  justify-content: center;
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
