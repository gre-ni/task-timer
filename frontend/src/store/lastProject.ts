import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LastProjectState {
  id: number | null;
  setLast: (id: number | null) => void;
}

/**
 * The last project a timer was started on.
 *
 * The `recent` sort orders by creation date, which is not the same thing —
 * the project you last worked on is almost never the one you last created.
 * The "start again" shortcut wants the former, and only the client knows it.
 */
export const useLastProject = create<LastProjectState>()(
  persist(
    (set) => ({
      id: null,
      setLast: (id) => set({ id }),
    }),
    { name: "last-project" }
  )
);
