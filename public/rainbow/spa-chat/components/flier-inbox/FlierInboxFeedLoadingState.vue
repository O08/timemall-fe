<template>
  <div class="feed-loading" role="status" aria-label="正在加载传单">
    <span class="spinner-border" aria-hidden="true"></span>
    <span>正在加载...</span>
  </div>
</template>

<style scoped lang="scss">
.feed-loading {
  display: flex;
  width: 100%;
  min-height: 100dvh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: #111;
  color: #adb5bd;
  font-size: 13px;
}
</style>
