<script setup lang="ts">
import { computed } from 'vue';
import { usePagination, type PaginationInfo } from '../composables/usePagination';

interface Props {
  info: PaginationInfo<any, any, any>;
  pagerCount?: number;
  hideOnSinglePage?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  pagerCount: 5,
  hideOnSinglePage: false,
});

const { pagePre, pageNext, pageGo, doPaging } = usePagination();

// 自动计算页码条状态
const paging = computed(() => doPaging(props.info, props.pagerCount));

// 是否展示分页组件
const shouldShow = computed(() => {
  if (!paging.value) return false;
  if (props.hideOnSinglePage && props.info.pages <= 1) return false;
  return true;
});

const isPrevDisabled = computed(() => props.info.loading || !paging.value?.prev);
const isNextDisabled = computed(() => props.info.loading || !paging.value?.next);

const handlePre = () => {
  if (isPrevDisabled.value) return;
  pagePre(props.info);
};

const handleNext = () => {
  if (isNextDisabled.value) return;
  pageNext(props.info);
};

const handleGo = (page: number | '...') => {
  if (props.info.loading || page === '...' || page === paging.value?.current) return;
  pageGo(props.info, page);
};
</script>

<template>
  <nav v-if="shouldShow && paging" aria-label="Page navigation" class="millstone-pagination">
    <ul class="pagination pagination-lg pagination-dark border-0">
      <!-- 上一页 -->
      <li class="page-item" :class="{ disabled: isPrevDisabled }" @click="handlePre">
        <a class="page-link" aria-label="Previous" @click.prevent>
          <span aria-hidden="true">&laquo;</span>
        </a>
      </li>

      <!-- 页码列表 -->
      <li
        v-for="(page, index) in paging.items" :key="`${page}-${index}`" class="page-item" 
        :class="{
          'current-page-active': paging.current === page,
          disabled: info.loading || page === '...',
        }" 
       @click="handleGo(page)">
        <a class="page-link" @click.prevent>{{ page }}</a>
      </li>

      <!-- 下一页 -->
      <li class="page-item"
        :class="{ disabled: isNextDisabled }"
        @click="handleNext">
        <a class="page-link" aria-label="Next" @click.prevent>
          <span aria-hidden="true">&raquo;</span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* 补充无 href 的 <a> 标签手型与禁用态交互样式 */

.pagination {
    --bs-pagination-color: #95979d;
    --bs-pagination-bg: lighten(#393838,5%);
    --bs-pagination-border-color: #373b3e;
    --bs-pagination-focus-bg: #373b3e;
    --bs-pagination-hover-bg:  #373b3e;
    --bs-pagination-hover-border-color: #373b3e;

    li{
      list-style: none;
      margin: 0;
      background-color: unset;
      background: unset;
    }
    li a {
      background: #212529;
      font-family: "Open Sans", "Helvetica Neue", Helvetica, Arial, sans-serif;
      color: #FFF;
      padding: 6px 14px;
      text-decoration: none;
      border-radius: 4px;
      float: left;
      font-size: 13px;
      list-style: none;
      margin-right: 10px;
      margin-top: 10px;
    }
    li a:hover {
      background-color: #5A6363;
      color: #FFF;
    }
      

  .page-item:first-child .page-link {
    border-top-left-radius: 4px;
    border-bottom-left-radius: 4px;
  }

  .page-item:last-child .page-link {
    border-top-right-radius: 4px;
    border-bottom-right-radius: 4px;
  }

  .page-item:not(:first-child) .page-link {
    margin-left: 0;
  }

  .current-page-active .page-link,
  .current-page-active .page-link:hover {
    background-color: #f44336;
    color: #fff;
    border-color: #f44336;
  }

  .page-item.disabled .page-link {
    opacity: 0.45;
    pointer-events: none;
  }
  .page-item:not(.disabled) .page-link {
    cursor: pointer;
    user-select: none;
  }

  .page-item.disabled .page-link {
    cursor: not-allowed;
    opacity: 0.55;
  }
}
</style>
