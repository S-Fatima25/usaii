import type { Post } from "@/types";
import { CreditCard, MapPin, Phone, ArrowRight } from "lucide-react";

interface Props {
  post: Post;
}

export const BenefitsPanel = ({ post }: Props) => {
  const benefits = post.benefits;

  if (!benefits) {
    return (
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--space-4)",
          color: "var(--color-text-muted)",
          fontSize: 12,
        }}
      >
        No benefits navigation generated for this classification.
      </div>
    );
  }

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
        <CreditCard size={16} color="var(--color-accent)" />
        <span style={{ fontSize: 13, fontWeight: 600 }}>Benefits Navigator</span>
      </div>

      <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 16 }}>
        {benefits.plain_language_summary}
      </p>

      <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 8 }}>Eligible programs</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        {benefits.eligible_programs.map((program) => (
          <div
            key={program.name}
            style={{
              background: "var(--color-surface-2)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-3)",
              border: "1px solid var(--color-border)",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-primary)", marginBottom: 2 }}>
              {program.name}
            </div>
            <div style={{ fontSize: 10, color: "var(--color-accent)", marginBottom: 6 }}>{program.organization}</div>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 6 }}>
              {program.description}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--color-text-muted)" }}>
              <ArrowRight size={10} />
              {program.how_to_access}
            </div>
            {program.contact && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 6,
                  fontSize: 11,
                  color: "var(--color-low)",
                }}
              >
                <Phone size={10} />
                {program.contact}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--color-text-muted)" }}>
        <MapPin size={12} />
        Location: {post.location_mentioned}
      </div>
    </div>
  );
};
