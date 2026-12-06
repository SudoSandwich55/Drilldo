<script setup>
import { ref } from 'vue'
import { t } from '@/i18n'

const emit = defineEmits(['data'])
const props = defineProps(['buttonText'])
const fileInput = ref(null)

function onFileUpload($event) {
  const file = $event.target.files[0]
  const reader = new FileReader()
  if (file) {
    reader.readAsText(file)
    reader.onload = () => {
      let result
      try {
        result = JSON.parse(reader.result)
      } catch {
        alert(t('load.invalid'))
        return
      }
      emit('data', result, file.name)
    }
    reader.onerror = (error) => {
      console.log('Error ', error)
    }
  }
}
</script>

<template>
  <input
    ref="fileInput"
    type="file"
    accept=".json,application/json"
    hidden
    @change="onFileUpload($event)" />
  <button class="button light" @click="fileInput.click()">{{ props.buttonText }}</button>
</template>
