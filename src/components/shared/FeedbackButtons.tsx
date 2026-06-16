import { useState } from "react";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

interface Props {
  postId: string;
}

export const FeedbackButtons = ({ postId }: Props) => {
  const [voted, setVoted] = useState<"up" | "down" | null>(null);
  const updatePost = useAppStore((s) => s.updatePost);

  const handle = (type: "up" | "down") => {
    setVoted(type);
    updatePost(postId, {
      reasoning:
        type === "up"
          ? "User confirmed this classification."
          : "User flagged this classification for human review.",
    });
  };

  return (
    <div style={{ display: "flex", gap: 4, marginLeft: "auto" }}>
      <button
        onClick={() => handle("up")}
        title="Correct classification"
        style={{
          background: "none",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-sm)",
          padding: 2,
          cursor: "pointer",
          color: voted === "up" ? "var(--color-low)" : "var(--color-text-muted)",
        }}
      >
        <ThumbsUp size={12} />
      </button>
      <button
        onClick={() => handle("down")}
        title="Incorrect classification"
        style={{
          background: "none",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-sm)",
          padding: 2,
          cursor: "pointer",
          color: voted === "down" ? "var(--color-critical)" : "var(--color-text-muted)",
        }}
      >
        <ThumbsDown size={12} />
      </button>
    </div>
  );
};
