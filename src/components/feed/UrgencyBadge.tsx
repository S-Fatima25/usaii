import type { UrgencyLevel } from "@/types";
import { urgencyColor } from "@/lib/utils";

interface Props {
  level: UrgencyLevel;
}

export const UrgencyBadge = ({ level }: Props) => {
  const color = urgencyColor(level);
  return (
    <span
      style={{
        background: `${color}1A`,
        color,
        border: `1px solid ${color}33`,
        borderRadius: "var(--radius-sm)",
        padding: "2px 8px",
        fontSize: 11,
        fontFamily: "var(--font-display)",
        fontWeight: 600,
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 6px ${color}`,
        }}
      />
      U{level}
    </span>
  );
};
