<script setup lang="ts">
import { useUserStore } from '../../shared/stores/user.store';

const userStore = useUserStore();
</script>

<template>
  <div class="tei-box">

    <h2 class="welcome-box">嗨，{{ userStore.brandName }}</h2>
    <p class="welcome-subtitle">为自由而快乐的生活举杯~</p>

    <div class="tei-box-wrp">
      <div class="row g-3 row-cols-1 row-cols-sm-2 row-cols-md-2 row-cols-lg-3 tei-card-grid">
        <div class="col">
          <a href="/estudio/studio-setting-profile">
            <div class="tei-card-container">
              <i class="bi bi-person-vcard"></i>
              <p class="tei-title">帐户设置</p>
              <p class="tei-desc">填写头像、简历、社媒链接等信息，定制专属数字名片。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <router-link to="/create-oasis">
            <div class="tei-card-container">
              <i class="bi bi-buildings"></i>
              <p class="tei-title">私域社群</p>
              <p class="tei-desc">比微信开放、高效而且容量大，中国版的 patreon，无缝连接创作者与粉丝。</p>
            </div>
          </router-link>
        </div>

        <div class="col">
          <a href="/rainbow/discovery-programs">
            <div class="tei-card-container">
              <i class="bi bi-heart-pulse"></i>
              <p class="tei-title">合作组队</p>
              <p class="tei-desc">加入有趣的搭子&团队，一起改变世界。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/estudio/studio-gig-store">
            <div class="tei-card-container">
              <i class="bi bi-tag"></i>
              <p class="tei-title">做自由的、自己喜爱的工作</p>
              <p class="tei-desc">发布技能服务，寻找远程工作。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/rainbow/discovery-commercial-order">
            <div class="tei-card-container">
              <i class="bi bi-file-richtext"></i>
              <p class="tei-title">接取商单</p>
              <p class="tei-desc">每一个商单都设立奖金，各类长期、短期任务，手慢无。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/estudio/studio-subscription">
            <div class="tei-card-container">
              <i class="bi bi-magic"></i>
              <p class="tei-title">月度订阅</p>
              <p class="tei-desc">通过订阅获得持续的现金流，告别“饱一顿饿一顿”的焦虑，便于长期财务规划。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/estudio/studio-virtual-store">
            <div class="tei-card-container">
              <i class="bi bi-badge-vr"></i>
              <p class="tei-title">售卖虚拟&实物商品</p>
              <p class="tei-desc">售卖游戏道具、藏品、线上课程等数字资源与精致好物。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/mall/gig-economy">
            <div class="tei-card-container">
              <i class="bi bi-bag"></i>
              <p class="tei-title">即时用工</p>
              <p class="tei-desc">技能定制商店，世界各地的远程工作者，时时待命应你所需。</p>
            </div>
          </a>
        </div>

        <div class="col">
          <a href="/estudio/studio-mps">
            <div class="tei-card-container">
              <i class="bi bi-briefcase"></i>
              <p class="tei-title">帮办、跑腿&虚拟团队</p>
              <p class="tei-desc">发布任意份数的商单，是帮买、帮送、代办、代取、共创、分工的秘密武器。</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
.tei-box {
  padding: 32px;
  max-width: 1080px;
  margin: 0 auto;

  .welcome-box {
    margin: 0 0 4px;
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 0.2px;
    line-height: 28px;
    text-align: center;
  }

  .welcome-subtitle {
    margin: 0 0 24px;
    font-size: 15px;
    font-weight: 400;
    letter-spacing: 0.2px;
    line-height: 22px;
    text-align: center;
    color: #999;
  }

  .tei-card-grid {
    padding-bottom: 120px;
  }

  .tei-box-wrp a {
    text-decoration: none;
    color: #fff;
  }

  .tei-card-container {
    padding: 20px 20px 24px;
    background-color: #2e2e2e9d;
    border-radius: 12px;
    display: flex;
    align-items: center;
    flex-flow: column;
    justify-content: center;
    height: 100%;
    transition: background-color 0.2s ease, transform 0.2s ease;

    &:hover {
      background-color: #3a3a3a;
      transform: translateY(-2px);
    }

    i {
      font-size: 48px;
      color: #85c1ff;
      margin-bottom: 8px;
    }
  }

  .tei-title {
    margin: 4px 0;
    line-height: 22px;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.2px;
    text-align: center;
  }

  .tei-desc {
    line-height: 20px;
    text-align: center;
    margin: 0;
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    color: #999;
  }
}

@media (max-width: 767px) {
  .tei-box {
    padding-left: 12px;
    padding-right: 12px;
  }
}
</style>
