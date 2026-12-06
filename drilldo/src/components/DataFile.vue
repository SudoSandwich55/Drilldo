<script setup>
const emit = defineEmits(['data'])
const props = defineProps(['name', 'filename'])

function onTestSelect() {
  fetch('/Drilldo/data/' + props.filename)
    .then(function (response) {
      return response.json()
    })
    .then(function (json) {
      emit('data', json, `${props.name} (${props.filename})`)
    })
    .catch(function (err) {
      console.log(`Error: ${err}`)
    })
}
</script>

<template>
  <button class="button" @click="onTestSelect()">{{ props.name }}</button>
</template>
