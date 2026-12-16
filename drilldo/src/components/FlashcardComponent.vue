<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from '../models/question'
import { isEvaluated, ratingOf } from '@/scoring'
import { t } from '@/i18n'

// flashcard (Anki-like): the answer is hidden until asked for, then the user grades themselves;
// the rating is the response, scored like any other (0 / 0.5 / 1 point)
const props = defineProps(['question'])
const store = useViewerStore()
const root = ref(null)

const RATINGS = [
  [0, 'flashcard.again', 'again'],
  [0.5, 'flashcard.hard', 'hard'],
  [1, 'flashcard.good', 'good'],
]
const rating = computed(() => ratingOf(props.question))
const evaluated = computed(() => !store.viewMode && isEvaluated(props.question))
const revealed = ref(false)
const shown = computed(
  () => store.viewMode || evaluated.value || revealed.value || rating.value != null,
)
const rate = (value) => useRepo(QuestionModel).save({ id: props.question.id, rating: value })
watch(shown, () => nextTick(() => window.MathJax?.typeset?.([root.value])))

// Enter / Space show the answer, then 1 / 2 / 3 grade it; captured before the question controls,
// which take Enter as Next / Evaluate
function onKey(e) {
  if (store.viewMode || evaluated.value || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target !== document.body && !root.value?.contains(e.target)) return
  if (!shown.value && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault()
    revealed.value = true
  } else if (shown.value && RATINGS[e.key - 1]) {
    e.preventDefault()
    rate(RATINGS[e.key - 1][0])
  }
}
onMounted(() => window.addEventListener('keydown', onKey, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true))
</script>

<template>
  <div ref="root" class="flashcard">
    <button v-if="!shown" class="button light" @click="revealed = true">
      {{ t('flashcard.show') }}
    </button>
    <template v-else>
      <div class="solution">
        <p v-for="a in props.question.answers" :key="a.id">{{ a.text }}</p>
      </div>
      <div v-if="!store.viewMode" class="ratings" role="group" :aria-label="t('flashcard.rate')">
        <button
          v-for="([value, key, color], i) in RATINGS"
          :key="value"
          class="button rating"
          :class="color"
          :aria-pressed="rating === value"
          :disabled="evaluated"
          @click="rate(value)">
          {{ t(key) }} <kbd>{{ i + 1 }}</kbd>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.flashcard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ratings {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.flashcard > .button {
  align-self: flex-start;
}
.solution {
  padding: 10px 14px;
  border-left: 3px solid var(--success);
  border-radius: var(--radius);
  background: var(--success-soft);
  white-space: pre-line;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rating {
  border-color: var(--c);
  background: var(--soft);
  color: var(--c);
}
.rating.again {
  --c: var(--danger);
  --soft: var(--danger-soft);
}
.rating.hard {
  --c: var(--primary);
  --soft: var(--primary-soft);
}
.rating.good {
  --c: var(--success);
  --soft: var(--success-soft);
}
.rating[aria-pressed='true'] {
  background: var(--c);
  color: var(--on-color);
}
.rating:disabled:not([aria-pressed='true']) {
  opacity: 0.45;
}
/* the grade given stays bright once evaluated */
.rating[aria-pressed='true']:disabled {
  opacity: 1;
}
.rating kbd {
  font-size: 0.75em;
  opacity: 0.6;
}
</style>
