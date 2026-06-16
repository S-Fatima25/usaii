import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import { computeAnalytics } from "@/lib/utils";

export const useAnalytics = () => {
  const posts = useAppStore((s) => s.posts);
  return useMemo(() => {
    const base = computeAnalytics(posts);
    return {
      ...base,
      totalChange: 12,
      requestChange: 8,
      timeline: [
        { label: "00:00", requests: 2, offers: 1, informational: 3 },
        { label: "04:00", requests: 5, offers: 2, informational: 2 },
        { label: "08:00", requests: 12, offers: 4, informational: 5 },
        { label: "12:00", requests: 9, offers: 6, informational: 4 },
        { label: "16:00", requests: 15, offers: 3, informational: 6 },
        { label: "20:00", requests: 8, offers: 5, informational: 3 },
      ],
    };
  }, [posts]);
};
