<script setup>
import { ref } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import { t } from '@/i18n'

// null = no new version, '' = new version with unknown build number
const build = ref(null)
let waiting = false

// the new build number comes from version.json, written by the build next to sw.js
async function announce() {
  let b = ''
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
    b = (await res.json()).build
  } catch {
    // offline or an older build without version.json: announce without the number
  }
  if (b === import.meta.env.VITE_BUILD && !waiting) return
  build.value = b
}

// the new service worker waits, so the open page keeps its cached files until the user reloads
const updateSW = registerSW({
  onNeedRefresh() {
    waiting = true
    announce()
  },
  // browsers check for a new version only on page loads, a page left open checks hourly
  onRegisteredSW(url, r) {
    if (r) setInterval(() => r.update(), 60 * 60 * 1000)
  },
})
// a file of the running version is gone from the server (no service worker, or it was cleared)
window.addEventListener('vite:preloadError', announce)

// updateSW activates the waiting worker and reloads once it takes over
const reload = () => (waiting ? updateSW(true) : window.location.reload())
</script>

<template>
  <div v-if="build !== null" class="update" role="status">
    <span>
      {{ t('update.available') }}
      <template v-if="build">({{ t('about.build') }} {{ build }})</template>
    </span>
    <div class="actions">
      <button class="button" @click="reload()">{{ t('update.reload') }}</button>
      <button class="button light" @click="build = null">{{ t('update.later') }}</button>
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
