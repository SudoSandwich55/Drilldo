<script setup>
import { watchEffect } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import MenuComponent from './components/MenuComponent.vue'
import UpdateNotice from './components/UpdateNotice.vue'
import { useViewerStore } from '@/stores/viewer'
import { t } from '@/i18n'

const store = useViewerStore()
const route = useRoute()

watchEffect(() => {
  document.documentElement.dataset.theme = store.theme
  document.documentElement.lang = store.locale
  if (route.meta.title) document.title = t(route.meta.title)
})
</script>

<template>
  <header class="app-header">
    <MenuComponent />
  </header>
  <main>
    <RouterView :key="store.source" />
  </main>
  <UpdateNotice />
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
}
main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 0;
}
</style>
