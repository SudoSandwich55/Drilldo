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
    <label v-else class="correct">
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
  min-width: 44px;
  padding: 0;
}
.delete {
  min-width: 44px;
  padding: 0;
}
.correct {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  cursor: pointer;
}
</style>
