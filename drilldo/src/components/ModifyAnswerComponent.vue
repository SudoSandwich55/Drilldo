<script setup>
import { computed } from 'vue'
import { useViewerStore } from '@/stores/viewer'
import { storeToRefs } from 'pinia'
import { t } from '@/i18n'

const props = defineProps(['answerId'])
const store = useViewerStore()

const { editQuestion } = storeToRefs(store)
const answer = computed(() => editQuestion.value.answers.find((x) => x.id === props.answerId))

function deleteAnswer() {
  const answerIndex = editQuestion.value.answers.findIndex((x) => x.id === props.answerId)
  editQuestion.value.answers.splice(answerIndex, 1)
}
</script>

<template>
  <div class="answer-editor">
    <button class="button red delete" :aria-label="t('a.delete')" @click="deleteAnswer()">✕</button>
    <input v-model="answer.text" type="text" name="title" :placeholder="t('a.placeholder')" />
    <label class="correct">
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
