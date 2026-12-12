<template>
  <div class="directory-cards"><slot /></div>
</template>

<style scoped>
.directory-cards {
  display: grid;
  gap: clamp(14px, 1.3vw, 22px);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(290px, 29%)), 1fr));
}
</style>
