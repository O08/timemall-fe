<script setup lang="ts">
import ConversationMobileNav from '../ConversationMobileNav.vue';
</script>
<template>
  <section class="conversation-empty" aria-labelledby="conversation-empty-title">
    <div class="conversation-empty__content">
      <div class="conversation-empty__icon" aria-hidden="true">
        <i class="bi bi-chat-dots"></i>
      </div>
      <h1 id="conversation-empty-title">轻松畅聊</h1>
      <p>选一位联系人，开启新的对话。</p>
    </div>
    <ConversationMobileNav/>
  </section>
</template>

<style scoped lang="scss">
.conversation-empty {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  text-align: center;
}

.conversation-empty__content {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
}

.conversation-empty__icon {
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

.conversation-empty h1 {
  margin: 0 0 6px;
  color: #dbdee1;
  font-size: 15px;
  font-weight: 600;
}

.conversation-empty p {
  margin: 0;
  color: #8e929b;
  font-size: 13px;
  line-height: 1.5;
}

</style>
