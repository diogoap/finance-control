import { computed, ref, type ComputedRef, type Ref } from 'vue';

// Account icon keys and colours ("car", "#047857") aren't text the user sees.
const IGNORED_KEYS = new Set(['icon', 'color']);

function rowMatches(row: unknown, term: string): boolean {
  if (row == null) return false;
  if (typeof row === 'string') return row.toLowerCase().includes(term);
  if (typeof row === 'number' || typeof row === 'bigint') return String(row).toLowerCase().includes(term);
  if (typeof row === 'boolean') return false;
  if (Array.isArray(row)) return row.some((item) => rowMatches(item, term));
  if (typeof row === 'object') {
    return Object.entries(row as Record<string, unknown>).some(
      ([key, value]) => !IGNORED_KEYS.has(key) && rowMatches(value, term),
    );
  }
  return false;
}

export function useSearchFilter<T>(rows: Ref<T[]>): {
  searchTerm: Ref<string>;
  filteredRows: ComputedRef<T[]>;
} {
  const searchTerm = ref('');

  const filteredRows = computed(() => {
    const term = searchTerm.value.trim().toLowerCase();
    if (!term) return rows.value;
    return rows.value.filter((row) => rowMatches(row, term));
  });

  return { searchTerm, filteredRows };
}
