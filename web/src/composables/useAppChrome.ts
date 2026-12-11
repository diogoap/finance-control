import { ref } from 'vue';
import { useRouter } from 'vue-router';

// Shared state for app-level chrome (sidebar, bottom nav) so both can open the
// same Settings dialog and sign-out flow.
const settingsVisible = ref(false);

export function useAppChrome() {
  const router = useRouter();

  return {
    settingsVisible,
    openSettings() {
      settingsVisible.value = true;
    },
    closeSettings() {
      settingsVisible.value = false;
    },
    signOut(allSessions: boolean) {
      router.push({ name: 'logoff', query: { all: String(allSessions) } });
    },
  };
}
