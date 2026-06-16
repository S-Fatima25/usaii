import { useAppStore } from "@/store/useAppStore";
import { keywordLexicon } from "@/data/fixtures";
import { useState } from "react";
import { Save, RotateCcw } from "lucide-react";

export const Settings = () => {
  const posts = useAppStore((s) => s.posts);
  const [threshold, setThreshold] = useState(3);
  const [lexicon, setLexicon] = useState(JSON.stringify(keywordLexicon, null, 2));

  return (
    <div style={{ padding: "var(--space-4)", maxWidth: 900 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Settings & configuration</h1>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: "var(--space-6)" }}>
        Manage keyword lexicon, alert thresholds, and data retention.
      </p>

      <Section title="Alert thresholds">
        <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 8 }}>
          Minimum urgency to trigger Slack / email notification: <strong>U{threshold}</strong>
        </label>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          style={{ width: "100%", accentColor: "var(--color-accent)" }}
        />
      </Section>

      <Section title="Keyword lexicon editor">
        <textarea
          value={lexicon}
          onChange={(e) => setLexicon(e.target.value)}
          rows={18}
          style={{
            width: "100%",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            padding: "var(--space-3)",
            color: "var(--color-text-primary)",
            fontFamily: "var(--font-data)",
            fontSize: 12,
            resize: "vertical",
          }}
        />
        <div style={{ display: "flex", gap: "var(--space-3)", marginTop: 12 }}>
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-accent)",
              background: "var(--color-accent-dim)",
              color: "var(--color-accent)",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            <Save size={14} />
            Save lexicon
          </button>
          <button
            onClick={() => setLexicon(JSON.stringify(keywordLexicon, null, 2))}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface)",
              color: "var(--color-text-secondary)",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </Section>

      <Section title="Data retention">
        <div style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.6 }}>
          Posts are anonymized after 30 days. Currently storing{" "}
          <strong style={{ color: "var(--color-text-primary)" }}>{posts.length}</strong> posts in local
          state. In production, PostgreSQL + Celery workers manage retention.
        </div>
      </Section>

      <Section title="API keys">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <KeyField label="Anthropic API key" value="sk-ant-••••••••" />
          <KeyField label="Twitter/X bearer token" value="AAAA••••••••" />
          <KeyField label="Reddit client secret" value="••••••••" />
        </div>
      </Section>
    </div>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div
    style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--space-4)",
      marginBottom: "var(--space-4)",
    }}
  >
    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);

const KeyField = ({ label, value }: { label: string; value: string }) => (
  <div>
    <label style={{ fontSize: 11, color: "var(--color-text-muted)", display: "block", marginBottom: 4 }}>
      {label}
    </label>
    <input
      type="password"
      defaultValue={value}
      style={{
        width: "100%",
        background: "var(--color-surface-2)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-sm)",
        padding: "8px 10px",
        color: "var(--color-text-primary)",
        fontSize: 12,
      }}
    />
  </div>
);
