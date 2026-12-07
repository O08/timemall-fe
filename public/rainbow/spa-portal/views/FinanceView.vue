<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { oasisApi } from '../../shared/api/oasis.api';

interface FinanceBillboard {
  amount: string | number;
  drawable: string | number;
  [key: string]: unknown;
}

const billboard = ref<FinanceBillboard>({
  amount: '',
  drawable: ''
});

async function loadFinanceBoard(): Promise<void> {
  return oasisApi
    .retrieveBrandFinInfo()
    .then(({ data }) => {
      if (data.code === 200 && data.billboard) {
        billboard.value = data.billboard;
      }
    })
    .catch((error) => {
      console.error('加载财务看板失败:', error);
    });
}


onMounted(() => {
  loadFinanceBoard();
});
</script>

<template>
  <div class="kanban-container">
    <div class="kanban-capital d-flex justify-content-center">
      <div class="capital-category">
        <h3 class="countKey">可取余额</h3>
        <div class="countValue">￥{{ billboard.drawable }}</div>
      </div>
    </div>

    <div class="kanban-link d-flex justify-content-center mt-5 pt-5 px-4">
      <div class="row gx-5 gy-5 row-cols-2">
        <div class="col">
          <router-link to="/capital-flow" class="kanban-link-item text-decoration-none">
            <span class="d-flex justify-content-center align-items-center">
              <i class="bi bi-alipay me-1"></i>
              <h6>资金转出</h6>
            </span>
          </router-link>
        </div>

        <div class="col">
          <router-link to="/assets-distribution" class="kanban-link-item text-decoration-none">
            <span class="d-flex justify-content-center align-items-center">
              <i class="bi bi-pie-chart-fill me-1"></i>
              <h6>待付佣金</h6>
            </span>
          </router-link>
        </div>

        <div class="col">
          <router-link to="/transactions" class="kanban-link-item text-decoration-none">
            <span class="d-flex justify-content-center align-items-center">
              <i class="bi bi-file-text me-1"></i>
              <h6>历史交易</h6>
            </span>
          </router-link>
        </div>

        <div class="col">
          <a  href="https://bluvarri.com/rainbow/oasis/home?oasis_id=6cecc33bb3614b3ea3cea98b4f884ffb"  class="kanban-link-item text-decoration-none">
            <span class="d-flex justify-content-center align-items-center">
              <i class="bi bi-whatsapp me-1"></i>
              <h6>支持中心</h6>
            </span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
.kanban-container {
  margin-top: 160px;

  .kanban-link-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    color: #fff;

    &:hover {
      color: #00aafc;
    }
  }

  .kanban-link h6 {
    margin-bottom: 0;
  }

  .capital-category {
    text-align: center;
  }

  .countValue {
    font-size: 24px;
    font-weight: 700;
    line-height: 32px;
  }

  .countKey {
    color: #b5b6ba;
    font-weight: 600;
    font-size: 18px;
  }
}
</style>
