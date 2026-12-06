<script setup>
import { onMounted, ref } from 'vue'
import AnswerComponent from './AnswerComponent.vue'

// label: shown instead of the question's own number (the test shows the position in the test)
const props = defineProps(['question', 'label'])
const root = ref(null)
// MathJax loads async; until then its own startup typesets the page
onMounted(() => window.MathJax?.typeset?.([root.value]))
</script>

<template>
  <article ref="root" class="card question">
    <div class="question-head">
      <h2 class="question-title">
        <span class="question-number">{{ props.label ?? props.question.number }}.</span>
        {{ props.question.question }}
      </h2>
      <slot />
    </div>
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
.question-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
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
