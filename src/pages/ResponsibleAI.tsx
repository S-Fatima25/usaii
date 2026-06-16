import { ShieldAlert, Scale, UserCheck, Eye, Trash2 } from "lucide-react";

export const ResponsibleAI = () => {
  return (
    <div style={{ padding: "var(--space-4)", maxWidth: 900 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Responsible AI</h1>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: "var(--space-6)" }}>
        ReliefRadar is designed to augment — not replace — human aid coordinators.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
        <Card
          icon={<ShieldAlert size={20} color="var(--color-accent)" />}
          title="Confidence-first design"
          body="Every classification displays a confidence score. Low-confidence predictions are deprioritized and flagged for review."
        />
        <Card
          icon={<Scale size={20} color="var(--color-informational)" />}
          title="Bias disclaimer"
          body="Models trained on social-media text may underperform for low-resource dialects or minority languages. Outputs are advisory."
        />
        <Card
          icon={<UserCheck size={20} color="var(--color-low)" />}
          title="Human-in-the-loop"
          body="No automated action is taken. ReliefRadar suggests next steps; trained coordinators verify and approve every response."
        />
        <Card
          icon={<Eye size={20} color="var(--color-high)" />}
          title="Explainability"
          body="Every post includes a 'Why flagged?' drawer showing AI reasoning, sentiment, and matched keywords."
        />
        <Card
          icon={<Trash2 size={20} color="var(--color-critical)" />}
          title="Data privacy"
          body="Posts are anonymized after 30 days. @mentions are stripped at ingestion and original handles are never stored."
        />
      </div>

      <div
        style={{
          marginTop: "var(--space-6)",
          background: "rgba(255,59,71,0.06)",
          border: "1px solid rgba(255,59,71,0.2)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--space-4)",
          fontSize: 12,
          color: "var(--color-text-secondary)",
          lineHeight: 1.7,
        }}
      >
        <strong style={{ color: "var(--color-text-primary)" }}>Important:</strong> Social media is
        noisy. ReliefRadar reduces triage friction, but false positives and negatives are possible.
        Always verify signals through local partners and official assessment mechanisms before
        committing resources.
      </div>
    </div>
  );
};

const Card = ({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) => (
  <div
    style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--space-4)",
      display: "flex",
      flexDirection: "column",
      gap: 10,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {icon}
      <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
    </div>
    <p style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.6, margin: 0 }}>{body}</p>
  </div>
);
