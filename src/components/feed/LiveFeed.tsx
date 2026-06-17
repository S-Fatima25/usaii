import { useEffect, useRef } from "react";
import { PostCard } from "./PostCard";
import { usePosts } from "@/hooks/usePosts";
import { Activity } from "lucide-react";

export const LiveFeed = () => {
  const { sorted, count } = usePosts();
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wasNearBottom = useRef(true);

  useEffect(() => {
    if (wasNearBottom.current && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [sorted.length]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    wasNearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "var(--space-4)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={16} color="var(--color-accent)" />
          <span style={{ fontSize: 14, fontWeight: 600 }}>Live Feed</span>
        </div>
        <span style={{ fontSize: 11, color: "var(--color-text-muted)", fontFamily: "var(--font-display)" }}>
          {count} shown
        </span>
      </div>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "var(--space-4)",
        }}
      >
        {sorted.length === 0 ? (
          <div
            style={{
              padding: "var(--space-4)",
              border: "1px dashed var(--color-border)",
              borderRadius: "var(--radius-md)",
              color: "var(--color-text-muted)",
              fontSize: 12,
              textAlign: "center",
            }}
          >
            No posts match the active filters.
          </div>
        ) : (
          sorted.map((post, idx) => (
            <PostCard key={post.id} post={post} isNew={idx === 0} />
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
