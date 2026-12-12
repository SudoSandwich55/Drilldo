<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from '../models/question'
import { isEvaluated, parseValue, points, responseOf } from '@/scoring'
import { t } from '@/i18n'

const props = defineProps(['question'])
const store = useViewerStore()
const field = ref(null)

const evaluated = computed(() => !store.viewMode && isEvaluated(props.question))
const response = computed({
  get: () => responseOf(props.question),
  set: (v) => useRepo(QuestionModel).save({ id: props.question.id, response: v }),
})
const right = computed(() => evaluated.value && points(props.question) >= 0.999)
// numeric answers get a hint on how to write them; text answers don't need one
const numeric = computed(() => props.question.answers.some((a) => parseValue(a.text)))
const accepted = (a) =>
  a.tolerance ? `${a.text} (± ${a.tolerance} ${parseValue(a.text)?.unit ?? ''})` : a.text

// typing right away; Enter in the field evaluates / moves on, see QuestionControlComponent
onMounted(() => {
  if (!store.viewMode && !evaluated.value) field.value?.focus()
})
</script>

<template>
  <div class="input-answer">
    <template v-if="!store.viewMode">
      <p v-if="numeric && !evaluated" class="muted hint">{{ t('input.hint') }}</p>
      <input
        ref="field"
        v-model="response"
        class="response"
        :class="{ right: right, wrong: evaluated && !right }"
        type="text"
        autocomplete="off"
        :disabled="evaluated"
        :placeholder="t('input.placeholder')"
        :aria-label="t('input.placeholder')" />
    </template>
    <template v-if="store.viewMode || evaluated">
      <p v-if="evaluated" class="muted">{{ t('input.accepted') }}</p>
      <!-- aria-disabled keeps these out of the ↑/↓ answer navigation -->
      <div
        v-for="a in props.question.answers"
        :key="a.id"
        class="answer correct"
        aria-disabled="true">
        <span class="mark" aria-hidden="true">✓</span>
        <span class="text">{{ accepted(a) }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.input-answer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hint {
  font-size: 0.9rem;
}
.response:disabled {
  opacity: 1;
  border-width: 2px;
}
.response.right {
  border-color: var(--success);
  background: var(--success-soft);
}
.response.wrong {
  border-color: var(--danger);
  background: var(--danger-soft);
}
</style>
