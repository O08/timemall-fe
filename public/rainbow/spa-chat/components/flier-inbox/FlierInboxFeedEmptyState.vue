<script setup lang="ts">
import ConversationMobileNav from '../ConversationMobileNav.vue';
</script>

<template>
  <section class="feed-empty" aria-labelledby="feed-empty-title">
    <div class="feed-empty__content">
      <div class="feed-empty__icon" aria-hidden="true">
        <i class="bi bi-send-check"></i>
      </div>
      <h1 id="feed-empty-title">未找到数据</h1>
      <p>熬了个嗷，未收到传单～</p>
    </div>
    <ConversationMobileNav/>
  </section>
</template>

<style scoped>
.feed-empty {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  text-align: center;
}

.feed-empty__content {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
}

.feed-empty__icon {
  display: grid;
  width: 52px;
  height: 52px;
  margin-bottom: 18px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 16px;
  background: #202127;
  color: #9b91e8;
  font-size: 23px;
}

.feed-empty h1 {
  margin: 0 0 6px;
  color: #dbdee1;
  font-size: 15px;
  font-weight: 600;
}

.feed-empty p {
  margin: 0;
  color: #8e929b;
  font-size: 13px;
  line-height: 1.5;
}
</style>
