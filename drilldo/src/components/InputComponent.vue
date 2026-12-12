<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from '../models/question'
import { fieldRight, fieldsOf, isEvaluated, parseValue, responseOf } from '@/scoring'
import { t } from '@/i18n'

const props = defineProps(['question'])
const store = useViewerStore()
const inputs = ref([])

const evaluated = computed(() => !store.viewMode && isEvaluated(props.question))
// [label, accepted answers] per field, one unlabelled field for a plain input question
const fields = computed(() => fieldsOf(props.question.answers))
const responses = computed(() => responseOf(props.question))
const setResponse = (label, text) =>
  useRepo(QuestionModel).save({
    id: props.question.id,
    responses: { ...responses.value, [label]: text },
  })
// numeric answers get a hint on how to write them; text answers don't need one
const numeric = computed(() => props.question.answers.some((a) => parseValue(a.text)))
const accepted = (a) =>
  a.tolerance ? `${a.text} (± ${a.tolerance} ${parseValue(a.text)?.unit ?? ''})` : a.text
const state = (label, list) =>
  evaluated.value ? (fieldRight(list, responses.value[label]) ? 'right' : 'wrong') : ''

// Enter moves to the next field; in the last one it evaluates / moves on (QuestionControlComponent)
function onEnter(e, i) {
  if (i === fields.value.length - 1) return
  e.preventDefault()
  inputs.value[i + 1]?.focus()
}

// typing right away
onMounted(() => {
  if (!store.viewMode && !evaluated.value) inputs.value[0]?.focus()
})
</script>

<template>
  <div class="input-answer">
    <p v-if="!store.viewMode && numeric && !evaluated" class="muted hint">{{ t('input.hint') }}</p>
    <p v-if="evaluated" class="muted">{{ t('input.accepted') }}</p>
    <div v-for="([label, list], i) in fields" :key="label" class="field">
      <label v-if="!store.viewMode" class="field-row">
        <span v-if="label" class="label">{{ label }}</span>
        <input
          :ref="(el) => (inputs[i] = el)"
          class="response"
          :class="state(label, list)"
          type="text"
          autocomplete="off"
          :value="responses[label] ?? ''"
          :disabled="evaluated"
          :placeholder="t('input.placeholder')"
          :aria-label="label ? undefined : t('input.placeholder')"
          @input="setResponse(label, $event.target.value)"
          @keydown.enter="onEnter($event, i)" />
      </label>
      <p v-else-if="label" class="label">{{ label }}</p>
      <template v-if="store.viewMode || evaluated">
        <!-- aria-disabled keeps these out of the ↑/↓ answer navigation -->
        <div v-for="a in list" :key="a.id" class="answer correct" aria-disabled="true">
          <span class="mark" aria-hidden="true">✓</span>
          <span class="text">{{ accepted(a) }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.input-answer,
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.input-answer {
  gap: 14px;
}
.hint {
  font-size: 0.9rem;
}
.field-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.field-row .response {
  flex: 1;
  min-width: 0;
}
.label {
  font-weight: 600;
  white-space: nowrap;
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
