<template>
  <nav class="conversation-mobile-nav" aria-label="主要导航">
      <a class="conversation-mobile-nav__item" href="/rainbow/teixcalaanli">
        <i class="bi bi-rainbow" aria-hidden="true"></i>
        <span>彩虹部落</span>
      </a>
      <RouterLink
      class="conversation-mobile-nav__item conversation-mobile-nav__item--active"
      to="/messages"
      aria-current="page">
        <i class="bi bi-soundwave" aria-hidden="true"></i>
        <span>私信</span>
      </RouterLink>
      <a class="conversation-mobile-nav__item" href="/estudio/studio-dashboard">
        <i class="bi bi-flower1" aria-hidden="true"></i>
        <span>薪动商号</span>
      </a>
      <a class="conversation-mobile-nav__item" href="/epod/pod-packages-order">
        <i class="blv bii-personnal" aria-hidden="true"></i>
        <span>个人中心</span>
      </a>
  </nav>
</template>
<style scoped lang="scss">

  .conversation-mobile-nav {
    display: none;
  }

  @media (max-width: 767.98px) {
    .conversation-mobile-nav {
      position: fixed;
      z-index: 1020;
      right: 0;
      bottom: 0;
      left: 0;
      display: flex;
      min-height: 60px;
      align-items: stretch;
      justify-content: space-around;
      padding-bottom: env(safe-area-inset-bottom);
      border-top: 1px solid rgb(255 255 255 / 7%);
      background: #141414;
      box-shadow: 0 -8px 24px rgb(0 0 0 / 18%);
    }

    .conversation-mobile-nav__item {
      display: flex;
      min-width: 0;
      flex: 1;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      color: #858b98;
      font-size: 10px;
      line-height: 1.2;
      text-decoration: none;
      transition: color 140ms ease, background-color 140ms ease;
    }

    .conversation-mobile-nav__item i {
      font-size: 19px;
    }

    .conversation-mobile-nav__item:nth-child(1) i {
      color: #36f7e5;
    }

    .conversation-mobile-nav__item:nth-child(3) i {
      color: #ff9800;
    }

    .conversation-mobile-nav__item:nth-child(4) i {
      color: #ff8a65;
    }

    .conversation-mobile-nav__item--active {
      background: #2e2e2e75;
      color: #fff;
    }

    .conversation-mobile-nav__item--active i {
      color: #fff;
    }

    .conversation-mobile-nav__item:hover,
    .conversation-mobile-nav__item:focus-visible {
      color: #fff;
    }

    .conversation-mobile-nav__item:focus-visible {
      outline: 2px solid #8b80df;
      outline-offset: -3px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .conversation-mobile-nav__item {
      transition: none;
    }
  }
</style>