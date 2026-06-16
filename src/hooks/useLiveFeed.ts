import { useEffect, useRef } from "react";
import { useAppStore } from "@/store/useAppStore";
import { samplePosts } from "@/data/fixtures";
import type { Post, Classification, UrgencyLevel, Platform } from "@/types";

const platforms: Platform[] = ["Twitter/X", "Facebook", "Reddit", "RSS", "Manual"];
const classifications: Classification[] = ["RELIEF_REQUEST", "RELIEF_OFFER", "INFORMATIONAL", "NOISE"];
const locations = [
  { name: "Turkana, Kenya", lat: 2.818, lng: 36.758 },
  { name: "Mandera, Kenya", lat: 3.937, lng: 41.857 },
  { name: "Wajir, Kenya", lat: 1.747, lng: 40.057 },
  { name: "Mogadishu, Somalia", lat: 2.046, lng: 45.318 },
  { name: "Borana, Ethiopia", lat: 4.75, lng: 38.08 },
  { name: "Lodwar, Kenya", lat: 3.117, lng: 36.783 },
];

const needsPool = ["food", "water", "infant formula", "grain", "medical support", "shelter", "cash"];
const keywordPool = [
  { word: "starving", tier: 1 },
  { word: "no food", tier: 1 },
  { word: "food shortage", tier: 2 },
  { word: "need food", tier: 2 },
  { word: "drought", tier: 3 },
  { word: "WFP", tier: 3 },
];

const generateSyntheticPost = (): Post => {
  const loc = locations[Math.floor(Math.random() * locations.length)];
  const classification =
    Math.random() > 0.7 ? "RELIEF_REQUEST" : classifications[Math.floor(Math.random() * classifications.length)];
  const urgency = (Math.floor(Math.random() * 5) + 1) as UrgencyLevel;
  const platform = platforms[Math.floor(Math.random() * platforms.length)];
  const text =
    classification === "RELIEF_REQUEST"
      ? `Urgent: families in ${loc.name} report ${urgency > 3 ? "starving" : "food shortage"}. Need aid now.`
      : `Update from ${loc.name}: ${classification.replace("_", " ").toLowerCase()} signal detected.`;

  return {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    original_language: "en",
    platform,
    platform_url: "#",
    timestamp: new Date().toISOString(),
    latitude: loc.lat + (Math.random() - 0.5) * 0.5,
    longitude: loc.lng + (Math.random() - 0.5) * 0.5,
    location_hint: loc.name,
    classification,
    urgency,
    confidence: 0.75 + Math.random() * 0.22,
    reasoning: "Live-simulated post matched by ReliefRadar ingestion pipeline.",
    needs_identified: classification === "RELIEF_REQUEST" ? [needsPool[Math.floor(Math.random() * needsPool.length)]] : [],
    location_mentioned: loc.name,
    recommended_action:
      classification === "RELIEF_REQUEST"
        ? "Verify with local focal point and route to nearest distribution partner."
        : "Review for situational awareness.",
    keywords_matched: [keywordPool[Math.floor(Math.random() * keywordPool.length)]],
    sentiment_score: classification === "RELIEF_REQUEST" ? 0.6 + Math.random() * 0.3 : Math.random() * 0.4,
    sentiment_label: classification === "RELIEF_REQUEST" ? "NEGATIVE" : "NEUTRAL",
  };
};

export const useLiveFeed = () => {
  const addPost = useAppStore((s) => s.addPost);
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      useAppStore.getState().setPosts(samplePosts);
    }

    const interval = setInterval(() => {
      if (Math.random() > 0.65) {
        addPost(generateSyntheticPost());
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [addPost]);
};
