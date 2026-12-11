import { ref, watch } from 'vue';

// How tightly list rows (tables and phone cards) are packed. Applied as
// `data-density` on <html>; style.css maps each level to row padding, text
// size and badge size. Saved per browser, like the page-size preference.
export type Density = 'comfortable' | 'standard' | 'compact';

export const DENSITY_OPTIONS: Density[] = ['comfortable', 'standard', 'compact'];
export const DEFAULT_DENSITY: Density = 'standard';

const KEY = 'prefs:density';

export function getStoredDensity(): Density | null {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    return v && (DENSITY_OPTIONS as string[]).includes(v) ? (v as Density) : null;
  } catch {
    return null;
  }
}

export const density = ref<Density>(getStoredDensity() ?? DEFAULT_DENSITY);

function apply(value: Density) {
  if (typeof document !== 'undefined') document.documentElement.dataset.density = value;
}

apply(density.value);
watch(density, apply);

export function setDensity(value: Density) {
  density.value = value;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, value);
  } catch {
    // storage unavailable: the choice still applies for this visit
  }
}
