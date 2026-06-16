import type { Post } from "@/types";
import { ListChecks } from "lucide-react";

interface Props {
  post: Post;
}

export const NextStepsCard = ({ post }: Props) => {
  const steps = post.benefits?.immediate_next_steps || [
    "Verify location and need with a local focal point.",
    "Cross-check against active distribution schedules.",
    "Document case for coordination meeting.",
  ];

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-4)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <ListChecks size={16} color="var(--color-low)" />
        <span style={{ fontSize: 13, fontWeight: 600 }}>Immediate next steps</span>
      </div>
      <ol style={{ margin: 0, paddingLeft: 18, color: "var(--color-text-secondary)", fontSize: 12 }}>
        {steps.map((step, idx) => (
          <li key={idx} style={{ marginBottom: 8, lineHeight: 1.5 }}>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
};
