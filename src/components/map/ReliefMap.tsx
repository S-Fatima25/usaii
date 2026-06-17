import { useRef, useEffect } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useAppStore, type MapProgram } from "@/store/useAppStore";
import type { Post } from "@/types";

const URGENCY_HEX: Record<number, string> = { 1: "#3b8bff", 2: "#00c896", 3: "#ffd600", 4: "#ff8c00", 5: "#ff3b47" };
const CLASS_HEX: Record<string, string> = {
  RELIEF_REQUEST: "#ff3b47", RELIEF_OFFER: "#00c896", INFORMATIONAL: "#3b8bff", NOISE: "#525d72",
};
const URGENCY_LABEL: Record<number, string> = { 1: "Very Low", 2: "Low", 3: "Medium", 4: "High", 5: "Critical" };

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

function buildFeatures(posts: Post[]) {
  return posts
    .filter((p) => p.latitude != null && p.longitude != null)
    .map((p) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [p.longitude!, p.latitude!] },
      properties: {
        id: p.id, urgency: p.urgency,
        color: p.classification === "RELIEF_REQUEST"
          ? URGENCY_HEX[p.urgency] || "#ffd600"
          : CLASS_HEX[p.classification] || "#525d72",
        classification: p.classification.replace(/_/g, " "),
        location: p.location_mentioned,
        platform: p.platform, platformUrl: p.platform_url,
        text: p.translated_text || p.text,
        confidence: p.confidence, sentiment: p.sentiment_label,
        action: p.recommended_action,
        needs: p.needs_identified?.join(", "),
      },
    }));
}

function programFeatures(programs: MapProgram[]) {
  return programs.map((p) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
    properties: {
      id: `prog-${p.id}`,
      progId: p.id,
      name: p.name,
      org: p.organization,
      location: p.location,
      platform: p.source_platform,
      description: p.description?.slice(0, 120),
      access: p.how_to_access,
      contact: p.contact,
      isNew: p.isNew || false,
    },
  }));
}

function popupHTML(p: Record<string, any>) {
  const clsColor = p.color;
  const confPct = Math.round((p.confidence || 0) * 100);
  return `
    <div class="relief-popup-inner">
      <div class="relief-popup-header">
        <span class="relief-popup-badge" style="background:${clsColor}22;color:${clsColor};border:1px solid ${clsColor}44">
          ${p.classification}
        </span>
        <span class="relief-popup-urgency" style="color:${clsColor}">
          ${URGENCY_LABEL[p.urgency] || ""} · U${p.urgency}
        </span>
      </div>
      <div class="relief-popup-location">📍 ${esc(p.location)}</div>
      <div class="relief-popup-text">${esc(p.text?.slice(0, 200) || "")}${(p.text?.length || 0) > 200 ? "…" : ""}</div>
      <div class="relief-popup-meta">
        <span>🖥 ${esc(p.platform)}</span>
        ${p.confidence != null ? `<span>✓ ${confPct}% confidence</span>` : ""}
        ${p.sentiment ? `<span>${p.sentiment === "POSITIVE" ? "😊" : p.sentiment === "NEGATIVE" ? "😞" : "😐"} ${p.sentiment}</span>` : ""}
      </div>
      ${p.needs ? `<div class="relief-popup-needs">🏷 ${esc(p.needs)}</div>` : ""}
      ${p.action ? `<div class="relief-popup-action">💡 ${esc(p.action)}</div>` : ""}
    </div>`;
}

function programPopupHTML(p: Record<string, any>) {
  return `
    <div class="relief-popup-inner">
      <div class="relief-popup-header">
        <span class="relief-popup-badge" style="background:#f5a62322;color:#f5a623;border:1px solid #f5a62344">
          💾 PROGRAM
        </span>
        ${p.isNew ? '<span class="relief-popup-badge" style="background:#00c89622;color:#00c896;border:1px solid #00c89644;animation:pulse-badge 0.8s ease-in-out 3">NEW</span>' : ""}
      </div>
      <div class="relief-popup-location">📋 ${esc(p.name)}</div>
      <div style="font-size:11px;color:#8899aa;margin-bottom:4px">${esc(p.org)} · 📍 ${esc(p.location)}</div>
      ${p.description ? `<div class="relief-popup-text">${esc(p.description)}${(p.description?.length || 0) >= 120 ? "…" : ""}</div>` : ""}
      <div class="relief-popup-meta">
        <span>🖥 ${esc(p.platform)}</span>
      </div>
      ${p.access ? `<div class="relief-popup-action">🔑 ${esc(p.access)}</div>` : ""}
      ${p.contact ? `<div class="relief-popup-needs">📞 ${esc(p.contact)}</div>` : ""}
    </div>`;
}

function esc(s: string) {
  return s?.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") || "";
}

