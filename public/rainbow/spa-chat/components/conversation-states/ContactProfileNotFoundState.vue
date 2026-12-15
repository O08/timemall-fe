<script setup lang="ts">
const emit = defineEmits<{
  (event: 'back-to-list'): void;
}>();
</script>

<template>
  <div class="profile-not-found" role="status">
    <i class="bi bi-person-x" aria-hidden="true"></i>
    <h2>未找到联系人</h2>
    <p>该联系人可能不存在，或已无法访问。</p>
    <button type="button" class="btn btn-outline-light" @click="emit('back-to-list')">
      返回联系人列表
    </button>
  </div>
</template>

<style scoped lang="scss">
.profile-not-found {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: #aeb3be;
  text-align: center;
}

.profile-not-found > i {
  margin-bottom: 14px;
  color: #858b98;
  font-size: 40px;
}

.profile-not-found h2 {
  margin: 0 0 8px;
  color: #e3e5e8;
  font-size: 16px;
  font-weight: 600;
}

.profile-not-found p {
  margin: 0 0 18px;
  font-size: 13px;
}

.profile-not-found .btn {
  border-radius: 8px;
  font-size: 13px;
}
</style>
