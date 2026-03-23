import { useState, useEffect } from "react";
import { PolicyChangeEvent, Integration, PolicySnapshot } from "../api/entities";

const riskColors = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e", Info: "#3b82f6" };
const riskBg =    { Critical: "#ef444415", High: "#f9731615", Medium: "#eab30815", Low: "#22c55e15", Info: "#3b82f615" };
const statusColors = { New: "#6366f1", Reviewed: "#3b82f6", Accepted: "#22c55e", "Rolled Back": "#8b5cf6", Escalated: "#ef4444" };
const statusBg =     { New: "#6366f115", Reviewed: "#3b82f615", Accepted: "#22c55e15", "Rolled Back": "#8b5cf615", Escalated: "#ef444415" };

function Nav({ badge }) {
  return (
    <aside style={{ width: 220, background: "#0d1117", borderRight: "1px solid #1e2a3a", display: "flex", flexDirection: "column", flexShrink: 0, minHeight: "100vh" }}>
      <div style={{ padding: "24px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
          <div style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 10, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🛡️</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#f1f5f9", letterSpacing: "-0.3px" }}>cPPM</div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.5px", textTransform: "uppercase" }}>Centralized Policy Posture Management</div>
          </div>
        </div>
        <div style={{ fontSize: 10, color: "#334155", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 8, paddingLeft: 4 }}>Navigation</div>
        {[
          { href: "/Dashboard", icon: "▣", label: "Dashboard" },
          { href: "/Integrations", icon: "🔌", label: "Integrations" },
          { href: "/Changes", icon: "🔄", label: "Policy Changes", badge },
          { href: "/DownloadAgent", icon: "↓", label: "Download Agent" },
        ].map(({ href, icon, label, badge: b }) => {
          const isActive = typeof window !== "undefined" && window.location.pathname.includes(label.split(" ")[0]);
          return (
            <a key={href} href={href} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 12px", borderRadius: 8, marginBottom: 2, textDecoration: "none", background: isActive ? "#1e293b" : "transparent", color: isActive ? "#f1f5f9" : "#64748b", fontSize: 14, fontWeight: isActive ? 600 : 400 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 15 }}>{icon}</span>{label}</span>
              {b > 0 && <span style={{ background: "#ef4444", color: "white", borderRadius: 99, padding: "1px 7px", fontSize: 11, fontWeight: 700 }}>{b}</span>}
            </a>
          );
        })}
      </div>
      <div style={{ marginTop: "auto", padding: "16px 20px", borderTop: "1px solid #1e2a3a" }}>
        <div style={{ fontSize: 11, color: "#334155" }}>Syncing every 15 min</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
          <div style={{ fontSize: 11, color: "#22c55e" }}>System active</div>
        </div>
      </div>
    </aside>
  );
}

function DiffViewer({ oldSnap, newSnap }) {
  if (!oldSnap || !newSnap) return (
    <div style={{ textAlign: "center", padding: "40px 0", color: "#334155" }}>
      <div style={{ fontSize: 28, marginBottom: 8 }}>⏳</div>
      <div style={{ fontSize: 13 }}>Loading snapshot data...</div>
    </div>
  );

  const parse = s => { try { return typeof s === "string" ? JSON.parse(s || "{}") : (s || {}); } catch { return {}; } };
  const oldData = parse(oldSnap.raw_json) || oldSnap.snapshot_data || {};
  const newData = parse(newSnap.raw_json) || newSnap.snapshot_data || {};
  const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
  const diffs = [];
  allKeys.forEach(key => {
    if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) diffs.push({ key, old: oldData[key], new: newData[key] });
  });

  if (diffs.length === 0) return (
    <div style={{ textAlign: "center", padding: "40px 0", color: "#334155" }}>
      <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
      <div style={{ fontSize: 13 }}>No structural differences detected</div>
    </div>
  );

  return (
    <div>
      <div style={{ fontSize: 12, color: "#475569", marginBottom: 16 }}>{diffs.length} field{diffs.length !== 1 ? "s" : ""} changed</div>
      {diffs.map(({ key, old: o, new: n }) => (
        <div key={key} style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{key}</div>
          <div style={{ background: "#ef444408", border: "1px solid #ef444420", borderRadius: 8, padding: "10px 14px", color: "#f87171", fontFamily: "monospace", fontSize: 13, marginBottom: 4 }}>
            <span style={{ color: "#ef4444", marginRight: 8 }}>−</span>{JSON.stringify(o, null, 2)}
          </div>
          <div style={{ background: "#22c55e08", border: "1px solid #22c55e20", borderRadius: 8, padding: "10px 14px", color: "#86efac", fontFamily: "monospace", fontSize: 13 }}>
            <span style={{ color: "#22c55e", marginRight: 8 }}>+</span>{JSON.stringify(n, null, 2)}
          </div>
        </div>
      ))}
    </div>
  );
}

function TabContent({ tab, selected, oldSnap, newSnap }) {
  if (tab === "diff") return <DiffViewer oldSnap={oldSnap} newSnap={newSnap} />;
  const content = { analysis: selected.ai_analysis, recommendations: selected.recommendations, rollback: selected.rollback_steps };
  const empty = { analysis: "AI analysis will appear here once processed.", recommendations: "Recommendations will appear here once processed.", rollback: "Rollback steps will appear here once processed." };
  return (
    <div style={{ whiteSpace: "pre-wrap", color: "#94a3b8", fontSize: 14, lineHeight: 1.8 }}>
      {content[tab] || empty[tab]}
    </div>
  );
}

export default function Changes() {
  const [changes, setChanges] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [oldSnap, setOldSnap] = useState(null);
  const [newSnap, setNewSnap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [activeTab, setActiveTab] = useState("diff");

  useEffect(() => {
    Promise.all([PolicyChangeEvent.list({ sort: "-changed_at" }), Integration.list()])
      .then(([c, i]) => { setChanges(c); setIntegrations(i); setLoading(false); });
  }, []);

  const selectChange = async (change) => {
    setSelected(change); setOldSnap(null); setNewSnap(null); setActiveTab("diff");
    if (change.previous_snapshot_id) PolicySnapshot.get(change.previous_snapshot_id).then(setOldSnap).catch(() => {});
    if (change.new_snapshot_id) PolicySnapshot.get(change.new_snapshot_id).then(setNewSnap).catch(() => {});
  };

  const updateStatus = async (id, status) => {
    await PolicyChangeEvent.update(id, { status });
    setChanges(changes.map(c => c.id === id ? { ...c, status } : c));
    if (selected?.id === id) setSelected({ ...selected, status });
  };

  const intMap = Object.fromEntries(integrations.map(i => [i.id, i]));
  const newCount = changes.filter(c => c.status === "New").length;
  const filtered = changes.filter(c =>
    (filterRisk === "All" || c.risk_level === filterRisk) &&
    (filterStatus === "All" || c.status === filterStatus)
  );

  const tabs = [
    { key: "diff", label: "Diff" },
    { key: "analysis", label: "AI Analysis" },
    { key: "recommendations", label: "Recommendations" },
    { key: "rollback", label: "Rollback" },
  ];

  if (loading) return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#0d1117", fontFamily: "'Inter',sans-serif" }}>
      <Nav badge={0} />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#475569", fontSize: 14 }}>Loading...</div>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#0d1117", fontFamily: "'Inter',sans-serif", color: "#e2e8f0" }}>
      <Nav badge={newCount} />

      {/* Changes list column */}
      <div style={{ width: 320, borderRight: "1px solid #1e2a3a", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        {/* Filter header */}
        <div style={{ padding: "16px", borderBottom: "1px solid #1e2a3a", background: "#0d1117", position: "sticky", top: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#f1f5f9", marginBottom: 12 }}>
            Policy Changes
            {newCount > 0 && <span style={{ background: "#ef4444", color: "white", borderRadius: 99, padding: "1px 8px", fontSize: 11, fontWeight: 700, marginLeft: 8 }}>{newCount} new</span>}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <select value={filterRisk} onChange={e => setFilterRisk(e.target.value)}
              style={{ flex: 1, background: "#111827", border: "1px solid #1e2a3a", borderRadius: 7, padding: "6px 8px", color: "#94a3b8", fontSize: 12, outline: "none" }}>
              <option value="All">All Risks</option>
              {["Critical","High","Medium","Low","Info"].map(r => <option key={r}>{r}</option>)}
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              style={{ flex: 1, background: "#111827", border: "1px solid #1e2a3a", borderRadius: 7, padding: "6px 8px", color: "#94a3b8", fontSize: 12, outline: "none" }}>
              <option value="All">All Statuses</option>
              {["New","Reviewed","Accepted","Rolled Back","Escalated"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* List */}
        <div style={{ overflowY: "auto", flex: 1 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", color: "#334155" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
              <div style={{ fontSize: 13 }}>No changes found</div>
            </div>
          ) : filtered.map(change => (
            <div key={change.id} onClick={() => selectChange(change)}
              style={{ padding: "14px 16px", borderBottom: "1px solid #111827", cursor: "pointer", background: selected?.id === change.id ? "#111827" : "transparent", borderLeft: selected?.id === change.id ? `3px solid ${riskColors[change.risk_level] || "#6366f1"}` : "3px solid transparent", transition: "all 0.12s" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 5 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "#e2e8f0", flex: 1, marginRight: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{change.policy_name || "Unnamed Policy"}</div>
                <span style={{ background: riskBg[change.risk_level], color: riskColors[change.risk_level], borderRadius: 99, padding: "2px 8px", fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }}>{change.risk_level}</span>
              </div>
              <div style={{ fontSize: 11, color: "#475569", marginBottom: 6 }}>
                {intMap[change.integration_id]?.name || "Unknown"} · {change.changed_by || "unknown"}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ background: statusBg[change.status], color: statusColors[change.status], borderRadius: 99, padding: "2px 8px", fontSize: 10, fontWeight: 600 }}>{change.status}</span>
                <span style={{ fontSize: 11, color: "#334155" }}>{change.changed_at ? new Date(change.changed_at).toLocaleDateString() : "—"}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail panel */}
      {selected ? (
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
          {/* Detail header */}
          <div style={{ padding: "20px 28px", borderBottom: "1px solid #1e2a3a", background: "#0d1117", position: "sticky", top: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: "#f1f5f9", marginBottom: 4 }}>{selected.policy_name}</div>
                <div style={{ fontSize: 12, color: "#475569" }}>
                  {intMap[selected.integration_id]?.vendor} {intMap[selected.integration_id]?.product_type}
                  {selected.changed_by && <> · <span style={{ color: "#64748b" }}>{selected.changed_by}</span></>}
                  {selected.changed_at && <> · {new Date(selected.changed_at).toLocaleString()}</>}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, marginLeft: 16 }}>
                <span style={{ background: riskBg[selected.risk_level], color: riskColors[selected.risk_level], borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 700 }}>
                  {selected.risk_level} Risk {selected.risk_score ? `· ${selected.risk_score}/10` : ""}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: 6 }}>
              {["Reviewed","Accepted","Rolled Back","Escalated"].map(s => (
                <button key={s} onClick={() => updateStatus(selected.id, s)}
                  style={{ background: selected.status === s ? statusColors[s] : "#111827", color: selected.status === s ? "white" : "#64748b", border: `1px solid ${selected.status === s ? statusColors[s] : "#1e2a3a"}`, borderRadius: 7, padding: "6px 14px", cursor: "pointer", fontSize: 12, fontWeight: selected.status === s ? 600 : 400, transition: "all 0.15s" }}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div style={{ borderBottom: "1px solid #1e2a3a", display: "flex", padding: "0 28px", background: "#0d1117" }}>
            {tabs.map(({ key, label }) => (
              <button key={key} onClick={() => setActiveTab(key)}
                style={{ background: "none", border: "none", borderBottom: activeTab === key ? "2px solid #6366f1" : "2px solid transparent", color: activeTab === key ? "#6366f1" : "#475569", padding: "12px 16px", cursor: "pointer", fontSize: 13, fontWeight: activeTab === key ? 600 : 400, marginBottom: -1, transition: "color 0.15s" }}>
                {label}
              </button>
            ))}
          </div>

          {/* Tab body */}
          <div style={{ flex: 1, padding: "24px 28px" }}>
            {activeTab === "diff" && selected.diff_summary && (
              <div style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "#64748b" }}>
                📝 {selected.diff_summary}
              </div>
            )}
            <TabContent tab={activeTab} selected={selected} oldSnap={oldSnap} newSnap={newSnap} />
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "#334155" }}>
          <div style={{ fontSize: 48 }}>←</div>
          <div style={{ fontSize: 14 }}>Select a change to inspect</div>
        </div>
      )}
    </div>
  );
}
