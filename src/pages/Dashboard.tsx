import { useState, useEffect, useRef } from "react";
import {
  Search, FileText, CheckCircle2, XCircle, AlertTriangle,
  PlusCircle, SkipForward, RefreshCw, Database, Radio, ExternalLink,
} from "lucide-react";
import type { ProgramRecord } from "@/types";
import { LiveFeed } from "@/components/feed/LiveFeed";
import { ReliefMap } from "@/components/map/ReliefMap";
import { geocodeProgramLocation } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { MapProgram } from "@/store/useAppStore";

/* ── SSE event types ──────────────────────────────────────── */

interface IngestionEvent {
  type: string;
  data: Record<string, unknown>;
  ts: number;
}

const eventStyles: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
  status: { icon: <Search size={14} />, color: "var(--color-info)", bg: "rgba(59,139,255,0.08)" },
  candidate: { icon: <FileText size={14} />, color: "var(--color-text-muted)", bg: "transparent" },
  classify: { icon: <CheckCircle2 size={14} />, color: "var(--color-info)", bg: "rgba(59,139,255,0.06)" },
  skip: { icon: <SkipForward size={14} />, color: "var(--color-text-muted)", bg: "transparent" },
  duplicate: { icon: <AlertTriangle size={14} />, color: "var(--color-accent)", bg: "rgba(245,166,35,0.08)" },
  insert: { icon: <PlusCircle size={14} />, color: "var(--color-low)", bg: "rgba(0,200,150,0.08)" },
  error: { icon: <XCircle size={14} />, color: "var(--color-critical)", bg: "rgba(255,59,71,0.08)" },
  done: { icon: <CheckCircle2 size={14} />, color: "var(--color-low)", bg: "rgba(0,200,150,0.1)" },
};

/* ── Helpers ──────────────────────────────────────────────── */

function renderEventText(ev: IngestionEvent) {
  const d = ev.data;
  switch (ev.type) {
    case "status": return String(d.msg);
    case "candidate": return `[${d.idx}/${d.total}] ${d.snippet}`;
    case "classify": return `✓ Program: ${d.name || "(unnamed)"} · ${d.organization || ""} · ${d.location || ""}`;
    case "skip": return `Skipped — ${d.reason}`;
    case "duplicate": return `Duplicate of #${d.existing_id}: ${d.program_name}`;
    case "insert": return `Stored #${d.id}: ${d.name} — ${d.organization}`;
    case "done": return `✓ Complete — ${d.new} new, ${d.dupes} duplicates, ${d.errors} errors`;
    case "error": return `Error: ${d.msg}`;
    default: return JSON.stringify(d);
  }
}

/* ── Dashboard ────────────────────────────────────────────── */

