import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ClassificationBadge } from "./ClassificationBadge";
import { UrgencyBadge } from "./UrgencyBadge";
import { ExplainabilityDrawer } from "../shared/ExplainabilityDrawer";
import { FeedbackButtons } from "../shared/FeedbackButtons";
import { PlatformIcon } from "../shared/PlatformIcon";
import { ConfidenceBar } from "../shared/ConfidenceBar";
import { highlightKeywords, urgencyColor } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { Post } from "@/types";

interface Props {
  post: Post;
  isNew?: boolean;
}

export const PostCard = ({ post, isNew }: Props) => {
  const [showDrawer, setShowDrawer] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const selectPost = useAppStore((s) => s.selectPost);
  const selectedId = useAppStore((s) => s.selectedPostId);
  const isSelected = selectedId === post.id;

  const displayText =
    showOriginal && post.translated_text ? post.text : post.translated_text || post.text;

  return (
    <motion.div
      initial={isNew ? { opacity: 0, x: -20, borderColor: "var(--color-accent)" } : false}
      animate={{ opacity: 1, x: 0, borderColor: "var(--color-border)" }}
      transition={{ duration: 0.4 }}
      onClick={() => selectPost(post.id)}
      style={{
        background: isSelected ? "var(--color-surface-2)" : "var(--color-surface)",
        border: `1px solid ${isSelected ? "var(--color-accent)" : "var(--color-border)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-4)",
        marginBottom: "var(--space-3)",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: urgencyColor(post.urgency),
          borderRadius: "var(--radius-lg) 0 0 var(--radius-lg)",
        }}
      />

      <div style={{ paddingLeft: "var(--space-4)", position: "relative" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            marginBottom: "var(--space-3)",
          }}
        >
          <PlatformIcon platform={post.platform} />
          <span
            style={{
              color: "var(--color-text-secondary)",
              fontSize: 12,
              fontFamily: "var(--font-display)",
            }}
          >
            {new Date(post.timestamp).toLocaleTimeString()}
          </span>
          {post.original_language !== "en" && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                setShowOriginal((v) => !v);
              }}
              style={{
                fontSize: 11,
                color: "var(--color-accent)",
                background: "var(--color-accent-dim)",
                padding: "2px 6px",
                borderRadius: 3,
                cursor: "pointer",
              }}
            >
              {post.original_language.toUpperCase()} → EN
            </span>
          )}
          <div style={{ marginLeft: "auto", display: "flex", gap: "var(--space-2)" }}>
            <UrgencyBadge level={post.urgency} />
            <ClassificationBadge type={post.classification} />
          </div>
        </div>

        <p
          style={{
            fontFamily: "var(--font-data)",
            fontSize: 13,
            lineHeight: 1.6,
            color: "var(--color-text-primary)",
            marginBottom: "var(--space-3)",
          }}
          dangerouslySetInnerHTML={{ __html: highlightKeywords(displayText, post.keywords_matched) }}
        />

        {post.needs_identified.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--space-1)",
              marginBottom: "var(--space-3)",
            }}
          >
            {post.needs_identified.map((need) => (
              <span
                key={need}
                style={{
                  fontSize: 11,
                  padding: "2px 8px",
                  background: "rgba(255,59,71,0.1)",
                  color: "#FF3B47",
                  borderRadius: 3,
                  border: "1px solid rgba(255,59,71,0.2)",
                }}
              >
                {need}
              </span>
            ))}
          </div>
        )}

        {post.classification === "RELIEF_REQUEST" && (
          <div
            style={{
              background: "rgba(59,139,255,0.08)",
              border: "1px solid rgba(59,139,255,0.2)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-2) var(--space-3)",
              marginBottom: "var(--space-3)",
              fontSize: 12,
              color: "#3B8BFF",
            }}
          >
            <strong>Recommended action:</strong> {post.recommended_action}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
          <ConfidenceBar value={post.confidence} />
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDrawer((v) => !v);
            }}
            style={{
              fontSize: 11,
              color: "var(--color-text-secondary)",
              background: "none",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-sm)",
              padding: "3px 8px",
              cursor: "pointer",
            }}
          >
            Why flagged?
          </button>
          <a
            href={post.platform_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ fontSize: 11, color: "var(--color-text-muted)", marginLeft: "auto" }}
          >
            View original ↗
          </a>
          <div onClick={(e) => e.stopPropagation()}>
            <FeedbackButtons postId={post.id} />
          </div>
        </div>

        <AnimatePresence>
          {showDrawer && (
            <ExplainabilityDrawer
              reasoning={post.reasoning}
              confidence={post.confidence}
              sentimentScore={post.sentiment_score}
              sentimentLabel={post.sentiment_label}
              keywordsMatched={post.keywords_matched}
              onClose={() => setShowDrawer(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
