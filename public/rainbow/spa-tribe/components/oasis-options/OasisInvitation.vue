<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { Modal } from 'bootstrap';
import type { OasisAnnounce } from '../../../shared/types/oasis.types';
import { useUserStore } from '../../../shared/stores/user.store';
import { copyToClipboard } from '../../../shared/utils/clipboard.util';
import { oasisApi } from '../../../shared/api/oasis.api';
import { EnvWebsite } from '../../../shared/constants/tm.constant';
import { useAlert } from '../../../shared/composables/useAlert';


interface FriendItem {
  brandId: string;
  title: string;
  avatar?: string;
  invited?: string;
}

const props = defineProps<{
  oasis_id: string;
  oasis_announce: Partial<OasisAnnounce>;
}>();

const userStore = useUserStore();
const modalElement = ref<HTMLElement | null>(null);
let modalInstance: Modal | null = null;

const queryText = ref('');
const friendList = ref<FriendItem[]>([]);
const invitingId = ref<string | null>(null);

const { showAlert } = useAlert();

const currentDomain = window.location.hostname === 'localhost' ? EnvWebsite.LOCAL : EnvWebsite.PROD;

const oasisHandleUrl = computed(() => {
  return props.oasis_announce?.handle ? `${currentDomain}/${props.oasis_announce.handle}` : '';
});

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) target.src = userStore.defaultAvatarImage;
}

async function fetchAvailableFriends(): Promise<void> {
  const response = await oasisApi.fetchFriendListNotInOasis(queryText.value, props.oasis_id);
  if (response.data.code === 200) {
    friendList.value = response.data.friend?.records || [];
  }
}

async function inviteBrand(friend: FriendItem): Promise<void> {
  if (friend.invited === '1' || invitingId.value === friend.brandId) return;
  invitingId.value = friend.brandId;
  try {
    const response = await oasisApi.inviteBrand(friend.brandId, props.oasis_id);
    if (response.data.code === 200) {
      friend.invited = '1';
    }
  } finally {
    invitingId.value = null;
  }
}

async function copyInvitationLink() : Promise<void>  {
  const ok = await   copyToClipboard(oasisHandleUrl.value);

  if (ok) {
    showAlert('已成功复制链接到剪贴板');
  } else {
    showAlert('有黑魔法，复制失败，尝试再次复制或者其他方式~');
  }
}

async function openModal(): Promise<void> {
  queryText.value = '';
  await fetchAvailableFriends();
  modalInstance?.show();
}

onMounted(() => {
  if (modalElement.value) modalInstance = new Modal(modalElement.value);
});

onBeforeUnmount(() => {
  modalInstance?.dispose();
});

defineExpose({ openModal });
</script>

<template>
  <div class="modal-container">
    <div ref="modalElement" class="modal fade" data-bs-backdrop="static" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content text-color-dark">
          <div class="modal-header">
            <h1 class="modal-title">邀请伙伴加入部落</h1>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="search-container">
              <div class="tb-search">
                <div class="tb-search-group">
                  <i class="bi bi-search"></i>
                  <input
                    v-model="queryText"
                    type="text"
                    class="input_search"
                    placeholder="搜索好友..."
                    autocomplete="off"
                    @keyup.enter="fetchAvailableFriends"/>
                </div>
              </div>
            </div>

            <div class="friend-list-container">
              <ul class="list-group">
                <li v-for="friend in friendList" :key="friend.brandId" class="list-group-item">
                  <div class="friend-head">
                    <img class="oasis-avatar"
                      :src="friend.avatar || userStore.defaultAvatarImage"
                      :alt="friend.title"
                      @error.once="handleAvatarError"/>
                    {{ friend.title }}
                  </div>
                  <button type="button" class="btn link-btn"
                    :disabled="friend.invited === '1' || invitingId === friend.brandId"
                    :class="friend.invited === '1' ? 'disabled btn-outline-secondary' : 'btn-outline-success'"
                    @click="inviteBrand(friend)">
                    {{ friend.invited === '1' ? '已邀请' : '邀请' }}
                  </button>
                </li>
              </ul>
            </div>

            <div class="link-invite-section">
              <div class="other-invite">或者，将链接贴到博客论坛</div>
              <div class="invite-link-container">
                <div class="invite-link-wrp">
                  <div class="link-content-block">
                    <input type="text" class="input-link" :value="oasisHandleUrl" disabled />
                  </div>
                  <div>
                    <button type="button" class="btn btn-primary link-btn" @click="copyInvitationLink">复制</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.modal-content {
  color: rgb(97, 102, 109);
  word-spacing: .5px;
  background-color: #1a1a1a;
  border-radius: 10px;
  box-shadow: rgb(109, 117, 122) 0px 0px 10px;
}
.btn-close{
  color: #fff;
  background-color: #343434;
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  padding: 0;
  outline: none;
  box-shadow: none;
  --bs-btn-close-bg: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%23fff%22%20class%3D%22bi%20bi-x-circle%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20d%3D%22M8%2015A7%207%200%201%201%208%201a7%207%200%200%201%200%2014m0%201A8%208%200%201%200%208%200a8%208%200%200%200%200%2016%22%2F%3E%3Cpath%20d%3D%22M4.646%204.646a.5.5%200%200%201%20.708%200L8%207.293l2.646-2.647a.5.5%200%200%201%20.708.708L8.707%208l2.647%202.646a.5.5%200%200%201-.708.708L8%208.707l-2.646%202.647a.5.5%200%200%201-.708-.708L7.293%208%204.646%205.354a.5.5%200%200%201%200-.708%22%2F%3E%3C%2Fsvg%3E");
 }
