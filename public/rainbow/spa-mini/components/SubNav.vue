<script setup lang="ts">
import { computed,onMounted } from 'vue';
import { useRoute,useRouter } from 'vue-router';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';

const route = useRoute();
const router = useRouter();
const oasisNavStore = useOasisNavStore();

const oasisHandle = computed(() => (route.params.oasisHandle as string) || '');

onMounted(async () => {
  await router.isReady();
  const handle = route.params.oasisHandle as string;
  if (handle) {
    oasisNavStore.loadOasisInfoUsingHandle(decodeURIComponent(handle));
  }
});
</script>

<template>
  <col-nav-sub>


    <a :href="'/'+oasisHandle" class="text-decoration-none">
      <div class="tribe-channel__head">
        <span class="tribe-channel__head-mark">
          <i class="bi bi-layers"></i>
        </span>
        <div>
          <span  class="tribe-channel__head-title">{{oasisNavStore.oasisInfo?.title || '频道助手'}}</span>
          <small>CHANNEL SETTING</small>
        </div>
      </div>
    </a>
    

    <div class="nav-sub-container mt-3">
      <div>
     
        <router-link :to="`/${oasisHandle}/channels`"  class="nav-link p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <path fill="currentColor" d="M20 11.75a.74.74 0 0 1-.45-.15L12 5.94L4.45 11.6a.75.75 0 0 1-.9-1.2l8-6a.75.75 0 0 1 .9 0l8 6a.75.75 0 0 1 .15 1a.74.74 0 0 1-.6.35"/>
            <path fill="currentColor" d="M18 19.75H6a.76.76 0 0 1-.75-.75V9.5a.75.75 0 0 1 1.5 0v8.75h10.5V9.5a.75.75 0 0 1 1.5 0V19a.76.76 0 0 1-.75.75"/>
            <path fill="currentColor" d="M14 19.75a.76.76 0 0 1-.75-.75v-6.25h-2.5V19a.75.75 0 0 1-1.5 0v-7a.76.76 0 0 1 .75-.75h4a.76.76 0 0 1 .75.75v7a.76.76 0 0 1-.75.75"/>
          </svg>
          <span class="link-title">频道概览</span>
        </router-link>

        <router-link :to="`/${oasisHandle}/apps`" class="nav-link p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5">
              <rect width="6.5" height="6.5" x="3.75" y="3.75" rx="2"/>
              <path d="M15.586 3.818a2 2 0 0 1 2.828 0l1.768 1.768a2 2 0 0 1 0 2.828l-1.768 1.768a2 2 0 0 1-2.828 0l-1.768-1.768a2 2 0 0 1 0-2.828z"/>
              <rect width="6.5" height="6.5" x="3.75" y="13.75" rx="1.5"/>
              <rect width="6.5" height="6.5" x="13.75" y="13.75" rx="2"/>
            </g>
          </svg>
          <span class="link-title">应用中心</span>
        </router-link>
      </div>
    </div>
  </col-nav-sub>
</template>

<style scoped lang="scss">
.nav-sub-container {
  overflow-y: scroll;
  height: calc(100% - 60px);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .nav-link {
    margin-bottom: 2px;
    margin-right: 12px;
    font-size: 14px;
    font-weight: 400;
    cursor: pointer;
    color: #757a81;

    &:hover{
      background-color: rgba(45, 44, 44, 0.9);
      color: #fff;
      border-radius: 5px;

      svg path,
      svg g {
        stroke: #fff;
      }
    }

    span {
      padding-left: 10px;
    }

    .link-title {
      width: 200px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }


  .nav-sub-link-active {
    background-color: rgba(45, 44, 44, 0.9);
    color: #ffffffb3;
    border-radius: 5px;
    &:hover {
        color: #fff;
        svg path,
        svg g {
          stroke: #fff;
        }
    }
  }

}


.tribe-channel__head {
  align-items: center;
  display: flex;
  font-size: 17px;
  font-weight: 700;
  gap: 10px;
  margin: 0 8px 24px;
  padding-left: 10px;
  padding-top: 24px;
  color: #FFF;
}

.tribe-channel__head-mark {
  align-items: center;
  background:
    linear-gradient(#151717, #151717) padding-box,
    linear-gradient(135deg, #70d7ff, #71e4c9 42%, #ebdc65 70%, #d98ce8) border-box;
  border: 2px solid transparent;
  border-radius: 11px 5px 11px 5px;
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
  flex-shrink: 0;
  transition: box-shadow 0.35s ease;
}

/* 齿轮旋转微交互 */
.tribe-channel__head-mark i,
.tribe-channel__head-mark svg {
  display: inline-block;
  transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 鼠标悬停整个头部时：齿轮回弹旋转 + 边框微光 */
.tribe-channel__head:hover .tribe-channel__head-mark i,
.tribe-channel__head:hover .tribe-channel__head-mark svg {
  transform: rotate(60deg);
}

.tribe-channel__head:hover .tribe-channel__head-mark {
  box-shadow: 0 0 12px rgba(113, 228, 201, 0.22);
}

.tribe-channel__head div {
  flex-direction: column;
  flex: 1;
  justify-content: center;
  align-items: flex-start;
  min-width: 0;
  min-height: 36px;
  display: flex;
  gap: 2px;
}

/* 社区名称：电影感字间距收缩定格（Tracking-in） */
.tribe-channel__head-title {
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #fff;
  max-width: 100%;
  min-height: 22px;
  line-height: 22px;
  animation: .6s cubic-bezier(.215, .61, .355, 1) both tracking-in-contract;
  display: block;
  overflow: hidden;
}

/* 当数据还没回来（标题为空）时，保持隐身占位 */
.tribe-channel__head-title:empty {
  animation: none;
  opacity: 0;
}

.tribe-channel__head-title:hover {
  color: white;
  text-underline-offset: 0.25em;
  text-decoration-line: underline;
  text-decoration-style: dashed;
  text-decoration-color: #fff;
}

.tribe-channel__head small {
  color: #565b59;
  font-size: 7px;
  letter-spacing: 0.16em;
  line-height: 1.4;
}

/* 动画关键帧：字间距从略宽平滑凝聚收紧到正常间距 */
@keyframes tracking-in-contract {
  0% {
    letter-spacing: 0.08em;
    opacity: 0;
  }
  40% {
    opacity: 0.6;
  }
  100% {
    letter-spacing: normal;
    opacity: 1;
  }
}

</style>
