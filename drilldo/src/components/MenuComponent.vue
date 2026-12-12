<script setup>
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useRepo } from 'pinia-orm'
import { storeToRefs } from 'pinia'

import { useViewerStore } from '@/stores/viewer'
import Question from '../models/question'
import { t } from '@/i18n'
import { builtinSets, loadBuiltin, loadUploaded } from '@/questionSet'

const store = useViewerStore()
const questionRepo = useRepo(Question)
const { showMobileMenu } = storeToRefs(store)

const router = useRouter()
const uploaded = computed(() =>
  store.uploadedSets.map((s) => s.source).sort((a, b) => a.localeCompare(b)),
)
// a set loaded but not kept (upload declined, or loaded before sets were kept) stays selectable
const isUnlisted = computed(
  () =>
    store.source &&
    !builtinSets.value.some((s) => s.source === store.source) &&
    !uploaded.value.includes(store.source),
)

function switchSet(event) {
  const value = event.target.value
  event.target.value = store.source // keep showing the active set until the new one loads
  if (value === '__upload') {
    router.push('/load')
  } else {
    const set = builtinSets.value.find((s) => s.source === value)
    if (set) loadBuiltin(set)
    else if (uploaded.value.includes(value)) loadUploaded(value)
  }
}

function toggleTheme() {
  const dark = store.theme
    ? store.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches
  store.theme = dark ? 'light' : 'dark'
}
</script>

<template>
  <nav class="nav">
    <RouterLink to="/" class="brand"
      ><img src="/icon.svg" alt="" /><span class="brand-name">Drilldo</span></RouterLink
    >

    <ul class="nav-items" :class="{ open: showMobileMenu }">
      <li>
        <RouterLink to="/">{{ t('nav.home') }}</RouterLink>
      </li>
      <li>
        <RouterLink to="/load">{{ t('nav.load') }}</RouterLink>
      </li>
      <li v-if="questionRepo.all().length >= 1">
        <RouterLink to="/explore">{{ t('nav.explore') }}</RouterLink>
      </li>
      <li v-if="questionRepo.all().length >= 1">
        <RouterLink to="/test">{{ t('nav.test') }}</RouterLink>
      </li>
      <li>
        <RouterLink to="/edit">{{ t('nav.edit') }}</RouterLink>
      </li>
      <li>
        <RouterLink to="/about">{{ t('nav.about') }}</RouterLink>
      </li>
    </ul>

    <div class="nav-actions">
      <select
        class="set-select"
        :value="store.source"
        :title="t('set.label')"
        :aria-label="t('set.label')"
        @change="switchSet">
        <option value="" disabled>{{ t('set.none') }}</option>
        <option v-for="set in builtinSets" :key="set.file" :value="set.source">
          {{ set.name }}
        </option>
        <option v-for="source in uploaded" :key="source" :value="source">{{ source }}</option>
        <option v-if="isUnlisted" :value="store.source">{{ store.source }}</option>
        <option value="__upload">{{ t('set.upload') }}</option>
      </select>
      <button
        class="icon-button"
        :title="t('menu.language')"
        :aria-label="t('menu.language')"
        @click="store.locale = store.locale === 'cs' ? 'en' : 'cs'">
        {{ store.locale === 'cs' ? 'EN' : 'CS' }}
      </button>
      <button
        class="icon-button"
        :title="t('menu.theme')"
        :aria-label="t('menu.theme')"
        @click="toggleTheme()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2v16a8 8 0 0 1 0-16z" />
        </svg>
      </button>
      <button
        class="icon-button burger"
        :aria-label="t('menu.open')"
        :aria-expanded="showMobileMenu"
        @click="showMobileMenu = !showMobileMenu">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d="M4,10h24c1.104,0,2-0.896,2-2s-0.896-2-2-2H4C2.896,6,2,6.896,2,8S2.896,10,4,10z M28,14H4c-1.104,0-2,0.896-2,2  s0.896,2,2,2h24c1.104,0,2-0.896,2-2S29.104,14,28,14z M28,22H4c-1.104,0-2,0.896-2,2s0.896,2,2,2h24c1.104,0,2-0.896,2-2  S29.104,22,28,22z" />
        </svg>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.nav {
  max-width: 1100px;
  margin: 0 auto;
  padding: 8px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
}
.brand img {
  width: 30px;
  height: 30px;
  padding: 2px;
  border-radius: 8px;
  /* logo artwork is dark, give it a light tile in dark mode */
  background: light-dark(transparent, #e6edf3);
}
.nav-items {
  flex: 1;
  display: flex;
  gap: 4px;
  list-style: none;
  padding: 0;
}
.nav-items a {
  display: block;
  padding: 8px 12px;
  border-radius: var(--radius);
  color: var(--muted);
  text-decoration: none;
}
.nav-items a.router-link-active {
  color: var(--primary);
  background: var(--primary-soft);
  font-weight: 600;
}
.nav-actions {
  display: flex;
  gap: 6px;
  margin-left: auto;
}
.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(var(--control) - 4px);
  height: calc(var(--control) - 4px);
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.icon-button svg {
  width: 18px;
  height: 18px;
  fill: currentColor;
}
.set-select {
  max-width: 220px;
  height: calc(var(--control) - 4px);
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 0.9rem;
  text-overflow: ellipsis;
  cursor: pointer;
}
.burger {
  display: none;
}

@media (hover: hover) {
  .nav-items a:hover {
    color: var(--text);
    text-decoration: none;
  }
  .icon-button:hover {
    border-color: var(--primary);
  }
}

@media (pointer: fine) {
  .nav {
    padding: 6px 16px;
  }
  .nav-items a {
    padding: 5px 10px;
  }
  .brand img {
    width: 26px;
    height: 26px;
  }
}

@media (max-width: 479px) {
  .brand-name {
    display: none;
  }
}
@media (max-width: 767px) {
  .burger {
    display: inline-flex;
  }
  .set-select {
    max-width: 36vw;
  }
  .nav-items {
    display: none;
    order: 3;
    flex-basis: 100%;
    flex-direction: column;
    padding-bottom: 8px;
  }
  .nav-items.open {
    display: flex;
  }
  .nav-items a {
    padding: 12px;
  }
}
</style>
