<script setup>
import { useViewerStore } from '@/stores/viewer'
import { t } from '@/i18n'

const store = useViewerStore()
store.showMobileMenu = false

// "↑ / ↓", "Enter nebo Mezerník": keys become <kbd>, separators stay text
const separators = ['/', 'nebo', 'or']
const parts = (keys) => keys.split(' ').map((p) => ({ text: p, kbd: !separators.includes(p) }))
</script>

<template>
  <div class="page">
    <div class="card about">
      <div class="stack">
        <h1>Drilldo</h1>
        <p>{{ t('about.p1') }}</p>
        <p>
          {{ t('about.p2a') }}
          <a href="https://github.com/SudoSandwich55/Drilldo/blob/main/questionTemplate.json">{{
            t('about.here')
          }}</a>
          {{ t('about.p2b') }}
        </p>
      </div>
      <img class="icon" src="/icon.svg" alt="" />
    </div>

    <section class="card stack">
      <h2>{{ t('keys.title') }}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">{{ t('keys.key') }}</th>
            <th scope="col">{{ t('keys.action') }}</th>
          </tr>
        </thead>
        <tbody v-for="group in ['test', 'explore']" :key="group">
          <tr>
            <th colspan="2" scope="colgroup" class="group">{{ t('keys.' + group) }}</th>
          </tr>
          <tr v-for="([keys, action], i) in t('keys.' + group + 'Rows')" :key="i">
            <td class="keys">
              <template v-for="(p, j) in parts(keys)" :key="j">
                <kbd v-if="p.kbd">{{ p.text }}</kbd>
                <span v-else class="sep">{{ p.text }}</span>
              </template>
            </td>
            <td>{{ action }}</td>
          </tr>
        </tbody>
      </table>
      <p class="muted">{{ t('keys.note') }}</p>
    </section>
  </div>
</template>

<style scoped>
.about {
  display: flex;
  align-items: center;
  gap: 24px;
}
table {
  width: 100%;
  border-collapse: collapse;
}
.group {
  padding-top: 16px;
  color: var(--text);
  font-size: 1rem;
}
.sep {
  margin: 0 4px;
}
th {
  text-align: left;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--muted);
}
th,
td {
  padding: 8px 8px 8px 0;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}
kbd {
  display: inline-block;
  min-width: 1.8em;
  padding: 1px 6px;
  border: 1px solid var(--border);
  border-bottom-width: 2px;
  border-radius: 6px;
  background: var(--bg);
  font: inherit;
  font-size: 0.85rem;
  text-align: center;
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
