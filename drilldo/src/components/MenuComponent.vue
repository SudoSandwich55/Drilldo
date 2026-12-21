<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter, isNavigationFailure, NavigationFailureType } from 'vue-router'
import { useRepo } from 'pinia-orm'
import { storeToRefs } from 'pinia'

import { useViewerStore } from '@/stores/viewer'
import Question from '../models/question'
import { t } from '@/i18n'
import { builtinSets, loadBuiltin, loadUploaded, deleteSet } from '@/questionSet'
import { cardsOf } from '@/srs'
import { build, postponed, reload } from '@/update'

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

// "⋯" menu: a popover, so the browser closes it on Esc and on a click elsewhere
const moreButton = ref(null)
const moreMenu = ref(null)
// below the button, right edges aligned; the header is sticky, so fixed positioning holds
function placeMenu(e) {
  if (e.newState !== 'open') return
  const r = moreButton.value.getBoundingClientRect()
  moreMenu.value.style.top = `${r.bottom + 6}px`
  moreMenu.value.style.right = `${document.documentElement.clientWidth - r.right}px`
}
function choose(action) {
  moreMenu.value.hidePopover()
  action()
}

// iPhone Safari has no Fullscreen API, the item stays hidden there
const canFullscreen = document.fullscreenEnabled
const isFullscreen = ref(!!document.fullscreenElement)
// also catches Esc, which leaves fullscreen without the menu
document.addEventListener('fullscreenchange', () => {
  isFullscreen.value = !!document.fullscreenElement
})
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => {})
}

const isDark = computed(() =>
  store.theme ? store.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches,
)
const toggleTheme = () => (store.theme = isDark.value ? 'light' : 'dark')
// both only for the loaded set; each keeps the other
const hasCards = computed(() => Object.keys(cardsOf()).length > 0)
const hasStats = computed(() => questionRepo.all().some((q) => q.numCorrect || q.numIncorrect))
function resetSrs() {
  if (confirm(t('practice.resetConfirm')))
    store.srsCards = { ...store.srsCards, [store.source]: {} }
}
function resetStats() {
  if (confirm(t('stats.resetConfirm')))
    questionRepo
      .where((q) => q.numCorrect || q.numIncorrect)
      .update({ numCorrect: 0, numIncorrect: 0 })
}
// built-in sets come with the app, only uploaded ones can be deleted
const isBuiltin = computed(() => builtinSets.value.some((s) => s.source === store.source))
// leave first: the editor may ask about unsaved questions and stay
async function removeSet() {
  if (!confirm(t('set.deleteConfirm').replace('{name}', store.source))) return
  const failure = await router.push('/')
  if (!isNavigationFailure(failure, NavigationFailureType.aborted)) deleteSet()
}
const toggleLocale = () => (store.locale = store.locale === 'cs' ? 'en' : 'cs')
</script>

<template>
  <nav class="nav">
    <RouterLink to="/" class="brand"
      ><img src="/icon-x96.png" alt="" /><span class="brand-name">Drilldo+</span></RouterLink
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
        class="icon-button burger"
        :aria-label="t('menu.open')"
        :aria-expanded="showMobileMenu"
        @click="showMobileMenu = !showMobileMenu">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d="M4,10h24c1.104,0,2-0.896,2-2s-0.896-2-2-2H4C2.896,6,2,6.896,2,8S2.896,10,4,10z M28,14H4c-1.104,0-2,0.896-2,2  s0.896,2,2,2h24c1.104,0,2-0.896,2-2S29.104,14,28,14z M28,22H4c-1.104,0-2,0.896-2,2s0.896,2,2,2h24c1.104,0,2-0.896,2-2  S29.104,22,28,22z" />
        </svg>
      </button>
      <!-- last, so it sits in the top right corner -->
      <button
        ref="moreButton"
        class="icon-button"
        :class="{ 'has-update': postponed }"
        popovertarget="more-menu"
        :title="postponed ? `${t('menu.more')} – ${t('update.available')}` : t('menu.more')"
        :aria-label="postponed ? `${t('menu.more')} – ${t('update.available')}` : t('menu.more')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
    </div>
    <div id="more-menu" ref="moreMenu" popover class="more-menu" @beforetoggle="placeMenu">
      <template v-if="postponed">
        <button class="more-item update-item" @click="choose(reload)">
          <svg class="item-icon outline" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          {{ t('update.reload') }}
          <template v-if="build">({{ build }})</template>
        </button>
        <hr />
      </template>
      <button class="more-item" @click="choose(toggleLocale)">
        <span class="item-icon lang" aria-hidden="true">{{
          store.locale === 'cs' ? 'EN' : 'CS'
        }}</span>
        {{ t('menu.language') }}
      </button>
      <button class="more-item" @click="choose(toggleTheme)">
        <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2v16a8 8 0 0 1 0-16z" />
        </svg>
        {{ t(isDark ? 'menu.light' : 'menu.dark') }}
      </button>
      <button v-if="canFullscreen" class="more-item" @click="choose(toggleFullscreen)">
        <svg class="item-icon outline" viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="isFullscreen" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
          <path v-else d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
        </svg>
        {{ t(isFullscreen ? 'menu.exitFullscreen' : 'menu.fullscreen') }}
      </button>
      <template v-if="store.source">
        <hr />
        <button class="more-item" :disabled="!hasCards" @click="choose(resetSrs)">
          <svg class="item-icon outline" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
          </svg>
          {{ t('practice.reset') }}
        </button>
        <button class="more-item" :disabled="!hasStats" @click="choose(resetStats)">
          <svg class="item-icon outline" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </svg>
          {{ t('stats.reset') }}
        </button>
        <button v-if="!isBuiltin" class="more-item" @click="choose(removeSet)">
          <svg class="item-icon outline" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
          </svg>
          {{ t('set.delete') }}
        </button>
      </template>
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
  align-items: center;
  gap: 6px;
  margin-left: auto;
}
.more-menu {
  /* undo the popover's centring, placeMenu() sets top and right */
  inset: auto;
  margin: 0;
  min-width: 160px;
  padding: 5px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.15);
  font-size: 0.8rem;
}
.more-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: calc(var(--control) * 0.8);
  padding: 5px 8px;
  border: 0;
  border-radius: calc(var(--radius) - 4px);
  background: none;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.more-item:disabled {
  opacity: 0.45;
  cursor: default;
}
.more-menu hr {
  margin: 4px 0;
  border: 0;
  border-top: 1px solid var(--border);
}
.item-icon {
  flex: none;
  width: 14px;
  height: 14px;
  fill: currentColor;
}
.item-icon.lang {
  font-size: 0.56rem;
  font-weight: 700;
  line-height: 14px;
  text-align: center;
}
.item-icon.outline {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.set-select {
  max-width: 220px;
  /* same height as the buttons next to it, the global select min-height would win */
  min-height: 0;
  height: calc(var(--control) - 4px);
  padding: 0 30px 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background-color: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 0.9rem;
  text-overflow: ellipsis;
  cursor: pointer;
}
.burger {
  display: none;
}
/* postponed update: a dot on the "⋯" button */
.has-update {
  position: relative;
}
.has-update::after {
  content: '';
  position: absolute;
  top: 4px;
  right: 4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--warning);
}
.update-item {
  color: var(--warning);
  font-weight: 600;
}

@media (hover: hover) {
  .nav-items a:hover {
    color: var(--text);
    text-decoration: none;
  }
  .more-item:hover:not(:disabled) {
    background: var(--primary-soft);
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
