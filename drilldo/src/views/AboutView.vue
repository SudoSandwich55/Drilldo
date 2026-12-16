<script setup>
import { useViewerStore } from '@/stores/viewer'
import { t } from '@/i18n'

const store = useViewerStore()
store.showMobileMenu = false
const build = import.meta.env.VITE_BUILD
</script>

<template>
  <div class="page">
    <div class="card about">
      <div class="stack">
        <h1>Drilldo+</h1>
        <p>{{ t('about.p1') }}</p>
        <p>
          {{ t('about.p2a') }}
          <a href="https://github.com/SudoSandwich55/Drilldo/blob/main/questionTemplate.json">{{
            t('about.here')
          }}</a>
          {{ t('about.p2b') }}
        </p>
        <p class="muted">{{ t('about.build') }} {{ build }}</p>
      </div>
      <img class="icon" src="/icon-x128.png" alt="" />
    </div>
  </div>
</template>

<style scoped>
.about {
  display: flex;
  align-items: center;
  gap: 24px;
}
.icon {
  width: 160px;
  max-width: 40%;
}
@media (max-width: 599px) {
  .about {
    flex-direction: column-reverse;
  }
}
</style>
