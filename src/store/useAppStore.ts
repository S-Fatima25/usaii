import { create } from "zustand";
import type { Post, FilterState, Classification } from "@/types";

export interface MapProgram {
  id: number;
  name: string;
  organization: string;
  location: string;
  lat: number;
  lng: number;
  source_platform: string;
  description: string;
  how_to_access: string;
  contact: string;
  isNew?: boolean;
}

interface AppState {
  posts: Post[];
  selectedPostId: string | null;
  filters: FilterState;
  programs: MapProgram[];
  newProgramIds: Set<number>;
  ui: {
    showMap: boolean;
    showFilter: boolean;
    darkMode: boolean;
  };
  setPosts: (posts: Post[]) => void;
  addPost: (post: Post) => void;
  updatePost: (id: string, patch: Partial<Post>) => void;
  selectPost: (id: string | null) => void;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  toggleClassificationFilter: (classification: Classification) => void;
  resetFilters: () => void;
  toggleUi: (key: keyof AppState["ui"]) => void;
  addProgram: (p: MapProgram) => void;
  setPrograms: (programs: MapProgram[]) => void;
  clearNewFlags: () => void;
}

const initialFilters: FilterState = {
  query: "",
  platforms: [],
  classifications: [],
  urgency: [],
  dateRange: "7d",
  resolved: "unresolved",
};

export const useAppStore = create<AppState>((set) => ({
  posts: [],
  selectedPostId: null,
  filters: initialFilters,
  programs: [],
  newProgramIds: new Set(),
  ui: {
    showMap: false,
    showFilter: false,
    darkMode: true,
  },
  setPosts: (posts) => set({ posts }),
  addPost: (post) =>
    set((state) => ({
      posts: [post, ...state.posts].slice(0, 500),
    })),
  updatePost: (id, patch) =>
    set((state) => ({
      posts: state.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })),
  selectPost: (id) => set({ selectedPostId: id }),
  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    })),
  toggleClassificationFilter: (classification) =>
    set((state) => {
      const classifications = state.filters.classifications.includes(classification)
        ? state.filters.classifications.filter((item) => item !== classification)
        : [...state.filters.classifications, classification];

      return {
        filters: {
          ...state.filters,
          classifications,
        },
      };
    }),
  resetFilters: () => set({ filters: initialFilters }),
  toggleUi: (key) =>
    set((state) => ({
      ui: { ...state.ui, [key]: !state.ui[key] },
    })),
  addProgram: (p) =>
    set((state) => ({
      programs: [p, ...state.programs].slice(0, 200),
      newProgramIds: new Set([...state.newProgramIds, p.id]),
    })),
  setPrograms: (programs) => set({ programs }),
  clearNewFlags: () => set({ newProgramIds: new Set() }),
}));
