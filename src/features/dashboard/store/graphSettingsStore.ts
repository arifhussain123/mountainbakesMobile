import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_GRAPH, readSettings, withSpan, type GraphSettings } from '../graphModel';

interface GraphSettingsState {
  settings: GraphSettings;
  setSettings: (next: GraphSettings) => void;
}

/** How this phone draws the dashboard graph. The app opens on today again; the look is remembered. */
export const useGraphSettingsStore = create<GraphSettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_GRAPH,
      setSettings: (settings) => set({ settings }),
    }),
    {
      name: 'mountainbakes.dashboardGraph',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ settings: state.settings }),
      // Whatever an older build saved is checked field by field.
      merge: (saved, current) => ({
        ...current,
        settings: withSpan(readSettings(JSON.stringify((saved as Partial<GraphSettingsState> | undefined)?.settings ?? null)), 'daily'),
      }),
    },
  ),
);
