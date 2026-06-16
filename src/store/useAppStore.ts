import { create } from "zustand";
import type { Post, FilterState } from "@/types";

interface AppState {
  posts: Post[];
  selectedPostId: string | null;
  filters: FilterState;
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
  resetFilters: () => void;
  toggleUi: (key: keyof AppState["ui"]) => void;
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
  resetFilters: () => set({ filters: initialFilters }),
  toggleUi: (key) =>
    set((state) => ({
      ui: { ...state.ui, [key]: !state.ui[key] },
    })),
}));
