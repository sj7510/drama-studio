<script setup lang="ts">
import SideNav from './components/SideNav.vue'
import ToastHost from './components/ToastHost.vue'
import ConfirmHost from './components/ConfirmHost.vue'
</script>

<template>
  <div class="app-shell">
    <SideNav />
    <main class="app-main">
      <RouterView />
    </main>
    <ToastHost />
    <ConfirmHost />
  </div>
</template>
