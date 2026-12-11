import { createApp } from 'vue';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import Tooltip from 'primevue/tooltip';

import App from './App.vue';
import router from './router';
import i18n from './i18n';
import en from './i18n/locales/en';
import pt from './i18n/locales/pt';
import { uiLocale } from './lib/userLocale';
import { buildPrimevueConfig } from './primevue';
import '@fontsource-variable/inter';
import './composables/useTheme';
import './composables/useDensity';
import './style.css';

const app = createApp(App);

const primevueLocale = uiLocale.value === 'pt' ? pt.primevue : en.primevue;

app.use(router);
app.use(i18n);
app.use(PrimeVue, buildPrimevueConfig(primevueLocale));
app.use(ConfirmationService);
app.use(ToastService);
app.directive('tooltip', Tooltip);

app.mount('#app');
