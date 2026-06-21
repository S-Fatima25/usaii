import { useState, useRef, useEffect } from "react";
import {
  MessageCircle, ArrowLeft, ArrowRight, Check, Radio, Send, Loader2,
} from "lucide-react";
import type { EligibleProgram } from "@/types";
import { matchOfflinePrograms } from "@/data/offlinePrograms";
import "../navigator.css";

/* ── Questions (food relief only) ──────────────────────────── */

type Question =
  | {
      id: string;
      type: "choice";
      en: string;
      sw: string;
      options: { value: string; label: string }[];
    }
  | {
      id: string;
      type: "text";
      en: string;
      sw: string;
      placeholder: string;
    };

const questions: Question[] = [
  {
    id: "location",
    type: "text",
    en: "Where are you located? Tell us your village, town, district, or camp name — and which country.",
    sw: "Uko wapi? Tuambie kijiji chako, mji, wilaya, au jina la kambi — na nchi gani.",
    placeholder: "e.g. Kakuma Refugee Camp, Kenya",
  },
  {
    id: "household_size",
    type: "choice",
    en: "How many people live in your household (including yourself)?",
    sw: "Watu wangapi wanaishi katika kaya yako (pamoja na wewe)?",
    options: [
      { value: "1", label: "1 person" },
      { value: "2-3", label: "2–3 people" },
      { value: "4-5", label: "4–5 people" },
      { value: "6+", label: "6 or more" },
    ],
  },
  {
    id: "children_under5",
    type: "choice",
    en: "Do you have any children under 5 years old in your household?",
    sw: "Je, una watoto chini ya miaka 5 katika kaya yako?",
    options: [
      { value: "yes", label: "Yes, one or more" },
      { value: "no", label: "No" },
    ],
  },
  {
    id: "pregnant",
    type: "choice",
    en: "Are you currently pregnant or breastfeeding?",
    sw: "Je, una mjamzito au unanyonyesha?",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    id: "situation",
    type: "choice",
    en: "What best describes your current situation?",
    sw: "Nini inaelezea hali yako ya sasa vizuri?",
    options: [
      { value: "displaced-idp", label: "Displaced (IDP / refugee)" },
      { value: "unemployed", label: "Unemployed / lost income" },
      { value: "farmer", label: "Small-scale farmer / pastoralist" },
      { value: "daily-wage", label: "Daily wage labourer" },
      { value: "single-parent", label: "Single parent / caregiver" },
      { value: "other", label: "Other" },
    ],
  },
  {
    id: "meals_per_day",
    type: "choice",
    en: "In the past week, how many meals has your household typically had per day?",
    sw: "Katika wiki iliyopita, kaya yako imekula milo mingapi kwa siku?",
    options: [
      { value: "0-1", label: "0–1 meal per day" },
      { value: "2", label: "2 meals per day" },
      { value: "3", label: "3 meals per day" },
    ],
  },
  {
    id: "income",
    type: "choice",
    en: "What is your household's approximate monthly income?",
    sw: "Mapato ya kaya yako kwa mwezi ni takriban kiasi gani?",
    options: [
      { value: "none", label: "No income" },
      { value: "under-30", label: "Under KES 3,000 / USD 25" },
      { value: "30-80", label: "KES 3,000–8,000 / USD 25–65" },
      { value: "80-200", label: "KES 8,000–20,000 / USD 65–160" },
      { value: "over-200", label: "Over KES 20,000 / USD 160" },
    ],
  },
  {
    id: "registered",
    type: "choice",
    en: "Are you already registered with any food relief or aid organisation?",
    sw: "Je, tayari umesajiliwa na shirika lolote la misaada ya chakula?",
    options: [
      { value: "no", label: "No, not registered" },
      { value: "wfp", label: "WFP / World Food Programme" },
      { value: "unhcr", label: "UNHCR / refugee registration" },
      { value: "ngo-local", label: "Local NGO / community group" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "documents",
    type: "choice",
    en: "Do you have any form of identification?",
    sw: "Je, una kitambulisho chochote?",
    options: [
      { value: "national-id", label: "National ID" },
      { value: "refugee-card", label: "Refugee registration card" },
      { value: "birth-cert", label: "Birth certificate" },
      { value: "none", label: "No documents" },
    ],
  },
  {
    id: "extra_info",
    type: "text",
    en: "Anything else about your food situation that we should know? (Optional)",
    sw: "Kitu kingine chochote kuhusu hali yako ya chakula tunachopaswa kujua? (Si lazima)",
    placeholder: "e.g. Our village hasn't received any aid in 3 months",
  },
];

const choiceCount = questions.filter((q) => q.type === "choice").length;
const textCount = questions.filter((q) => q.type === "text").length;

/* ── API ──────────────────────────────────────────────────── */

async function fetchMatches(answers: Record<string, string>): Promise<{ programs: EligibleProgram[]; fallback: boolean }> {
  const res = await fetch("/api/match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

/* ── Component ─────────────────────────────────────────────── */

export function Navigator() {
  const [step, setStep] = useState<"welcome" | "questions" | "results">("welcome");
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lang, setLang] = useState<"en" | "sw">("en");
  const [results, setResults] = useState<EligibleProgram[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(false);
  const [fallbackMode, setFallbackMode] = useState<"ai" | "offline" | "">("");
  const [textInput, setTextInput] = useState("");
  const contentRef = useRef<HTMLDivElement>(null);

  const curQ = questions[qIndex];
  const t = (en: string, sw: string) => (lang === "sw" ? sw : en);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: contentRef.current.scrollHeight, behavior: "smooth" });
  }, [qIndex, step]);

  const handleAnswer = async (value: string) => {
    setTextInput("");
    const next = { ...answers, [curQ.id]: value };
    setAnswers(next);
    if (qIndex < questions.length - 1) {
      setQIndex(qIndex + 1);
    } else {
      setStep("results");
      setLoading(true);
      setError("");
      setFallback(false);
      setFallbackMode("");
      try {
        const { programs, fallback: fb } = await fetchMatches(next);
        setResults(programs);
        setFallback(fb);
        setFallbackMode(fb ? "ai" : "");
      } catch (e) {
        const offlineMatches = matchOfflinePrograms(next);
        setResults(offlineMatches);
        setFallback(true);
        setFallbackMode("offline");
        setError(offlineMatches.length > 0 ? "" : String(e));
      }
      setLoading(false);
    }
  };

  const handleTextSubmit = () => {
    const val = textInput.trim();
    if (!val) return;
    handleAnswer(val);
  };

  const reset = () => {
    setStep("welcome");
    setQIndex(0);
    setAnswers({});
    setResults([]);
    setLoading(false);
    setError("");
    setFallback(false);
    setFallbackMode("");
    setTextInput("");
  };

  const goBack = () => {
    if (qIndex > 0) {
      setTextInput("");
      setQIndex(qIndex - 1);
    }
  };

  const progressPct = step === "results" ? 100 : ((qIndex + 1) / questions.length) * 100;

  return (
    <div className="navigator-root">
      <header className="nav-header">
        <div className="nav-header-inner">
          <div className="nav-brand">
            <Radio size={18} color="#f5a623" />
            <span>ReliefRadar</span>
          </div>
          {step !== "welcome" && (
            <button className="btn-lang" onClick={() => setLang(lang === "en" ? "sw" : "en")}>
              {lang === "en" ? "Kiswahili" : "English"}
            </button>
          )}
        </div>
        {step !== "welcome" && (
          <div className="nav-progress">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="progress-label">
              {step === "results" ? t("Results", "Matokeo") : `${qIndex + 1} / ${questions.length}`}
            </span>
          </div>
        )}
      </header>

      <main className="nav-content" ref={contentRef}>
        {step === "welcome" && (
          <div className="welcome-screen">
            <div className="welcome-icon">
              <MessageCircle size={40} color="#f5a623" />
            </div>
            <h1 className="welcome-title">{t("Food Relief Navigator", "Kiongozi wa Misaada ya Chakula")}</h1>
            <p className="welcome-desc">
              {t(
                "Find food relief programs you may be eligible for. Answer a few questions — it's free, private, and takes about 2 minutes.",
                "Tafuta programu za misaada ya chakula unazoweza kustahiki. Jibu maswali machache — ni bure, faragha, na inachukua kama dakika 2."
              )}
            </p>
            <p className="welcome-stats">
              {t(
                `${questions.length} questions · ${choiceCount} multiple choice · ${textCount} open`,
                `${questions.length} maswali · ${choiceCount} ya kuchagua · ${textCount} ya kuandika`
              )}
            </p>
            <div className="lang-picker">
              <button className={`lang-btn ${lang === "en" ? "lang-active" : ""}`} onClick={() => setLang("en")}>
                🇬🇧 English
              </button>
              <button className={`lang-btn ${lang === "sw" ? "lang-active" : ""}`} onClick={() => setLang("sw")}>
                🇰🇪 Kiswahili
              </button>
            </div>
            <button className="btn-start" onClick={() => setStep("questions")}>
              {t("Start", "Anza")}
              <ArrowRight size={18} />
            </button>
            <p className="welcome-note">
              {t(
                "Your answers are not stored. AI-generated suggestions are advisory.",
                "Majibu yako hayahifadhiwi. Mapendekezo yanayotokana na AI ni ya ushauri tu."
              )}
            </p>
          </div>
        )}

        {step === "questions" && (
          <div className="chat-area">
            {qIndex > 0 && (
              <button className="btn-back" onClick={goBack}>
                <ArrowLeft size={16} />
                {t("Previous question", "Swali lililopita")}
              </button>
            )}
            <div className="chat-bubble bot">
              <div className="bubble-avatar">
                <Radio size={14} color="#f5a623" />
              </div>
              <div className="bubble-text">
                <p>{t(curQ.en, curQ.sw)}</p>
              </div>
            </div>
            {curQ.type === "choice" ? (
              <div className="options-grid">
                {curQ.options.map((opt) => (
                  <button key={opt.value} className="option-btn" onClick={() => handleAnswer(opt.value)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-input-area">
                <input
                  className="text-input"
                  type="text"
                  placeholder={curQ.type === "text" ? t(curQ.placeholder, curQ.placeholder) : ""}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleTextSubmit()}
                  autoFocus
                />
                <button className="text-send-btn" onClick={handleTextSubmit} disabled={!textInput.trim()}>
                  <Send size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {step === "results" && (
          <div className="results-area">
            <div className="results-header">
              <div className="results-check">
                <Check size={28} color="#00c896" />
              </div>
              <h2 className="results-title">
                {t("Food Relief Programs Near You", "Programu za Misaada ya Chakula Karibu Nako")}
              </h2>
              <p className="results-subtitle">
                {t(
                  "Based on your answers, here are food relief programs that may be available in your area. Sorted by relevance.",
                  "Kulingana na majibu yako, hizi ni programu za misaada ya chakula zinazopatikana katika eneo lako. Zimepangwa kwa umuhimu."
                )}
              </p>
            </div>

            {loading && (
              <div className="results-loading">
                <Loader2 size={24} className="spinner" />
                <span>{t("Searching for matching programs...", "Kutafuta programu zinazofaa...")}</span>
              </div>
            )}

            {!loading && error && (
              <div className="results-error">
                <p>{t("Something went wrong while searching. Please try again.", "Hitilafu imetokea wakati wa kutafuta. Tafadhali jaribu tena.")}</p>
                <button className="btn-retry" onClick={reset}>
                  {t("Try Again", "Jaribu Tena")}
                </button>
              </div>
            )}

            {!loading && fallback && (
              <div className="results-fallback-note">
                <p>
                  {fallbackMode === "offline"
                    ? t(
                        "Live program search is unavailable. Showing offline guidance that should be verified locally.",
                        "Utafutaji wa moja kwa moja haupatikani. Tunaonyesha mwongozo wa nje ya mtandao unaopaswa kuthibitishwa eneo lako."
                      )
                    : t(
                        "Results are simplified - AI matching is temporarily unavailable.",
                        "Matokeo yamerahisishwa - ulinganishaji wa AI haupatikani kwa sasa."
                      )}
                </p>
              </div>
            )}

            {!loading && results.length === 0 && (
              <div className="results-empty">
                <p>{t("No matching programs found. Try adjusting your answers or check back soon.", "Hakuna programu zilizofaa. Jaribu kurekebisha majibu yako au angalia tena baadaye.")}</p>
              </div>
            )}

            {!loading && results.length > 0 && (
              <div className="program-list">
                {results.map((p) => (
                  <div key={p.name} className="program-card">
                    <div className="program-name">{p.name}</div>
                    <div className="program-org">{p.organization}</div>
                    <p className="program-desc">{p.description}</p>
                    <div className="program-access">
                      <ArrowRight size={12} />
                      <span>{p.how_to_access}</span>
                    </div>
                    {p.contact && (
                      <div className="program-contact">
                        <span>📞</span>
                        <span>{p.contact}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!loading && results.length > 0 && (
              <details className="results-summary">
                <summary className="results-summary-toggle">
                  {t("View your answers", "Angalia majibu yako")}
                </summary>
                <div className="results-summary-body">
                  {Object.entries(answers).map(([id, val]) => {
                    const q = questions.find((q) => q.id === id);
                    if (!q) return null;
                    return (
                      <div key={id} className="summary-row">
                        <span className="summary-q">{t(q.en, q.sw)}</span>
                        <span className="summary-a">{val}</span>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}

            {!loading && results.length > 0 && (
              <button className="btn-reset" onClick={reset}>
                {t("Start Over", "Anza Tena")}
              </button>
            )}

            <p className="results-note">
              {t(
                "This information is AI-generated and should be verified with the respective organisation. Human verification required.",
                "Taarifa hii imetolewa na AI na inapaswa kuthibitishwa na shirika husika. Uthibitishaji wa binadamu unahitajika."
              )}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
