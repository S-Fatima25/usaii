import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BarChart3,
  Settings,
  ShieldAlert,
  MessageCircle,
  Radio,
} from "lucide-react";

export const Sidebar = () => {
  return (
    <aside
      style={{
        width: 220,
        minWidth: 220,
        background: "var(--color-surface)",
        borderRight: "1px solid var(--color-border)",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        position: "sticky",
        top: 0,
      }}
    >
      <div style={{ padding: "var(--space-4)", borderBottom: "1px solid var(--color-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "var(--radius-md)",
              background: "var(--color-accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Radio size={18} color="#0F1117" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: -0.5 }}>ReliefRadar</div>
            <div style={{ fontSize: 9, color: "var(--color-text-muted)", fontFamily: "var(--font-display)" }}>
              EAST AFRICA FOOD RELIEF
            </div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "var(--space-3)" }}>
        <NavItem to="/" icon={<LayoutDashboard size={16} />} label="Dashboard" />
        <NavItem to="/navigator" icon={<MessageCircle size={16} />} label="Navigator" />
        <NavItem to="/analytics" icon={<BarChart3 size={16} />} label="Analytics" />
        <NavItem to="/settings" icon={<Settings size={16} />} label="Settings" />
        <NavItem to="/responsible-ai" icon={<ShieldAlert size={16} />} label="Responsible AI" />
      </nav>

      <div
        style={{
          padding: "var(--space-4)",
          borderTop: "1px solid var(--color-border)",
          fontSize: 10,
          color: "var(--color-text-muted)",
        }}
      >
        <div style={{ marginBottom: 4 }}>AI outputs are advisory.</div>
        <div>Human verification required.</div>
      </div>
    </aside>
  );
};

const NavItem = ({
  to,
  icon,
  label,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
}) => (
  <NavLink
    to={to}
    end={to === "/"}
    style={({ isActive }) => ({
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      borderRadius: "var(--radius-md)",
      marginBottom: 4,
      fontSize: 13,
      color: isActive ? "var(--color-text-primary)" : "var(--color-text-secondary)",
      background: isActive ? "var(--color-surface-2)" : "transparent",
      border: isActive ? "1px solid var(--color-border)" : "1px solid transparent",
      textDecoration: "none",
      transition: "var(--transition-fast)",
    })}
  >
    {icon}
    {label}
  </NavLink>
);