export const Dashboard = () => {
  const [ingesting, setIngesting] = useState(false);
  const [events, setEvents] = useState<IngestionEvent[]>([]);
  const [programCount, setProgramCount] = useState<number | null>(null);
  const [programs, setPrograms] = useState<ProgramRecord[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const addProgram = useAppStore((s) => s.addProgram);
  const setStorePrograms = useAppStore((s) => s.setPrograms);
  const classifiedRef = useRef<Map<string, { name: string; organization: string; location: string; platform: string }>>(new Map());

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setProgramCount(d.programs_in_db))
      .catch(() => {});
    // Load programs into store for map display
    fetch("/api/programs")
      .then((r) => r.json())
      .then((d) => {
        const list: ProgramRecord[] = d.programs || [];
        setPrograms(list);
        const mapped: MapProgram[] = list.map((p) => {
          const [lat, lng] = geocodeProgramLocation(p.location || "");
          return { id: p.id, name: p.name, organization: p.organization, location: p.location || "", lat, lng, source_platform: p.source_platform, description: p.description, how_to_access: p.how_to_access, contact: p.contact };
        });
        setStorePrograms(mapped);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [events]);

  const runIngestion = async () => {
    setIngesting(true);
    setEvents([]);
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/ingest/stream", {
        method: "POST",
        signal: abortRef.current.signal,
      });
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const lines = part.split("\n");
          let eventType = "";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7);
            else if (line.startsWith("data: ")) dataStr = line.slice(6);
          }
          if (eventType && dataStr) {
            try {
              const data = JSON.parse(dataStr);
              setEvents((prev) => [...prev, { type: eventType, data, ts: Date.now() }]);

              // Track classify events for geocoding later
              if (eventType === "classify") {
                classifiedRef.current.set(String(data.name || ""), {
                  name: String(data.name || ""),
                  organization: String(data.organization || ""),
                  location: String(data.location || ""),
                  platform: String(data.platform || ""),
                });
              }

              // Push to map store on insert
              if (eventType === "insert") {
                const name = String(data.name || "");
                const info = classifiedRef.current.get(name);
                const org = info?.organization || data.organization || "";
                const loc = info?.location || data.location || "";
                const platform = info?.platform || "";
                const [lat, lng] = geocodeProgramLocation(loc);
                addProgram({
                  id: Number(data.id || 0),
                  name,
                  organization: String(org),
                  location: loc,
                  lat, lng,
                  source_platform: platform,
                  description: "", how_to_access: "", contact: "",
                  isNew: true,
                });
              }

              if (eventType === "done") {
                setIngesting(false);
                fetch("/api/health").then(r => r.json()).then(d => setProgramCount(d.programs_in_db)).catch(() => {});
                fetch("/api/programs").then(r => r.json()).then(d => {
                  const list: ProgramRecord[] = d.programs || [];
                  setPrograms(list);
                  const mapped: MapProgram[] = list.map((p) => {
                    const [plat, plng] = geocodeProgramLocation(p.location || "");
                    return { id: p.id, name: p.name, organization: p.organization, location: p.location || "", lat: plat, lng: plng, source_platform: p.source_platform, description: p.description, how_to_access: p.how_to_access, contact: p.contact };
                  });
                  setStorePrograms(mapped);
                }).catch(() => {});
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setEvents((prev) => [...prev, { type: "error", data: { msg: "Connection lost" }, ts: Date.now() }]);
      }
      setIngesting(false);
    }
  };

  const cancel = () => {
    abortRef.current?.abort();
    setIngesting(false);
  };

  const seedDb = async () => {
    setIngesting(true);
    setEvents([{ type: "status", data: { msg: "Seeding database..." }, ts: Date.now() }]);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const d = await res.json();
      setEvents((prev) => [...prev, { type: "done", data: { new: d.inserted || 0, msg: d.reason || "" }, ts: Date.now() }]);
      fetch("/api/health").then(r => r.json()).then(d => setProgramCount(d.programs_in_db)).catch(() => {});
      fetch("/api/programs").then(r => r.json()).then(d => {
        const list: ProgramRecord[] = d.programs || [];
        setPrograms(list);
        const mapped: MapProgram[] = list.map((p) => {
          const [lat, lng] = geocodeProgramLocation(p.location || "");
          return { id: p.id, name: p.name, organization: p.organization, location: p.location || "", lat, lng, source_platform: p.source_platform, description: p.description, how_to_access: p.how_to_access, contact: p.contact };
        });
        setStorePrograms(mapped);
      }).catch(() => {});
    } catch {
      setEvents((prev) => [...prev, { type: "error", data: { msg: "Seed failed" }, ts: Date.now() }]);
    }
    setIngesting(false);
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 64px)" }}>
      {/* ── Left: 3D Globe ───────────────────────────────── */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <ReliefMap />
      </div>

      <div
        style={{
          width: 380,
          minWidth: 380,
          borderLeft: "1px solid var(--color-border)",
          background: "var(--color-bg)",
        }}
      >
        <LiveFeed />
      </div>

      {/* ── Right: Ingestion Panel ────────────────────────── */}
      <div
        style={{
          width: 420,
          minWidth: 420,
          borderLeft: "1px solid var(--color-border)",
          background: "var(--color-bg)",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div style={{ padding: "var(--space-4)", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "var(--radius-md)",
                background: "var(--color-accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Radio size={15} color="#0F1117" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: -0.5 }}>ReliefRadar</div>
              <div style={{ fontSize: 8, color: "var(--color-text-muted)", fontFamily: "var(--font-display)" }}>
                EAST AFRICA FOOD RELIEF
              </div>
            </div>
          </div>
        </div>

        {/* Ingestion controls */}
        <div style={{ padding: "var(--space-3)", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Program ingestion</span>
            <span style={{ fontSize: 11, color: "var(--color-text-muted)" }}>
              {programCount !== null ? `${programCount} in DB` : "..."}
            </span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={seedDb}
              disabled={ingesting}
              style={{
                display: "flex", alignItems: "center", gap: 4, padding: "5px 10px",
                borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)",
                background: "var(--color-surface)", fontSize: 11,
                color: ingesting ? "var(--color-text-muted)" : "var(--color-text-secondary)",
                cursor: ingesting ? "not-allowed" : "pointer",
              }}
            >
              <Database size={13} /> Seed
            </button>
            <button
              onClick={ingesting ? cancel : runIngestion}
              style={{
                display: "flex", alignItems: "center", gap: 4, padding: "5px 10px",
                borderRadius: "var(--radius-md)", fontSize: 11,
                border: ingesting ? "1px solid var(--color-critical)" : "1px solid var(--color-accent)",
                background: ingesting ? "rgba(255,59,71,0.1)" : "var(--color-accent-dim)",
                color: ingesting ? "var(--color-critical)" : "var(--color-accent)",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={13} style={ingesting ? { animation: "spin 1s linear infinite" } : undefined} />
              {ingesting ? "Cancel" : "Run ingestion"}
            </button>
          </div>
        </div>

        {/* Log */}
        {events.length > 0 && (
          <div
            ref={logRef}
            style={{
              margin: "var(--space-3)",
              maxHeight: 240,
              overflow: "auto",
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              fontFamily: "var(--font-data)",
              fontSize: 10,
              scrollbarWidth: "thin",
              scrollbarColor: "var(--color-border) transparent",
            }}
          >
            {events.map((ev, i) => {
              const style = eventStyles[ev.type] || eventStyles.status;
              return (
                <div
                  key={i}
                  style={{
                    display: "flex", gap: 6, padding: "4px 8px",
                    background: style.bg, borderBottom: "1px solid var(--color-border)",
                    alignItems: "flex-start", color: style.color,
                  }}
                >
                  <span style={{ marginTop: 1, flexShrink: 0 }}>{style.icon}</span>
                  <span style={{ lineHeight: 1.4, wordBreak: "break-word" }}>{renderEventText(ev)}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Program list */}
        <div style={{ padding: "var(--space-3)", flex: 1, overflow: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Ingested programs</span>
            <a
              href="/api/programs"
              target="_blank"
              style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 10, color: "var(--color-info)", textDecoration: "none" }}
            >
              <ExternalLink size={11} /> JSON
            </a>
          </div>

          {programs.length === 0 ? (
            <div style={{ fontSize: 11, color: "var(--color-text-muted)", padding: "12px 0", textAlign: "center" }}>
              No programs yet. Click "Seed" then "Run ingestion".
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {programs.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: "8px 10px",
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-primary)" }}>{p.name}</span>
                    <span style={{ fontSize: 9, color: "var(--color-text-muted)", fontFamily: "var(--font-display)", whiteSpace: "nowrap" }}>
                      {p.source_platform}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, color: "var(--color-accent)", margin: "1px 0" }}>{p.organization}</div>
                  <div style={{ fontSize: 10, color: "var(--color-text-secondary)", lineHeight: 1.4 }}>
                    {p.description.length > 140 ? p.description.slice(0, 137) + "..." : p.description}
                  </div>
                  {p.location && (
                    <div style={{ fontSize: 9, color: "var(--color-text-muted)", marginTop: 2 }}>
                      📍 {p.location}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};
