import { definePreset } from '@primevue/themes';
import Aura from '@primevue/themes/aura';

// Brand theme built on Aura. The primary scale is centred on the app icon's
// forest green (#004A32 at 800). Light mode uses neutral surfaces with a faint
// sage tint; dark mode uses near-black surfaces with a green tint that matches
// the PWA's dark theme colour (#042B23 in index.html).
const forest = {
  50: '#edf8f3',
  100: '#d3efe2',
  200: '#a9dec8',
  300: '#74c6a7',
  400: '#43a984',
  500: '#238d69',
  600: '#137255',
  700: '#0b5c45',
  800: '#004a32',
  900: '#003a28',
  950: '#00241a',
};

const softShadow = '0 1px 2px 0 rgb(16 24 20 / 0.04), 0 1px 3px 0 rgb(16 24 20 / 0.06)';
const overlayShadow = '0 12px 32px -12px rgb(16 24 20 / 0.28), 0 2px 6px -2px rgb(16 24 20 / 0.08)';

export const FinancePreset = definePreset(Aura, {
  primitive: {
    borderRadius: { none: '0', xs: '4px', sm: '6px', md: '8px', lg: '10px', xl: '14px' },
  },
  semantic: {
    primary: forest,
    focusRing: { width: '2px', style: 'solid', color: '{primary.400}', offset: '2px' },
    overlay: {
      select: { borderRadius: '{border.radius.lg}', shadow: overlayShadow },
      popover: { borderRadius: '{border.radius.xl}', padding: '0.75rem', shadow: overlayShadow },
      modal: { borderRadius: '{border.radius.xl}', padding: '1.5rem', shadow: '0 24px 64px -16px rgb(0 0 0 / 0.35)' },
      navigation: { shadow: overlayShadow },
    },
    navigation: {
      item: { borderRadius: '{border.radius.md}', padding: '0.5rem 0.75rem' },
      list: { padding: '0.375rem', gap: '2px' },
    },
    list: {
      padding: '0.375rem',
      option: { borderRadius: '{border.radius.md}' },
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f6f8f7',
          100: '#eef1f0',
          200: '#e2e7e5',
          300: '#cdd5d2',
          400: '#9aa6a1',
          500: '#6b7873',
          600: '#4d5955',
          700: '#38433f',
          800: '#242d2a',
          900: '#161d1b',
          950: '#0c1110',
        },
        primary: {
          color: '{primary.800}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.900}',
          activeColor: '{primary.950}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.800}',
          focusColor: '{primary.900}',
        },
        text: {
          color: '{surface.800}',
          hoverColor: '{surface.900}',
          mutedColor: '{surface.500}',
          hoverMutedColor: '{surface.600}',
        },
        formField: {
          borderColor: '{surface.200}',
          hoverBorderColor: '{surface.400}',
        },
      },
      dark: {
        surface: {
          0: '#ffffff',
          50: '#f2f5f4',
          100: '#dfe5e3',
          200: '#c3ccc9',
          300: '#9eaaa6',
          400: '#77847f',
          500: '#56635e',
          600: '#3b4743',
          700: '#2a3531',
          800: '#1b2522',
          900: '#121a18',
          950: '#0a100e',
        },
        primary: {
          color: '{primary.300}',
          contrastColor: '{primary.950}',
          hoverColor: '{primary.200}',
          activeColor: '{primary.100}',
        },
        highlight: {
          background: 'color-mix(in srgb, {primary.400}, transparent 84%)',
          focusBackground: 'color-mix(in srgb, {primary.400}, transparent 76%)',
          color: '{primary.200}',
          focusColor: '{primary.100}',
        },
        formField: {
          background: '{surface.950}',
          borderColor: '{surface.700}',
          hoverBorderColor: '{surface.500}',
        },
      },
    },
  },
  components: {
    card: {
      root: { borderRadius: '{border.radius.xl}', shadow: softShadow },
    },
    tag: {
      root: { fontSize: '0.75rem', fontWeight: '600', padding: '0.2rem 0.55rem', gap: '0.3rem' },
    },
  },
});