.modal-header{
  border-color: #2f2f2f;
} 
.modal-title{
  font-size: 16px;
  line-height: 20px;
  font-weight: 600;
}
.modal-footer{
  border: none;
  background-color: #4e50584d;
}
.form-control:disabled{
  background-color: #4e50584d;
  border: none;
  color: #dbdee1;
}

.modal-body form {
  width: 100%;
}

.modal-body{
  padding-left: 0;
  padding-right: 0;
  padding-bottom: 0;
}

.friend-list-container{
  height: 200px;
  overflow-y: auto;
  margin-top: 1rem;
  scrollbar-width: none;
  margin-left: .5rem;
  margin-right: .5rem;
}
.friend-list-container::-webkit-scrollbar{
  display: none; 
}
.friend-list-container .list-group-item{
  display: flex;
  justify-content: space-between;
  border: unset;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  border-radius: 5px;
  align-items: center;
  background-color: #1a1a1a;
  color: rgb(97, 102, 109);
  margin-bottom: 1px;
}
.oasis-avatar{
  height: 48px;
  width: 48px;
  border-radius: 50%;
}
.invite-link-container {
  box-sizing: border-box;
  position: relative;
  border: none;
  cursor: pointer;
  border-radius: 3px;
  height: 40px;
  margin-top: 10px;
  background-color: #fff;
}
.invite-link-wrp{
  display: flex;
  justify-content: start;
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  flex-wrap: nowrap;
  flex: 1 1 auto;
  padding: 8px;

}
.link-content-block{
  display: flex;
  position: relative;
  flex: 1 1 auto;
  margin-right: 10px;
  justify-content: start;
}
.search-container,.invite-link-container,.other-invite{
  margin-left: 1rem;
  margin-right: 1rem;
}
.tb-search-group{
  min-height: 40px;
  height: 40px;
  font-weight: 400;
  font-size: 14px;
  line-height: 20px;
  width: 100%;
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-block: 4px;
  padding-inline: 16px 4px;
  outline: none;
  border-radius: 5px;
  color: #c3bfbf;
  background-color: #1e1f22;
  border: 1px solid #333;

}
.tb-search-group .input_search{
  appearance: textfield;
  all: unset;
  flex: 1;
  width: 100%;
  height: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border: none;
  outline: none;
}
.tb-search-group:has(.input_search:active, .input_search:focus) {
  border-color: #5865f2;
}
.friend-head{
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  margin-right: 10px;
  width: calc(100% - 70px);
}
.friend-list-container .list-group-item:hover{
  background-color: #2f2f2f;
  opacity: .75;
}
.link-invite-section{
  background-color: #4e50584d;
  padding-top: 20px;
  padding-bottom: 20px;
}
.input-link{
  width: 100%;
  border: none;
  background-color: unset;
  color: #6d757a;
}
.invite-link-wrp{
  background-color: #343434;
}

.link-btn{
  padding: 2px 10px !important;
  border-radius: 2px;
  font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    height: 28px;
    width: 70px;
}
.other-invite{
  font-size: 12px;
    line-height: 1.3333333333333333;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .02em;
    color: #6d757a;
}
</style>