export const ReliefMap = () => {
  const posts = useAppStore((s) => s.posts);
  const programs = useAppStore((s) => s.programs);
  const newIds = useAppStore((s) => s.newProgramIds);
  const clearNewFlags = useAppStore((s) => s.clearNewFlags);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const prevProgramCount = useRef(0);

  // Init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [40.0, 3.5],
      zoom: 4.5,
      minZoom: 2,
      maxZoom: 12,
      attributionControl: false,
      maxPitch: 85,
    });

    map.on("load", () => {
      mapRef.current = map;
      map.setProjection({ type: "globe" });

      const initialPosts = useAppStore.getState().posts;
      const initialPrograms = useAppStore.getState().programs;

      // ── Posts source + layers ──
      map.addSource("relief-posts", {
        type: "geojson",
        data: { type: "FeatureCollection", features: buildFeatures(initialPosts) },
        cluster: true, clusterMaxZoom: 10, clusterRadius: 45,
      });

      map.addLayer({ id: "relief-glow", type: "circle", source: "relief-posts",
        filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": ["interpolate",["linear"],["get","urgency"], 1,10, 3,14, 5,20], "circle-color": ["get","color"], "circle-opacity": 0.18, "circle-blur": 0.8 },
      });
      map.addLayer({ id: "relief-circles", type: "circle", source: "relief-posts",
        filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": ["interpolate",["linear"],["get","urgency"], 1,4, 3,7, 5,10], "circle-color": ["get","color"], "circle-opacity": 0.92, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.5 },
      });
      map.addLayer({ id: "relief-clusters", type: "circle", source: "relief-posts",
        filter: ["has", "point_count"],
        paint: { "circle-radius": ["step",["get","point_count"], 16,5,22, 15,30, 30,38], "circle-color": "#1a2a44", "circle-opacity": 0.85, "circle-stroke-color": "#3a5068", "circle-stroke-width": 2 },
      });
      map.addLayer({ id: "relief-cluster-count", type: "symbol", source: "relief-posts",
        filter: ["has", "point_count"],
        layout: { "text-field": ["get","point_count_abbreviated"], "text-size": 12, "text-font": ["Open Sans Bold"] },
        paint: { "text-color": "#8899bb" },
      });

      // ── Programs source + layers ──
      map.addSource("relief-programs", {
        type: "geojson",
        data: { type: "FeatureCollection", features: programFeatures(initialPrograms) },
        cluster: true, clusterMaxZoom: 10, clusterRadius: 50,
      });

      map.addLayer({ id: "prog-glow", type: "circle", source: "relief-programs",
        filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": ["case",["boolean",["get","isNew"],false], 28, 16], "circle-color": "#f5a623", "circle-opacity": ["case",["boolean",["get","isNew"],false], 0.35, 0.12], "circle-blur": 0.8 },
      });
      map.addLayer({ id: "prog-circles", type: "circle", source: "relief-programs",
        filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": ["case",["boolean",["get","isNew"],false], 10, 6], "circle-color": "#f5a623", "circle-opacity": 0.9, "circle-stroke-color": "#ffffff", "circle-stroke-width": ["case",["boolean",["get","isNew"],false], 2.5, 1.5] },
      });
      map.addLayer({ id: "prog-clusters", type: "circle", source: "relief-programs",
        filter: ["has", "point_count"],
        paint: { "circle-radius": ["step",["get","point_count"], 16,3,22, 8,30], "circle-color": "#2a2018", "circle-opacity": 0.85, "circle-stroke-color": "#5a4030", "circle-stroke-width": 2 },
      });
      map.addLayer({ id: "prog-cluster-count", type: "symbol", source: "relief-programs",
        filter: ["has", "point_count"],
        layout: { "text-field": ["get","point_count_abbreviated"], "text-size": 11, "text-font": ["Open Sans Bold"] },
        paint: { "text-color": "#aa8866" },
      });

      // ── Popup ──
      popupRef.current = new maplibregl.Popup({ closeButton: false, closeOnClick: false, maxWidth: "300px", className: "relief-popup" });

      // Hover: posts
      map.on("mouseenter", "relief-circles", (e) => {
        map.getCanvas().style.cursor = "pointer";
        if (e.features?.length) {
          const f = e.features[0];
          popupRef.current!.setLngLat((f.geometry as any).coordinates).setHTML(popupHTML(f.properties as any)).addTo(map);
        }
      });
      map.on("mouseleave", "relief-circles", () => { map.getCanvas().style.cursor = ""; popupRef.current?.remove(); });

      // Hover: programs
      map.on("mouseenter", "prog-circles", (e) => {
        map.getCanvas().style.cursor = "pointer";
        if (e.features?.length) {
          const f = e.features[0];
          popupRef.current!.setLngLat((f.geometry as any).coordinates).setHTML(programPopupHTML(f.properties as any)).addTo(map);
        }
      });
      map.on("mouseleave", "prog-circles", () => { map.getCanvas().style.cursor = ""; popupRef.current?.remove(); });

      // Cluster hover
      map.on("mouseenter", "relief-clusters", (e) => {
        map.getCanvas().style.cursor = "pointer";
        if (e.features?.length) {
          const count = (e.features[0].properties as any).point_count;
          popupRef.current!.setLngLat((e.features[0].geometry as any).coordinates)
            .setHTML(`<div class="relief-popup-inner" style="text-align:center;color:#8899bb"><strong>${count} posts</strong><br/><span style="font-size:10px;opacity:0.7">click to zoom in</span></div>`).addTo(map);
        }
      });
      map.on("mouseleave", "relief-clusters", () => { map.getCanvas().style.cursor = ""; popupRef.current?.remove(); });
      map.on("mouseenter", "prog-clusters", (e) => {
        map.getCanvas().style.cursor = "pointer";
        if (e.features?.length) {
          const count = (e.features[0].properties as any).point_count;
          popupRef.current!.setLngLat((e.features[0].geometry as any).coordinates)
            .setHTML(`<div class="relief-popup-inner" style="text-align:center;color:#aa8866"><strong>${count} programs</strong><br/><span style="font-size:10px;opacity:0.7">click to zoom in</span></div>`).addTo(map);
        }
      });
      map.on("mouseleave", "prog-clusters", () => { map.getCanvas().style.cursor = ""; popupRef.current?.remove(); });

      // Cluster click → zoom
      const zoomToCluster = async (e: any) => {
        if (e.features?.length) {
          const f = e.features[0];
          const sourceId = f.source;
          const source = map.getSource(sourceId) as maplibregl.GeoJSONSource;
          const zoom = await source.getClusterExpansionZoom((f.properties as any).cluster_id);
          map.flyTo({ center: (f.geometry as any).coordinates, zoom: Math.min(zoom + 1, 10), duration: 500 });
        }
      };
      map.on("click", "relief-clusters", zoomToCluster);
      map.on("click", "prog-clusters", zoomToCluster);
    });

    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // Update posts
  useEffect(() => {
    const map = mapRef.current;
    if (!map?.getSource("relief-posts")) return;
    (map.getSource("relief-posts") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection", features: buildFeatures(posts),
    });
  }, [posts]);

  // Update programs + animate new ones
  useEffect(() => {
    const map = mapRef.current;
    if (!map?.getSource("relief-programs")) return;
    (map.getSource("relief-programs") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection", features: programFeatures(programs),
    });

    // Fly to & highlight newly discovered programs
    if (newIds.size > 0 && programs.length > prevProgramCount.current) {
      const latest = programs[0]; // most recently added
      if (latest && newIds.has(latest.id)) {
        map.flyTo({ center: [latest.lng, latest.lat], zoom: 8, duration: 1500 });
        // Show a brief big popup
        popupRef.current!
          .setLngLat([latest.lng, latest.lat])
          .setHTML(`
            <div class="relief-popup-inner" style="text-align:center">
              <div style="font-size:28px;margin-bottom:4px">🆕</div>
              <div class="relief-popup-badge" style="background:#00c89622;color:#00c896;border:1px solid #00c89644;display:inline-block;margin-bottom:6px">NEW PROGRAM</div>
              <div style="font-size:14px;font-weight:700;color:#e0e4ea;margin-bottom:2px">${esc(latest.name)}</div>
              <div style="font-size:11px;color:#8899aa">${esc(latest.organization)} · ${esc(latest.location)}</div>
            </div>
          `)
          .addTo(map);
        setTimeout(() => popupRef.current?.remove(), 4000);

        // Clear new flags after animation
        setTimeout(() => clearNewFlags(), 5000);
      }
    }
    prevProgramCount.current = programs.length;
  }, [programs, newIds, clearNewFlags]);

  return (
    <>
      <style>{`
        .relief-popup .maplibregl-popup-content {
          background: #111820 !important; border: 1px solid #2a3f55 !important;
          border-radius: 8px !important; padding: 0 !important;
          box-shadow: 0 4px 20px rgba(0,0,0,0.5) !important; color: #c0c8d4 !important;
        }
        .relief-popup .maplibregl-popup-tip { border-top-color: #111820 !important; }
        .relief-popup-inner { padding: 12px 14px; font-family: system-ui,sans-serif; font-size: 12px; line-height: 1.5; }
        .relief-popup-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
        .relief-popup-badge { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 2px 7px; border-radius: 4px; }
        .relief-popup-urgency { font-size: 11px; font-weight: 500; opacity: 0.8; }
        .relief-popup-location { font-size: 13px; font-weight: 600; color: #e0e4ea; margin-bottom: 6px; }
        .relief-popup-text { color: #99aabb; font-size: 11px; line-height: 1.6; margin-bottom: 8px; padding: 6px 8px; background: #0a0d14; border-radius: 4px; border-left: 2px solid #2a3f55; }
        .relief-popup-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 10px; color: #6b7d95; margin-bottom: 4px; }
        .relief-popup-meta span { background: #0a0d14; padding: 2px 6px; border-radius: 3px; }
        .relief-popup-needs { font-size: 10px; color: #8899aa; margin-top: 4px; }
        .relief-popup-action { font-size: 11px; color: #00c896; margin-top: 6px; padding: 4px 8px; background: rgba(0,200,150,0.08); border-radius: 4px; }
        @keyframes pulse-badge { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
      <div ref={containerRef} style={{ width: "100%", height: "100%", background: "#0a0d14" }} />
    </>
  );
};
