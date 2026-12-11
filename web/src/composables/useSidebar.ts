import { ref, watch } from 'vue';

// Desktop sidebar collapsed to the icon rail, by choice. Applied as
// `data-sidebar` on <html>; style.css then gives `--fc-sidebar-width` the rail
// width, which resizes the sidebar and the page padding together. Between 768
// and 1023px the sidebar is always a rail, and phones use the bottom bar.
const KEY = 'prefs:sidebarCollapsed';

function read(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export const sidebarCollapsed = ref<boolean>(read());

function apply(collapsed: boolean) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'expanded';
  }
}

apply(sidebarCollapsed.value);
watch(sidebarCollapsed, (collapsed) => {
  apply(collapsed);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, collapsed ? '1' : '0');
  } catch {
    // storage unavailable: the choice still applies for this visit
  }
});

export function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
}
