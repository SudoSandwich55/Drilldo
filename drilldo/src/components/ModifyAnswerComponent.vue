<script setup>
import { computed } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'
import { t } from '@/i18n'

const props = defineProps(['answerId'])
const store = useViewerStore()

const { editQuestion } = storeToRefs(store)
const answer = computed(() => editQuestion.value.answers.find((x) => x.id === props.answerId))

const index = computed(() => editQuestion.value.answers.findIndex((x) => x.id === props.answerId))
function move(step) {
  const list = editQuestion.value.answers
  const i = index.value
  ;[list[i], list[i + step]] = [list[i + step], list[i]]
}

function deleteAnswer() {
  const answerIndex = editQuestion.value.answers.findIndex((x) => x.id === props.answerId)
  editQuestion.value.answers.splice(answerIndex, 1)
}
</script>

<template>
  <div class="answer-editor">
    <button class="button red delete" :aria-label="t('a.delete')" @click="deleteAnswer()">✕</button>
    <!-- input questions: answers with the same label are variants of one field -->
    <input
      v-if="editQuestion.type === 'input'"
      v-model.trim="answer.label"
      class="label"
      type="text"
      :placeholder="t('a.label')"
      :aria-label="t('a.label')"
      :title="t('a.label')" />
    <input v-model="answer.text" type="text" name="title" :placeholder="t('a.placeholder')" />
    <span v-if="editQuestion.type === 'order'" class="moves">
      <button
        class="button light"
        :disabled="index === 0"
        :aria-label="t('order.up')"
        @click="move(-1)">
        ▲
      </button>
      <button
        class="button light"
        :disabled="index === editQuestion.answers.length - 1"
        :aria-label="t('order.down')"
        @click="move(1)">
        ▼
      </button>
    </span>
    <label v-else-if="editQuestion.type === 'input'" class="correct">
      ±
      <input
        v-model.number="answer.tolerance"
        class="tolerance"
        type="number"
        min="0"
        step="any"
        :aria-label="t('a.tolerance')"
        :title="t('a.tolerance')"
        @change="answer.tolerance = Math.max(0, Number(answer.tolerance) || 0)" />
    </label>
    <label v-else-if="editQuestion.type !== 'flashcard'" class="correct">
      <input v-model="answer.correct" type="checkbox" />
      {{ t('a.correct') }}
    </label>
  </div>
</template>

<style scoped>
.answer-editor {
  display: flex;
  align-items: center;
  gap: 8px;
}
.answer-editor input[type='text'] {
  flex: 1;
}
.moves {
  display: flex;
  gap: 4px;
}
.moves .button {
  min-width: var(--control);
  padding: 0;
}
.delete {
  min-width: var(--control);
  padding: 0;
}
.answer-editor input.label {
  flex: 0 1 110px;
  min-width: 60px;
}
.tolerance {
  width: 90px;
}
.correct {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  cursor: pointer;
}
</style>
