import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Dashboard } from "@/pages/Dashboard";
import { Analytics } from "@/pages/Analytics";
import { Settings } from "@/pages/Settings";
import { ResponsibleAI } from "@/pages/ResponsibleAI";
import { Navigator } from "@/pages/Navigator";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/navigator" element={<Navigator />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
          <Route path="responsible-ai" element={<ResponsibleAI />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
