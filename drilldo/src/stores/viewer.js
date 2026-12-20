import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useViewerStore = defineStore(
  'viewer',
  () => {
    const index = ref(0)
    const viewMode = ref(false)
    const statsLoaded = ref(false)
    const showMobileMenu = ref(false)
    const editQuestion = ref(null)
    const questions = ref([])
    const source = ref('') // file the current question set came from
    const savedStats = ref({}) // { [source]: stats } of sets not currently loaded
    const uploadedSets = ref([]) // [{ source, lastUsed }], contents live in IndexedDB
    const locale = ref('cs')
    const theme = ref('') // '' = follow system
    const exploreView = ref('list') // 'list' | 'single' | 'practice'
    const useSrs = ref(true) // practice: FSRS picks the questions, otherwise they go in order
    const srsCards = ref({}) // { [source]: { [question number]: FSRS card } }, see srs.js
    const exploreCategories = ref(null) // chosen categories, null = all (also ones added later)
    const exploreTools = ref(true) // explore: search, filters and count shown, hidden for more room
    const explorePos = ref({}) // { [source]: question number } where browsing stopped
    const flagged = ref([]) // ids of questions flagged in the current test
    const reordered = ref([]) // ids of order questions the user rearranged in the current test
    const evalAtEnd = ref(true) // test mode: evaluate the whole test at the end, or each question
    function getIndex() {
      return index
    }
    function next() {
      const next_num = index.value + 1
      if (0 <= next_num && next_num <= questions.value.length - 1) {
        index.value = next_num
      }
    }
    function previous() {
      const next_num = index.value - 1
      if (0 <= next_num && next_num <= questions.value.length - 1) {
        index.value = next_num
      }
    }

    return {
      index,
      viewMode,
      statsLoaded,
      showMobileMenu,
      editQuestion,
      questions,
      source,
      savedStats,
      uploadedSets,
      locale,
      theme,
      evalAtEnd,
      exploreView,
      useSrs,
      srsCards,
      exploreCategories,
      exploreTools,
      explorePos,
      flagged,
      reordered,
      getIndex,
      next,
      previous,
    }
  },
  {
    persist: true,
  },
)
