import { useSelectedPost } from "@/hooks/usePosts";
import { useAppStore } from "@/store/useAppStore";
import { PlatformIcon } from "@/components/shared/PlatformIcon";
import { ClassificationBadge } from "@/components/feed/ClassificationBadge";
import { UrgencyBadge } from "@/components/feed/UrgencyBadge";
import { ConfidenceBar } from "@/components/shared/ConfidenceBar";
import { BenefitsPanel } from "@/components/navigator/BenefitsPanel";
import { NextStepsCard } from "@/components/navigator/NextStepsCard";
import { FeedbackButtons } from "@/components/shared/FeedbackButtons";
import { highlightKeywords, urgencyColor } from "@/lib/utils";
import {
  X,
  CheckCircle,
  Users,
  Copy,
  Calendar,
  MapPin,
  MessageSquare,
} from "lucide-react";

interface Props {
  inline?: boolean;
}

export const PostDetail = ({ inline }: Props) => {
  const post = useSelectedPost();
  const updatePost = useAppStore((s) => s.updatePost);
  const selectPost = useAppStore((s) => s.selectPost);

  if (!post) {
    return (
      <div
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-text-muted)",
          fontSize: 13,
        }}
      >
        Select a post from the feed to view details.
      </div>
    );
  }

  const displayText = post.translated_text || post.text;

  return (
    <div style={{ padding: "var(--space-4)", position: "relative" }}>
      {inline && (
        <button
          onClick={() => selectPost(null)}
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            background: "none",
            border: "none",
            color: "var(--color-text-muted)",
            cursor: "pointer",
          }}
        >
          <X size={16} />
        </button>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          marginBottom: "var(--space-4)",
        }}
      >
        <PlatformIcon platform={post.platform} size={20} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{post.platform}</div>
          <div style={{ fontSize: 11, color: "var(--color-text-muted)", fontFamily: "var(--font-display)" }}>
            {post.id}
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: "var(--space-2)" }}>
          <UrgencyBadge level={post.urgency} />
          <ClassificationBadge type={post.classification} />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "var(--space-3)",
          marginBottom: "var(--space-4)",
        }}
      >
        <Meta icon={<Calendar size={12} />} label="Time" value={new Date(post.timestamp).toLocaleString()} />
        <Meta icon={<MapPin size={12} />} label="Location" value={post.location_mentioned} />
        <Meta icon={<MessageSquare size={12} />} label="Language" value={post.original_language.toUpperCase()} />
      </div>

      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          padding: "var(--space-4)",
          marginBottom: "var(--space-4)",
          borderLeft: `3px solid ${urgencyColor(post.urgency)}`,
        }}
      >
        <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 6 }}>Original / translated text</div>
        <p
          style={{
            fontFamily: "var(--font-data)",
            fontSize: 13,
            lineHeight: 1.7,
            color: "var(--color-text-primary)",
          }}
          dangerouslySetInnerHTML={{ __html: highlightKeywords(displayText, post.keywords_matched) }}
        />
        {post.translated_text && (
          <div style={{ marginTop: 8, fontSize: 11, color: "var(--color-accent)" }}>
            Translated from {post.original_language.toUpperCase()} by Helsinki-NLP opus-mt
          </div>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "var(--space-4)",
          marginBottom: "var(--space-4)",
        }}
      >
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            padding: "var(--space-3)",
          }}
        >
          <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 4 }}>Sentiment</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>
            {post.sentiment_label} ({post.sentiment_score.toFixed(2)})
          </div>
          <ConfidenceBar value={post.confidence} />
        </div>
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            padding: "var(--space-3)",
          }}
        >
          <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 4 }}>AI reasoning</div>
          <div style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.5 }}>{post.reasoning}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "var(--space-3)", marginBottom: "var(--space-4)" }}>
        <ActionButton
          icon={<Users size={14} />}
          label={post.assigned_team ? `Assigned: ${post.assigned_team}` : "Assign to team"}
          onClick={() => updatePost(post.id, { assigned_team: "Field Team Alpha" })}
        />
        <ActionButton
          icon={<CheckCircle size={14} />}
          label={post.resolved ? "Resolved" : "Mark resolved"}
          active={post.resolved}
          onClick={() => updatePost(post.id, { resolved: !post.resolved })}
        />
        <ActionButton
          icon={<Copy size={14} />}
          label="Copy summary"
          onClick={() => navigator.clipboard.writeText(`${post.classification} — ${post.location_mentioned}: ${displayText}`)}
        />
        <div style={{ marginLeft: "auto" }}>
          <FeedbackButtons postId={post.id} />
        </div>
      </div>

      {post.classification === "RELIEF_REQUEST" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
          <BenefitsPanel post={post} />
          <NextStepsCard post={post} />
        </div>
      )}
    </div>
  );
};

const Meta = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div
    style={{
      background: "var(--color-surface)",
      borderRadius: "var(--radius-md)",
      padding: "var(--space-2) var(--space-3)",
      border: "1px solid var(--color-border)",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "var(--color-text-muted)", marginBottom: 2 }}>
      {icon}
      {label}
    </div>
    <div style={{ fontSize: 12, color: "var(--color-text-primary)", fontWeight: 500 }}>{value}</div>
  </div>
);

const ActionButton = ({
  icon,
  label,
  onClick,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) => (
  <button
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "6px 12px",
      borderRadius: "var(--radius-md)",
      border: `1px solid ${active ? "var(--color-low)" : "var(--color-border)"}`,
      background: active ? "rgba(0,200,150,0.1)" : "var(--color-surface)",
      color: active ? "var(--color-low)" : "var(--color-text-secondary)",
      fontSize: 12,
      cursor: "pointer",
    }}
  >
    {icon}
    {label}
  </button>
);
