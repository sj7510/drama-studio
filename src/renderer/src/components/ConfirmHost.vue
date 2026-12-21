<script setup lang="ts">
import AppModal from './AppModal.vue'
import { confirmState, settleConfirm } from '../composables/useConfirm'
</script>

<template>
  <AppModal v-if="confirmState.open" :title="confirmState.title" small @close="settleConfirm(false)">
    <p class="modal__text" v-html="confirmState.message" />
    <template #footer>
      <button class="btn" type="button" @click="settleConfirm(false)">取消</button>
      <button
        class="btn"
        :class="confirmState.danger ? 'btn--solid-danger' : 'btn--primary'"
        type="button"
        @click="settleConfirm(true)"
      >
        {{ confirmState.confirmText }}
      </button>
    </template>
  </AppModal>
</template>
