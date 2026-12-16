import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_ACCENT, isAccentId, type AccentId } from './accents';

export type ThemeModeSetting = 'system' | 'light' | 'dark';

interface ThemeState {
  mode: ThemeModeSetting;
  accent: AccentId;
  /**
   * False until `persist`'s AsyncStorage rehydration has run. The native
   * bootsplash is fixed dark (it can't read this store), so the JS splash
   * renders dark by default and only switches once this flips true — see
   * `ThemeProvider`. Excluded from `partialize` below, so it's never itself
   * persisted/resurrected — every fresh JS instance starts at `false`.
   */
  hydrated: boolean;
  setHydrated: () => void;
  setMode: (mode: ThemeModeSetting) => void;
  setAccent: (accent: AccentId) => void;
  /** The Appearance sheet's quick toggle — cycles Light ⇄ Dark, same as the web's moon icon. Long-press opens the full sheet for System. */
  toggleLightDark: () => void;
}

/**
 * Persisted locally only — Step 0 confirmed the web's own theme/accent choice
 * is `localStorage`-only (no server-side user-settings endpoint exists for
 * either), so there is nothing to sync after login. Same AsyncStorage +
 * zustand/persist pattern already used by `support/store/seenQueriesStore.ts`
 * and the Production app's `useAccentStore`.
 */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      // Midnight Violet (2026-12-16): dark is the app's look; the lavender light theme stays one tap away.
      mode: 'dark',
      accent: DEFAULT_ACCENT,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      setMode: (mode) => set({ mode }),
      setAccent: (accent) => set({ accent: isAccentId(accent) ? accent : DEFAULT_ACCENT }),
      toggleLightDark: () => {
        const current = get().mode;
        set({ mode: current === 'dark' ? 'light' : 'dark' });
      },
    }),
    {
      name: 'mountainbakes.theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ mode: state.mode, accent: state.accent }),
      // v1 (2026 redesign): installs still on the old untouched default ('system', which
      // resolved to dark on most phones) move to the new light look once. An explicit
      // 'dark' or 'light' choice is kept.
      // v2 (Midnight Violet, 2026-12-16): everyone starts on the new dark theme once, the same
      // reset the web made. v1 forced nearly every install to 'light', so a saved 'light' can't be
      // told apart from a real choice; anyone who wants light switches back and it sticks.
      version: 2,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as { mode?: ThemeModeSetting; accent?: AccentId };
        if (version < 2) state.mode = 'dark';
        return state as ThemeState;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
