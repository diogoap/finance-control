<template>
  <div class="grid min-h-dvh bg-card lg:grid-cols-[1.1fr_1fr]">
    <!-- Brand panel -->
    <section
      class="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-950 via-primary-900 to-primary-700 px-6 pb-10 pt-[calc(2rem+env(safe-area-inset-top))] text-white sm:px-10 lg:p-14"
    >
      <div class="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/[0.06]" aria-hidden="true" />
      <div class="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-white/[0.04]" aria-hidden="true" />

      <div class="relative flex items-center gap-3">
        <AppLogo :size="36" inverted />
        <span class="text-lg font-semibold tracking-tight">{{ $t('navbar.brand') }}</span>
      </div>

      <div class="relative mt-12 max-w-lg lg:mt-0">
        <h1 class="m-0 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[44px]">
          {{ $t('ui.login.tagline') }}
        </h1>
        <p class="m-0 mt-4 text-base text-white/75 lg:text-lg">{{ $t('ui.login.description') }}</p>
      </div>

      <ul class="relative m-0 mt-10 hidden list-none gap-3 p-0 lg:flex" aria-hidden="true">
        <li v-for="icon in featureIcons" :key="icon" class="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
          <i :class="[icon, 'text-white/90']" />
        </li>
      </ul>
    </section>

    <!-- Sign in -->
    <section class="flex items-center justify-center px-6 py-12 sm:px-10">
      <div class="w-full max-w-sm">
        <h2 class="m-0 text-2xl font-semibold tracking-tight">{{ $t('ui.login.title') }}</h2>
        <p class="m-0 mt-1.5 text-muted-color">{{ $t('ui.login.subtitle') }}</p>

        <a
          href="/auth/google"
          class="mt-8 flex h-12 w-full items-center justify-center gap-3 rounded-[10px] border border-line bg-card text-[15px] font-semibold text-color no-underline shadow-[0_1px_2px_rgb(16_24_20/0.06)] transition-colors hover:bg-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {{ $t('ui.login.continueGoogle') }}
        </a>

        <p class="m-0 mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-color">
          <i class="pi pi-lock mt-0.5 text-[11px]" aria-hidden="true" />
          {{ $t('ui.login.secure') }}
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import AppLogo from '../components/layout/AppLogo.vue';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const { t } = useI18n();

// Decorative row hinting at what's inside: accounts, expenses, incomes, transfers.
const featureIcons = ['pi pi-building-columns', 'pi pi-arrow-up-right', 'pi pi-arrow-down-left', 'pi pi-arrow-right-arrow-left'];

onMounted(() => {
  const error = route.query.error;
  if (typeof error === 'string' && error.length > 0) {
    toast.add({
      severity: 'error',
      summary: t('login.failed'),
      detail: error,
      life: 5000,
    });
    router.replace({ query: {} });
  }
});
</script>
