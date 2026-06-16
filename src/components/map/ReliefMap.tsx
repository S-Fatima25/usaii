import { useEffect, useRef } from "react";
import L from "leaflet";
import { useAppStore } from "@/store/useAppStore";
import { classificationColor, urgencyColor } from "@/lib/utils";

interface Props {
  selectedPostId?: string | null;
  onSelectPost?: (id: string) => void;
}

export const ReliefMap = ({ selectedPostId, onSelectPost }: Props) => {
  const posts = useAppStore((s) => s.posts);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const heatRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map("relief-map", {
      center: [3.5, 40.0],
      zoom: 5,
      zoomControl: false,
    });
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 12,
      }
    ).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);
    heatRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const markers = markersRef.current;
    const heat = heatRef.current;
    if (!markers || !heat) return;

    markers.clearLayers();
    heat.clearLayers();

    const grid = new Map<string, { lat: number; lng: number; count: number; urgencySum: number }>();
    const cellSize = 0.8;

    posts.forEach((post) => {
      if (!post.latitude || !post.longitude) return;
      const key = `${Math.round(post.latitude / cellSize)},${Math.round(post.longitude / cellSize)}`;
      const existing = grid.get(key);
      if (existing) {
        existing.count += 1;
        existing.urgencySum += post.urgency;
      } else {
        grid.set(key, {
          lat: Math.round(post.latitude / cellSize) * cellSize,
          lng: Math.round(post.longitude / cellSize) * cellSize,
          count: 1,
          urgencySum: post.urgency,
        });
      }

      const color =
        post.classification === "RELIEF_REQUEST"
          ? urgencyColor(post.urgency)
          : classificationColor(post.classification);
      const radius = post.classification === "RELIEF_REQUEST" ? 6 + post.urgency : 5;
      const marker = L.circleMarker([post.latitude, post.longitude], {
        radius,
        color,
        fillColor: color,
        fillOpacity: 0.75,
        weight: selectedPostId === post.id ? 3 : 1,
        opacity: selectedPostId && selectedPostId !== post.id ? 0.35 : 1,
      });
      marker.bindTooltip(
        `<div style="font-size:11px"><strong>${post.classification.replace("_", " ")}</strong><br/>Urgency ${post.urgency} · ${post.location_mentioned}</div>`,
        { direction: "top" }
      );
      marker.on("click", () => onSelectPost?.(post.id));
      markers.addLayer(marker);
    });

    grid.forEach((cell) => {
      const avgUrgency = cell.urgencySum / cell.count;
      const color = avgUrgency >= 4 ? "#FF3B47" : avgUrgency >= 3 ? "#FF8C00" : "#FFD600";
      const circle = L.circle([cell.lat, cell.lng], {
        radius: 12000 + cell.count * 8000,
        color: "transparent",
        fillColor: color,
        fillOpacity: Math.min(0.35, 0.08 + cell.count * 0.05),
      });
      heat.addLayer(circle);
    });
  }, [posts, selectedPostId, onSelectPost]);

  return (
    <div
      id="relief-map"
      style={{
        width: "100%",
        height: "100%",
        minHeight: 300,
        borderRadius: "var(--radius-lg)",
        background: "#0b0d12",
      }}
    />
  );
};
