<script setup>
import { t } from '@/i18n'
import { build, postponed, reload } from '@/update'

const later = () => (postponed.value = true)
</script>

<template>
  <div v-if="build !== null && !postponed" class="update" role="status">
    <span>
      {{ t('update.available') }}
      <template v-if="build">({{ t('about.build') }} {{ build }})</template>
    </span>
    <div class="actions">
      <button class="button" @click="reload()">{{ t('update.reload') }}</button>
      <button class="button light" @click="later()">{{ t('update.later') }}</button>
    </div>
  </div>
</template>

<style scoped>
.update {
  position: fixed;
  left: 50%;
  bottom: 16px;
  z-index: 20;
  transform: translateX(-50%);
  width: max-content;
  max-width: calc(100vw - 32px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--primary);
  border-radius: var(--radius);
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
}
.actions {
  display: flex;
  gap: 8px;
}
</style>
