import "./import-jquery";
import * as bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js'

import "./baidutongji.js";

import "./online-time-tongji.js";


// Example starter JavaScript for disabling form submissions if there are invalid fields
// Form validation
(() => {
    'use strict'
  
    // Fetch all the forms we want to apply custom Bootstrap validation styles to
    const forms = document.querySelectorAll('.needs-validation')
  
    // Loop over them and prevent submission
    Array.from(forms).forEach(form => {
      form.addEventListener('submit', event => {
        if (!form.checkValidity()) {
          event.preventDefault()
          event.stopPropagation()
        }
  
        form.classList.add('was-validated')
      }, false)
    })
  })()

  window.addEventListener('DOMContentLoaded', () => {
    // 安全判断是否处于 iframe 中（兼容严格沙箱模式）
    const isInIframe = () => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true; // 只要访问 top 报错，说明必然在跨域沙箱 iframe 中
      }
    };
  
    if (isInIframe()) {
      return;
    }

    const clearScrollState = () => {
      try {
        sessionStorage.removeItem('sidebar_prev_module');
        sessionStorage.removeItem('sidebar_scroll_top');
      } catch (e) {}
    };
  
    const navWrapper = document.querySelector('.sidebar-wrapper[data-module]');
  
    const currentModule = navWrapper?.dataset.module.trim();

    if (!currentModule) {
      clearScrollState();
      return;
    }
  
    try {
      const prevModule = sessionStorage.getItem('sidebar_prev_module');
      const savedTop = sessionStorage.getItem('sidebar_scroll_top');
  
      if (currentModule === prevModule && savedTop !== null) {
        navWrapper.scrollTop = parseInt(savedTop, 10) || 0;
      } else {
        clearScrollState();
      }
  
      window.addEventListener('pagehide', () => {
        try {
          sessionStorage.setItem('sidebar_prev_module', currentModule);
          sessionStorage.setItem('sidebar_scroll_top', String(navWrapper.scrollTop));
        } catch (e) {}
      });
    } catch (e) {
      // 忽略存储禁用异常
    }
  });
  
  






