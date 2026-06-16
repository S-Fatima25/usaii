import type { Classification, UrgencyLevel, Platform, Post } from "@/types";

export const urgencyColor = (level: UrgencyLevel | number) => {
  const colors: Record<number, string> = {
    1: "var(--color-info)",
    2: "var(--color-low)",
    3: "var(--color-medium)",
    4: "var(--color-high)",
    5: "var(--color-critical)",
  };
  return colors[level] || "var(--color-text-muted)";
};

export const classificationColor = (type: Classification) => {
  const colors: Record<Classification, string> = {
    RELIEF_REQUEST: "var(--color-request)",
    RELIEF_OFFER: "var(--color-offer)",
    INFORMATIONAL: "var(--color-informational)",
    NOISE: "var(--color-noise)",
  };
  return colors[type];
};

export const classificationLabel = (type: Classification) =>
  type.replace("_", " ").toUpperCase();

export const platformIconName = (platform: Platform) => {
  switch (platform) {
    case "Twitter/X":
      return "twitter";
    case "Facebook":
      return "facebook";
    case "Reddit":
      return "message-square";
    case "RSS":
      return "rss";
    case "Manual":
      return "link";
    default:
      return "globe";
  }
};

export const highlightKeywords = (
  text: string,
  keywords: { word: string; tier: number }[]
) => {
  if (!keywords.length) return text;
  const tierColors: Record<number, string> = {
    1: "var(--color-critical)",
    2: "var(--color-high)",
    3: "var(--color-medium)",
  };
  let result = text;
  keywords.forEach(({ word, tier }) => {
    const color = tierColors[tier] || "var(--color-medium)";
    try {
      const re = new RegExp(`\\b(${escapeRegExp(word)})\\b`, "gi");
      result = result.replace(
        re,
        `<mark style="background:${color}22;color:${color};border-radius:2px;padding:0 2px;font-weight:500">$1</mark>`
      );
    } catch {
      // ignore invalid regex
    }
  });
  return result;
};

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const scorePriority = (post: Post) => {
  let score = post.urgency * 10;
  if (post.classification === "RELIEF_REQUEST") score += 50;
  if (post.classification === "RELIEF_OFFER") score += 20;
  if (post.confidence > 0.9) score += 10;
  return score;
};

export const filterPosts = (
  posts: Post[],
  filters: {
    query: string;
    platforms: Platform[];
    classifications: Classification[];
    urgency: UrgencyLevel[];
    dateRange: "24h" | "7d" | "30d" | "all";
    resolved: "all" | "resolved" | "unresolved";
  }
) => {
  const now = new Date().getTime();
  const rangeMs =
    filters.dateRange === "24h"
      ? 24 * 60 * 60 * 1000
      : filters.dateRange === "7d"
      ? 7 * 24 * 60 * 60 * 1000
      : filters.dateRange === "30d"
      ? 30 * 24 * 60 * 60 * 1000
      : Infinity;

  return posts.filter((post) => {
    const textMatch =
      !filters.query ||
      post.text.toLowerCase().includes(filters.query.toLowerCase()) ||
      (post.translated_text || "").toLowerCase().includes(filters.query.toLowerCase()) ||
      post.location_mentioned.toLowerCase().includes(filters.query.toLowerCase());

    const platformMatch =
      filters.platforms.length === 0 || filters.platforms.includes(post.platform);
    const classMatch =
      filters.classifications.length === 0 ||
      filters.classifications.includes(post.classification);
    const urgencyMatch =
      filters.urgency.length === 0 || filters.urgency.includes(post.urgency);
    const dateMatch = now - new Date(post.timestamp).getTime() <= rangeMs;
    const resolvedMatch =
      filters.resolved === "all" ||
      (filters.resolved === "resolved" ? post.resolved : !post.resolved);

    return (
      textMatch &&
      platformMatch &&
      classMatch &&
      urgencyMatch &&
      dateMatch &&
      resolvedMatch
    );
  });
};

export const computeAnalytics = (posts: Post[]): {
  classificationCounts: Record<Classification, number>;
  urgencyDistribution: Record<UrgencyLevel, number>;
  platformCounts: Record<Platform, number>;
  topKeywords: { word: string; count: number }[];
  totalPosts: number;
  requests24h: number;
  avgUrgency: number;
  avgConfidence: number;
} => {
  const classificationCounts: Record<Classification, number> = {
    RELIEF_REQUEST: 0,
    RELIEF_OFFER: 0,
    INFORMATIONAL: 0,
    NOISE: 0,
  };
  const urgencyDistribution: Record<UrgencyLevel, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  const platformCounts: Record<Platform, number> = {
    "Twitter/X": 0,
    Facebook: 0,
    Reddit: 0,
    RSS: 0,
    Manual: 0,
  };
  const keywordMap: Record<string, number> = {};

  const now = new Date().getTime();
  const dayAgo = now - 24 * 60 * 60 * 1000;
  let totalUrgency = 0;
  let totalConfidence = 0;
  let requests24h = 0;

  posts.forEach((post) => {
    classificationCounts[post.classification] += 1;
    urgencyDistribution[post.urgency] += 1;
    platformCounts[post.platform] += 1;
    totalUrgency += post.urgency;
    totalConfidence += post.confidence;
    if (post.classification === "RELIEF_REQUEST" && new Date(post.timestamp).getTime() > dayAgo) {
      requests24h += 1;
    }
    post.keywords_matched.forEach(({ word }) => {
      keywordMap[word] = (keywordMap[word] || 0) + 1;
    });
  });

  const topKeywords = Object.entries(keywordMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  return {
    classificationCounts,
    urgencyDistribution,
    platformCounts,
    topKeywords,
    totalPosts: posts.length,
    requests24h,
    avgUrgency: posts.length ? totalUrgency / posts.length : 0,
    avgConfidence: posts.length ? totalConfidence / posts.length : 0,
  };
};
