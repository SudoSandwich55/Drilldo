import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useViewerStore = defineStore(
  'viewer',
  () => {
    const index = ref(0)
    const viewMode = ref(false)
    const editMode = ref(false)
    const statsLoaded = ref(false)
    const showMobileMenu = ref(false)
    const editQuestion = ref(null)
    const questions = ref([])
    const source = ref('') // file the current question set came from
    const savedStats = ref({}) // { [source]: stats } of sets not currently loaded
    const uploadedSets = ref([]) // [{ source, lastUsed }], contents live in IndexedDB
    const locale = ref('cs')
    const theme = ref('') // '' = follow system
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
      editMode,
      statsLoaded,
      showMobileMenu,
      editQuestion,
      questions,
      source,
      savedStats,
      uploadedSets,
      locale,
      theme,
      getIndex,
      next,
      previous,
    }
  },
  {
    persist: true,
  },
)
