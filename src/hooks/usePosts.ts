import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import { filterPosts, scorePriority } from "@/lib/utils";
import type { Post } from "@/types";

export const usePosts = () => {
  const posts = useAppStore((s) => s.posts);
  const filters = useAppStore((s) => s.filters);

  const filtered = useMemo(() => filterPosts(posts, filters), [posts, filters]);

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => scorePriority(b) - scorePriority(a)),
    [filtered]
  );

  return { posts, filtered, sorted, count: filtered.length };
};

export const useSelectedPost = (): Post | null => {
  const posts = useAppStore((s) => s.posts);
  const selectedId = useAppStore((s) => s.selectedPostId);
  return posts.find((p) => p.id === selectedId) || null;
};
