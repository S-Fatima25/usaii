import { ReliefMap } from "@/components/map/ReliefMap";
import { useAppStore } from "@/store/useAppStore";
import { useSelectedPost } from "@/hooks/usePosts";
import { PostDetail } from "./PostDetail";

export const MapView = () => {
  const selectPost = useAppStore((s) => s.selectPost);
  const selectedPost = useSelectedPost();

  return (
    <div style={{ display: "flex", height: "calc(100vh - 64px)" }}>
      <div style={{ flex: 1, padding: "var(--space-4)", minWidth: 0 }}>
        <div
          style={{
            height: "100%",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            border: "1px solid var(--color-border)",
          }}
        >
          <ReliefMap selectedPostId={selectedPost?.id} onSelectPost={selectPost} />
        </div>
      </div>
      {selectedPost && (
        <div
          style={{
            width: 420,
            borderLeft: "1px solid var(--color-border)",
            overflowY: "auto",
            background: "var(--color-bg)",
          }}
        >
          <PostDetail inline />
        </div>
      )}
    </div>
  );
};
