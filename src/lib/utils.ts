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

// East Africa city/region → [lat, lng] geocoding lookup
const GEOCODE_MAP: Record<string, [number, number]> = {
  nairobi: [-1.2921, 36.8219], "dar es salaam": [-6.7924, 39.2083], kampala: [0.3476, 32.5825],
  kigali: [-1.9441, 30.0619], arusha: [-3.3869, 36.6830], mombasa: [-4.0387, 39.6696],
  mogadishu: [2.0469, 45.3182], "addis ababa": [9.0222, 38.7468], lusaka: [-15.3875, 28.3228],
  harare: [-17.8252, 31.0335], khartoum: [15.5007, 32.5599], maputo: [-25.9692, 32.5732],
  juba: [4.8517, 31.5825], kisumu: [-0.1022, 34.7617], nakuru: [-0.3031, 36.0800],
  dodoma: [-6.1630, 35.7516], bujumbura: [-3.3818, 29.3622], goma: [-1.6741, 29.2345],
  zanzibar: [-6.1636, 39.2017], kisangani: [0.5182, 25.1967], mbeya: [-8.9066, 33.4624],
  malindi: [-3.2171, 40.1189], lamu: [-2.2692, 40.9006], eldoret: [0.5204, 35.2699],
  kakuma: [3.7128, 34.5746], dadaab: [0.0324, 40.3115], garissa: [-0.4462, 39.6460],
  lodwar: [3.1190, 35.5969], mandera: [3.9364, 41.8564], wau: [7.7009, 27.9913],
  malakal: [9.5363, 31.6602], bor: [6.2295, 31.5614], yambio: [4.5702, 28.4000],
  torit: [4.4110, 32.5680], arua: [3.0200, 30.9110], gulu: [2.7746, 32.2980],
  mbale: [1.0795, 34.1755], jinja: [0.4240, 33.2040], morogoro: [-6.8248, 37.6598],
  tabora: [-5.0190, 32.8197], mwanza: [-2.5167, 32.9000], tanga: [-5.0700, 39.1000],
};

export function geocodeProgramLocation(location: string): [number, number] {
  const q = location.toLowerCase().trim();
  if (GEOCODE_MAP[q]) return GEOCODE_MAP[q];
  for (const [key, coords] of Object.entries(GEOCODE_MAP)) {
    if (q.includes(key) || key.includes(q)) return coords;
  }
  return [3.5 + Math.random() * 4 - 2, 38.0 + Math.random() * 8 - 4];
}
