import type { Classification } from "@/types";
import { classificationColor, classificationLabel } from "@/lib/utils";

interface Props {
  type: Classification;
}

export const ClassificationBadge = ({ type }: Props) => {
  const color = classificationColor(type);
  return (
    <span
      style={{
        background: `${color}1A`,
        color,
        border: `1px solid ${color}33`,
        borderRadius: "var(--radius-sm)",
        padding: "2px 8px",
        fontSize: 10,
        fontFamily: "var(--font-display)",
        fontWeight: 600,
        letterSpacing: 0.5,
      }}
    >
      {classificationLabel(type)}
    </span>
  );
};
