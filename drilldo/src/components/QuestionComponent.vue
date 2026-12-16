<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AnswerComponent from './AnswerComponent.vue'
import OrderComponent from './OrderComponent.vue'
import InputComponent from './InputComponent.vue'
import FlashcardComponent from './FlashcardComponent.vue'
import { isEvaluated } from '@/scoring'
import { t } from '@/i18n'

// label: shown instead of the question's own number (the test shows the position in the test)
const props = defineProps(['question', 'label'])
const root = ref(null)
// MathJax loads async; until then its own startup typesets the page
const typeset = () => window.MathJax?.typeset?.([root.value])
onMounted(typeset)

// shown with the results (always in explore, after evaluation in a test); may contain TeX too
const showExplanation = computed(
  () =>
    (props.question.explanation || props.question.explanationImage) && isEvaluated(props.question),
)
watch(showExplanation, () => nextTick(typeset))
</script>

<template>
  <article ref="root" class="card question">
    <div class="question-head">
      <div class="title-block">
        <h2 class="question-title">
          <span class="question-number">{{ props.label ?? props.question.number }}.</span>
          {{ props.question.question }}
        </h2>
        <p v-if="props.question.category" class="category">{{ props.question.category }}</p>
      </div>
      <slot />
    </div>
    <img
      v-if="props.question.image !== ''"
      class="question-image"
      :src="props.question.image"
      alt="" />
    <OrderComponent v-if="props.question.type === 'order'" :question="props.question" />
    <InputComponent v-else-if="props.question.type === 'input'" :question="props.question" />
    <FlashcardComponent
      v-else-if="props.question.type === 'flashcard'"
      :question="props.question" />
    <div v-else class="answers">
      <AnswerComponent
        v-for="answer in props.question.answers"
        :key="answer.id"
        :question-id="props.question.id"
        :answer-id="answer.id"
        :type="props.question.type" />
    </div>
    <div v-if="showExplanation" class="explanation">
      <p v-if="props.question.explanation">
        <strong>{{ t('q.explanation') }}:</strong> {{ props.question.explanation }}
      </p>
      <img
        v-if="props.question.explanationImage"
        class="explanation-image"
        :src="props.question.explanationImage"
        alt="" />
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
.explanation {
  padding: 10px 14px;
  border-left: 3px solid var(--primary);
  border-radius: var(--radius);
  background: var(--primary-soft);
  white-space: pre-line;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.explanation-image {
  max-width: 100%;
  align-self: center;
  border-radius: var(--radius);
  background: #fff;
}
.title-block {
  flex: 1 1 260px;
}
.category {
  margin-top: 2px;
  color: var(--muted);
  font-size: 0.85rem;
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
