export type Classification = "RELIEF_REQUEST" | "RELIEF_OFFER" | "INFORMATIONAL" | "NOISE";
export type UrgencyLevel = 1 | 2 | 3 | 4 | 5;
export type Platform = "Twitter/X" | "Facebook" | "Reddit" | "RSS" | "Manual";

export interface KeywordMatch {
  word: string;
  tier: number;
}

export interface BenefitsNavigation {
  eligible_programs: EligibleProgram[];
  immediate_next_steps: string[];
  plain_language_summary: string;
}

export interface EligibleProgram {
  name: string;
  organization: string;
  description: string;
  how_to_access: string;
  contact: string;
}

export interface ProgramRecord extends EligibleProgram {
  id: number;
  location: string;
  source_platform: string;
  ingested_at: string;
}

export interface Post {
  id: string;
  text: string;
  translated_text?: string;
  original_language: string;
  platform: Platform;
  platform_url: string;
  timestamp: string;
  latitude?: number;
  longitude?: number;
  location_hint?: string;
  classification: Classification;
  urgency: UrgencyLevel;
  confidence: number;
  reasoning: string;
  needs_identified: string[];
  location_mentioned: string;
  recommended_action: string;
  keywords_matched: KeywordMatch[];
  sentiment_score: number;
  sentiment_label: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  benefits?: BenefitsNavigation;
  resolved?: boolean;
  assigned_team?: string;
}

export interface Analytics {
  totalPosts: number;
  totalChange: number;
  requests24h: number;
  requestChange: number;
  avgUrgency: number;
  avgConfidence: number;
  classificationCounts: Record<Classification, number>;
  urgencyDistribution: Record<UrgencyLevel, number>;
  platformCounts: Record<Platform, number>;
  topKeywords: { word: string; count: number }[];
  timeline: { label: string; requests: number; offers: number; informational: number }[];
}

export interface FilterState {
  query: string;
  platforms: Platform[];
  classifications: Classification[];
  urgency: UrgencyLevel[];
  dateRange: "24h" | "7d" | "30d" | "all";
  resolved: "all" | "resolved" | "unresolved";
}
