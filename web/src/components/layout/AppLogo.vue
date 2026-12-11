<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="66 96 892 892"
    :width="size"
    :height="size"
    role="img"
    :aria-label="$t('navbar.brand')"
    :class="['shrink-0', { 'fc-logo-inverted': inverted }]"
  >
    <circle cx="512" cy="655" r="310" class="fc-logo-mark" />
    <rect x="252" y="260" width="85" height="208" rx="18" class="fc-logo-mark" />
    <path
      d="M110 500 L512 190 L914 500"
      fill="none"
      class="fc-logo-stroke"
      stroke-width="88"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <text
      x="512"
      y="674"
      text-anchor="middle"
      dominant-baseline="middle"
      font-family="Arial, Helvetica, sans-serif"
      font-size="565"
      font-weight="900"
      class="fc-logo-dollar"
    >
      $
    </text>
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: number; inverted?: boolean }>(), { size: 32, inverted: false });
</script>

<style scoped>
/* Same mark as public/favicon.svg, coloured from the theme so it follows dark mode */
.fc-logo-mark {
  fill: var(--p-primary-color);
}
.fc-logo-stroke {
  stroke: var(--p-primary-color);
}
.fc-logo-dollar {
  fill: var(--p-primary-contrast-color);
}
/* White mark for use on the dark brand gradient (login) */
.fc-logo-inverted .fc-logo-mark {
  fill: #ffffff;
}
.fc-logo-inverted .fc-logo-stroke {
  stroke: #ffffff;
}
.fc-logo-inverted .fc-logo-dollar {
  fill: var(--p-primary-800);
}
</style>
