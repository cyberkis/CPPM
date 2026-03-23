import { useState, useEffect } from "react";
import { PolicyChangeEvent, Integration, PolicySnapshot } from "../api/entities";

const riskColors = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e", Info: "#3b82f6" };
const statusColors = { New: "#6366f1", Reviewed: "#3b82f6", Accepted: "#22c55e", "Rolled Back": "#8b5cf6", Escalated: "#ef4444" };

function DiffViewer({ oldSnap, newSnap }) {
  if (!oldSnap || !newSnap) return <div style={{ color: "#64748b", padding: 16 }}>Snapshot data not available</div>;

  const oldData = typeof oldSnap.raw_json === "string" ? JSON.parse(oldSnap.raw_json || "{}") : (oldSnap.snapshot_data || {});
  const newData = typeof newSnap.raw_json === "string" ? JSON.parse(newSnap.raw_json || "{}") : (newSnap.snapshot_data || {});

  const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
  const diffs = [];

  allKeys.forEach(key => {
    const oldVal = JSON.stringify(oldData[key]);
    const newVal = JSON.stringify(newData[key]);
    if (oldVal !== newVal) {
      diffs.push({ key, old: oldData[key], new: newData[key] });
    }
  });

  if (diffs.length === 0) return <div style={{ color: "#64748b", padding: 16 }}>No differences found</div>;

  return (
    <div style={{ fontFamily: "monospace", fontSize: 13 }}>
      {diffs.map(({ key, old: o, n }) => (
        <div key={key} style={{ marginBottom: 12 }}>
          <div style={{ color: "#94a3b8", fontWeight: 600, marginBottom: 4 }}>{key}</div>
          <div style={{ background: "#7f1d1d33", border: "1px solid #ef444433", borderRadius: 6, padding: "8px 12px", color: "#fca5a5", marginBottom: 4 }}>
            - {JSON.stringify(o, null, 2)}
          </div>
          <div style={{ background: "#14532d33", border: "1px solid #22c55e33", borderRadius: 6, padding: "8px 12px", color: "#86efac" }}>
            + {JSON.stringify(n, null, 2)}
          </div>
        </div>
      ))}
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
    Promise.all([
      PolicyChangeEvent.list({ sort: "-changed_at" }),
      Integration.list(),
    ]).then(([c, i]) => {
      setChanges(c);
      setIntegrations(i);
      setLoading(false);
    });
  }, []);

  const selectChange = async (change) => {
    setSelected(change);
    setOldSnap(null);
    setNewSnap(null);
    setActiveTab("diff");
    if (change.previous_snapshot_id) {
      PolicySnapshot.get(change.previous_snapshot_id).then(setOldSnap).catch(() => {});
    }
    if (change.new_snapshot_id) {
      PolicySnapshot.get(change.new_snapshot_id).then(setNewSnap).catch(() => {});
    }
  };

  const updateStatus = async (id, status) => {
    await PolicyChangeEvent.update(id, { status });
    setChanges(changes.map(c => c.id === id ? { ...c, status } : c));
    if (selected?.id === id) setSelected({ ...selected, status });
  };

  const intMap = Object.fromEntries(integrations.map(i => [i.id, i]));
  const filtered = changes.filter(c =>
    (filterRisk === "All" || c.risk_level === filterRisk) &&
    (filterStatus === "All" || c.status === filterStatus)
  );

  if (loading) return (
    <div style={{ background: "#0f172a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "#94a3b8" }}>Loading...</div>
    </div>
  );

  return (
    <div style={{ background: "#0f172a", minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: "#e2e8f0", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: "#1e293b", borderBottom: "1px solid #334155", padding: "16px 32px", display: "flex", alignItems: "center", gap: 16 }}>
        <a href="/Dashboard" style={{ color: "#64748b", textDecoration: "none", fontSize: 14 }}>← Dashboard</a>
        <div style={{ color: "#334155" }}>|</div>
        <div style={{ fontWeight: 600, fontSize: 16, color: "#f1f5f9" }}>Policy Changes</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <select value={filterRisk} onChange={e => setFilterRisk(e.target.value)}
            style={{ background: "#334155", border: "none", borderRadius: 6, padding: "6px 10px", color: "#e2e8f0", fontSize: 13 }}>
            <option value="All">All Risks</option>
            {["Critical","High","Medium","Low","Info"].map(r => <option key={r}>{r}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ background: "#334155", border: "none", borderRadius: 6, padding: "6px 10px", color: "#e2e8f0", fontSize: 13 }}>
            <option value="All">All Statuses</option>
            {["New","Reviewed","Accepted","Rolled Back","Escalated"].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Left: Changes List */}
        <div style={{ width: 360, borderRight: "1px solid #334155", overflowY: "auto", flexShrink: 0 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", color: "#64748b" }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📋</div>
              <div>No changes found</div>
            </div>
          ) : filtered.map(change => (
            <div key={change.id}
              onClick={() => selectChange(change)}
              style={{ padding: "16px 20px", borderBottom: "1px solid #1e293b", cursor: "pointer", background: selected?.id === change.id ? "#1e293b" : "transparent", transition: "background 0.15s" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#f1f5f9", flex: 1, marginRight: 8 }}>{change.policy_name || "Unnamed Policy"}</div>
                <span style={{ background: riskColors[change.risk_level] + "22", color: riskColors[change.risk_level], borderRadius: 99, padding: "2px 8px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{change.risk_level}</span>
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>
                {intMap[change.integration_id]?.name || "Unknown"} · {change.changed_by || "Unknown user"}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ background: statusColors[change.status] + "22", color: statusColors[change.status], borderRadius: 99, padding: "2px 8px", fontSize: 11 }}>{change.status}</span>
                <span style={{ fontSize: 11, color: "#475569" }}>{change.changed_at ? new Date(change.changed_at).toLocaleDateString() : "—"}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Detail Panel */}
        {selected ? (
          <div style={{ flex: 1, overflowY: "auto", padding: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 22, color: "#f1f5f9", marginBottom: 4 }}>{selected.policy_name}</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>
                  {intMap[selected.integration_id]?.vendor} {intMap[selected.integration_id]?.product_type} · Changed by {selected.changed_by || "unknown"} · {selected.changed_at ? new Date(selected.changed_at).toLocaleString() : "—"}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <span style={{ background: riskColors[selected.risk_level] + "22", color: riskColors[selected.risk_level], borderRadius: 8, padding: "6px 14px", fontSize: 14, fontWeight: 700 }}>{selected.risk_level} Risk {selected.risk_score ? `(${selected.risk_score}/10)` : ""}</span>
              </div>
            </div>

            {/* Status Actions */}
            <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
              {["Reviewed","Accepted","Rolled Back","Escalated"].map(s => (
                <button key={s} onClick={() => updateStatus(selected.id, s)}
                  style={{ background: selected.status === s ? statusColors[s] : "#334155", color: selected.status === s ? "white" : "#94a3b8", border: "none", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>
                  {s}
                </button>
              ))}
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 0, marginBottom: 20, borderBottom: "1px solid #334155" }}>
              {[["diff", "📊 Diff"], ["analysis", "🤖 AI Analysis"], ["recommendations", "💡 Recommendations"], ["rollback", "↩️ Rollback"]].map(([tab, label]) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  style={{ background: "none", border: "none", borderBottom: activeTab === tab ? "2px solid #6366f1" : "2px solid transparent", color: activeTab === tab ? "#6366f1" : "#64748b", padding: "8px 16px", cursor: "pointer", fontSize: 14, fontWeight: activeTab === tab ? 600 : 400, marginBottom: -1 }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 24, border: "1px solid #334155" }}>
              {activeTab === "diff" && (
                <div>
                  {selected.diff_summary && (
                    <div style={{ background: "#334155", borderRadius: 8, padding: "12px 16px", marginBottom: 16, color: "#94a3b8", fontSize: 14 }}>
                      {selected.diff_summary}
                    </div>
                  )}
                  <DiffViewer oldSnap={oldSnap} newSnap={newSnap} />
                </div>
              )}
              {activeTab === "analysis" && (
                <div style={{ whiteSpace: "pre-wrap", color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>
                  {selected.ai_analysis || "No AI analysis available yet. The analysis will appear here once the change is processed."}
                </div>
              )}
              {activeTab === "recommendations" && (
                <div style={{ whiteSpace: "pre-wrap", color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>
                  {selected.recommendations || "No recommendations available yet."}
                </div>
              )}
              {activeTab === "rollback" && (
                <div style={{ whiteSpace: "pre-wrap", color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>
                  {selected.rollback_steps || "No rollback instructions available yet."}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>👈</div>
              <div>Select a change to view details</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
