import { LiveFeed } from "@/components/feed/LiveFeed";
import { StatsBar } from "@/components/analytics/StatsBar";
import { ClassificationDonut } from "@/components/analytics/ClassificationDonut";
import { UrgencyHistogram } from "@/components/analytics/UrgencyHistogram";
import { TrendingKeywords } from "@/components/analytics/TrendingKeywords";
import { ReliefMap } from "@/components/map/ReliefMap";
import { PostDetail } from "./PostDetail";
import { useAppStore } from "@/store/useAppStore";
import { useSelectedPost } from "@/hooks/usePosts";

export const Dashboard = () => {
  const showMap = useAppStore((s) => s.ui.showMap);
  const selectedPost = useSelectedPost();
  const selectPost = useAppStore((s) => s.selectPost);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 64px)" }}>
      <StatsBar />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div
          style={{
            width: 420,
            minWidth: 360,
            borderRight: "1px solid var(--color-border)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <LiveFeed />
        </div>

        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateRows: selectedPost ? "1fr 320px" : "1fr",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "var(--space-4)",
              padding: "var(--space-4)",
              overflowY: "auto",
            }}
          >
            {showMap ? (
              <div style={{ gridColumn: "1 / -1", height: "100%", minHeight: 320 }}>
                <ReliefMap selectedPostId={selectedPost?.id} onSelectPost={selectPost} />
              </div>
            ) : (
              <>
                <ClassificationDonut />
                <UrgencyHistogram />
                <TrendingKeywords />
                <RecentActivity />
              </>
            )}
          </div>

          {selectedPost && (
            <div
              style={{
                borderTop: "1px solid var(--color-border)",
                overflowY: "auto",
                background: "var(--color-bg)",
              }}
            >
              <PostDetail inline />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const RecentActivity = () => (
  <div
    style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--space-4)",
    }}
  >
    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Pipeline activity</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {[
        "Ingestion: 14 new posts / min",
        "Translation: 3 Swahili → English",
        "Claude classification: 8 batched",
        "Benefits matches: 4 generated",
      ].map((item, idx) => (
        <div
          key={idx}
          style={{
            fontSize: 12,
            color: "var(--color-text-secondary)",
            fontFamily: "var(--font-display)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--color-low)",
            }}
          />
          {item}
        </div>
      ))}
    </div>
  </div>
);
