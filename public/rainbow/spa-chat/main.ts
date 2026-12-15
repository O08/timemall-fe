import '../shared/styles/base.scss';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';

const app = createApp(App);

app.config.compilerOptions.isCustomElement = (tag: string) => {
  return tag.startsWith('col-');
};

app.use(createPinia());
app.use(router);

app.mount('#app');
