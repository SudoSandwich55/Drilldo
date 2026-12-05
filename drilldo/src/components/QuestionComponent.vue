<script setup>
import { onMounted } from 'vue'
import AnswerComponent from './AnswerComponent.vue'
const MathJax = window.MathJax

const props = defineProps(['question'])
onMounted(() => {
  MathJax.typeset()
})
</script>

<template>
  <article class="card question">
    <h2 class="question-title">
      <span class="question-number">{{ props.question.number }}.</span>
      {{ props.question.question }}
    </h2>
    <img
      v-if="props.question.image !== ''"
      class="question-image"
      :src="props.question.image"
      alt="" />
    <div class="answers">
      <AnswerComponent
        v-for="answer in props.question.answers"
        :key="answer.id"
        :question-id="props.question.id"
        :answer-id="answer.id" />
    </div>
  </article>
</template>

<style scoped>
.question {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.question-number {
  color: var(--muted);
}
.question-image {
  max-width: 100%;
  align-self: center;
  border-radius: var(--radius);
}
.answers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
