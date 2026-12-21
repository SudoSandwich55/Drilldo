import { ref } from 'vue'
import { registerSW } from 'virtual:pwa-register'

// null = no new version, '' = new version with unknown build number
export const build = ref(null)
// "Later" hides the notice, the menu then shows a dot and an update item
export const postponed = ref(false)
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
export const reload = () => (waiting ? updateSW(true) : window.location.reload())
