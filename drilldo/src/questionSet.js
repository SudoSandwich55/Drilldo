import { ref } from 'vue'
import { useRepo } from 'pinia-orm'
import { useViewerStore } from '@/stores/viewer'
import QuestionModel from './models/question'
import AnswerModel from './models/answer'
import { t } from '@/i18n'

const dataUrl = import.meta.env.BASE_URL + 'data/'

// built-in sets, listed in data/index.json
export const builtinSets = ref([])
fetch(dataUrl + 'index.json')
  .then((response) => response.json())
  .then((list) => {
    builtinSets.value = list.map((s) => ({ ...s, source: `${s.name} (${s.file})` }))
  })
  .catch((err) => console.log(`Error: ${err}`))

export function currentStats() {
  return useRepo(QuestionModel)
    .all()
    .map((q) => ({ number: q.number, numCorrect: q.numCorrect, numIncorrect: q.numIncorrect }))
    .sort((a, b) => a.number - b.number)
}

export function applyStats(stats) {
  const questionRepo = useRepo(QuestionModel)
  if (stats.length != questionRepo.all().length) {
    console.error("Error loading stats: Number of questions doesn't match")
  }
  stats.forEach(function (item) {
    questionRepo
      .where('number', item.number)
      .update({ numCorrect: item.numCorrect, numIncorrect: item.numIncorrect })
  })
  useViewerStore().statsLoaded = true
}

// shortcut: stats are keyed by set name, so two uploaded files with the same name share them;
// key by a content hash if that ever matters
function rememberStats() {
  const store = useViewerStore()
  if (store.source && useRepo(QuestionModel).all().length) {
    store.savedStats[store.source] = currentStats()
  }
}

function flush() {
  useRepo(QuestionModel).flush()
  useRepo(AnswerModel).flush()
}

export function loadSet(data, source) {
  const store = useViewerStore()
  const questionRepo = useRepo(QuestionModel)
  rememberStats()
  flush()
  data.forEach(function (item) {
    questionRepo.save({
      number: item.number,
      question: item.question,
      image: item.image,
      maxScore: item.answers.filter((a) => a.correct).length,
      answers: item.answers,
    })
  })
  store.source = source
  store.statsLoaded = false
  const saved = store.savedStats[source]
  if (saved) applyStats(saved)
}

export function loadBuiltin(set) {
  return fetch(dataUrl + set.file)
    .then((response) => response.json())
    .then((data) => loadSet(data, set.source))
    .catch((err) => console.log(`Error: ${err}`))
}

export function clearSet() {
  rememberStats()
  flush()
  useViewerStore().source = ''
  useViewerStore().statsLoaded = false
}

// uploaded sets live in IndexedDB: localStorage is capped at ~5 MB, shared by the whole github.io origin
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('drilldo', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('sets')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('sets', mode)
      let request
      try {
        request = fn(tx.objectStore('sets'))
      } catch (e) {
        reject(e)
        return
      }
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = tx.onerror = () => reject(tx.error)
    }
  })
}

function touch(source) {
  const store = useViewerStore()
  store.uploadedSets = store.uploadedSets
    .filter((s) => s.source !== source)
    .concat({ source, lastUsed: Date.now() })
}

function forget(source) {
  const store = useViewerStore()
  store.uploadedSets = store.uploadedSets.filter((s) => s.source !== source)
}

// keep an uploaded set; when it doesn't fit, offer to drop the least recently used ones
async function keepUploaded(data, source) {
  const store = useViewerStore()
  for (;;) {
    try {
      await idb('readwrite', (sets) => sets.put(data, source))
      touch(source)
      return
    } catch (e) {
      if (e?.name !== 'QuotaExceededError') throw e
      const oldest = store.uploadedSets
        .filter((s) => s.source !== source)
        .sort((a, b) => a.lastUsed - b.lastUsed)[0]
      if (!oldest) {
        alert(t('set.tooBig').replace('{new}', source))
        return
      }
      if (!confirm(t('set.full').replace('{new}', source).replace('{old}', oldest.source))) return
      await idb('readwrite', (sets) => sets.delete(oldest.source))
      forget(oldest.source)
    }
  }
}

export async function loadUpload(data, source) {
  loadSet(data, source)
  try {
    await keepUploaded(data, source)
  } catch (e) {
    console.log(`Error: ${e}`)
  }
}

export async function loadUploaded(source) {
  try {
    const data = await idb('readonly', (sets) => sets.get(source))
    if (!data) {
      // the browser may evict IndexedDB under storage pressure
      forget(source)
      alert(t('set.missing').replace('{name}', source))
      return
    }
    loadSet(data, source)
    touch(source)
  } catch (e) {
    console.log(`Error: ${e}`)
  }
}
