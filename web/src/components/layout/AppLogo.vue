<template>
  <!-- Same artwork as the app icon (web/public/favicon.svg, PWA icons): a roof over a coin with a $ -->
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="inverted ? '120 140 784 724' : '0 0 1024 1024'"
    :width="size"
    :height="size"
    role="img"
    :aria-label="$t('navbar.brand')"
    class="shrink-0"
  >
    <!-- Inverted: white silhouette with the $ cut out, for dark brand backgrounds -->
    <template v-if="inverted">
      <defs>
        <mask :id="`${uid}-m`">
          <rect width="1024" height="1024" fill="#fff" />
          <g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">
            <path :d="S_PATH" :stroke-width="g.sW" />
            <path :d="BARS" :stroke-width="g.barW" />
          </g>
        </mask>
      </defs>
      <path :d="ROOF" fill="none" stroke="#fff" :stroke-width="g.roofW" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="512" cy="600" :r="g.r" fill="#fff" :mask="`url(#${uid}-m)`" />
    </template>

    <!-- Default: the app tile -->
    <template v-else>
      <defs>
        <linearGradient :id="`${uid}-bg`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#14855f" />
          <stop offset="0.55" stop-color="#005a3c" />
          <stop offset="1" stop-color="#00321f" />
        </linearGradient>
        <radialGradient :id="`${uid}-glow`" cx="0.28" cy="0.18" r="0.75">
          <stop offset="0" stop-color="#fff" stop-opacity="0.16" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="`${uid}-coin`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" />
          <stop offset="1" stop-color="#e3f3ec" />
        </linearGradient>
      </defs>
      <rect width="1024" height="1024" rx="232" :fill="`url(#${uid}-bg)`" />
      <rect width="1024" height="1024" rx="232" :fill="`url(#${uid}-glow)`" />
      <g :transform="g.transform">
        <path :d="ROOF" fill="none" stroke="#fff" :stroke-width="g.roofW" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="512" cy="600" :r="g.r" :fill="`url(#${uid}-coin)`" />
        <g fill="none" stroke="#005a3c" stroke-linecap="round" stroke-linejoin="round">
          <path :d="S_PATH" :stroke-width="g.sW" />
          <path :d="BARS" :stroke-width="g.barW" />
        </g>
      </g>
    </template>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(defineProps<{ size?: number; inverted?: boolean }>(), { size: 32, inverted: false });

// Gradient/mask ids must be unique per instance on the page.
const uid = `fc-logo-${useId()}`;

const ROOF = 'M 196 470 L 512 216 L 828 470';
const S_PATH =
  'M 600.2 513.5 C 584.2 482.4 552.3 466.4 512 466.4 C 459.9 466.4 424.6 493.3 424.6 533.6 C 424.6 576.5 462.4 589.9 512 600 C 565.8 610.1 602.7 625.2 602.7 668 C 602.7 709.2 565.8 733.6 512 733.6 C 468.3 733.6 433 715.9 417.9 684';
const BARS = 'M 512 412.7 L 512 466.4 M 512 733.6 L 512 787.3';

// Small renderings (sidebar, tabs) use heavier strokes, like favicon.svg, so they stay crisp.
const g = computed(() =>
  props.size <= 40
    ? { roofW: 92, sW: 78, barW: 70, r: 236, transform: 'translate(512 512) scale(1.08) translate(-512 -512)' }
    : { roofW: 70, sW: 62, barW: 54, r: 228, transform: undefined },
);
</script>
