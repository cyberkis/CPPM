import { useState, useEffect } from "react";
import { Integration, PolicyChangeEvent } from "../api/entities";

const riskColors = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#22c55e",
  Info: "#3b82f6",
};

const statusColors = {
  Connected: "#22c55e",
  Disconnected: "#6b7280",
  Error: "#ef4444",
  Pending: "#eab308",
};

export default function Dashboard() {
  const [integrations, setIntegrations] = useState([]);
  const [recentChanges, setRecentChanges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      Integration.list(),
      PolicyChangeEvent.list({ limit: 10, sort: "-changed_at" }),
    ]).then(([ints, changes]) => {
      setIntegrations(ints);
      setRecentChanges(changes);
      setLoading(false);
    });
  }, []);

  const riskCounts = recentChanges.reduce((acc, c) => {
    acc[c.risk_level] = (acc[c.risk_level] || 0) + 1;
    return acc;
  }, {});

  const newCount = recentChanges.filter((c) => c.status === "New").length;

  if (loading) {
    return (
      <div style={{ background: "#0f172a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#94a3b8", fontSize: 18 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{ background: "#0f172a", minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: "#e2e8f0" }}>
      {/* Header */}
      <div style={{ background: "#1e293b", borderBottom: "1px solid #334155", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: "#6366f1", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🛡️</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#f1f5f9" }}>PolicyGuard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>Security Policy Posture Management</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/Integrations" style={{ background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", textDecoration: "none", fontSize: 14 }}>Integrations</a>
          <a href="/Changes" style={{ background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", textDecoration: "none", fontSize: 14 }}>
            Policy Changes
            {newCount > 0 && <span style={{ background: "#ef4444", borderRadius: 99, padding: "1px 7px", fontSize: 11, marginLeft: 6 }}>{newCount}</span>}
          </a>
        </div>
      </div>

      <div style={{ padding: "32px" }}>
        {/* Stats Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
          {[
            { label: "Connected Integrations", value: integrations.filter(i => i.status === "Connected").length, icon: "🔗", color: "#22c55e" },
            { label: "Unreviewed Changes", value: newCount, icon: "🔔", color: "#f97316" },
            { label: "Critical Risks", value: riskCounts["Critical"] || 0, icon: "🚨", color: "#ef4444" },
            { label: "Total Integrations", value: integrations.length, icon: "🧩", color: "#6366f1" },
          ].map((stat, i) => (
            <div key={i} style={{ background: "#1e293b", borderRadius: 12, padding: "20px 24px", border: "1px solid #334155" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{stat.icon}</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {/* Integrations Status */}
          <div style={{ background: "#1e293b", borderRadius: 12, border: "1px solid #334155", padding: 24 }}>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 16, color: "#f1f5f9" }}>Integration Status</div>
            {integrations.length === 0 ? (
              <div style={{ color: "#64748b", textAlign: "center", padding: "32px 0" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🔌</div>
                <div>No integrations yet</div>
                <a href="/Integrations" style={{ color: "#6366f1", fontSize: 13, marginTop: 8, display: "inline-block" }}>Add your first integration →</a>
              </div>
            ) : (
              integrations.map((int) => (
                <div key={int.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #334155" }}>
                  <div>
                    <div style={{ fontWeight: 500, color: "#f1f5f9" }}>{int.name}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{int.vendor} · {int.product_type}</div>
                  </div>
                  <span style={{ background: statusColors[int.status] + "22", color: statusColors[int.status], borderRadius: 99, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>{int.status}</span>
                </div>
              ))
            )}
          </div>

          {/* Recent Changes */}
          <div style={{ background: "#1e293b", borderRadius: 12, border: "1px solid #334155", padding: 24 }}>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 16, color: "#f1f5f9" }}>Recent Policy Changes</div>
            {recentChanges.length === 0 ? (
              <div style={{ color: "#64748b", textAlign: "center", padding: "32px 0" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                <div>No policy changes detected yet</div>
              </div>
            ) : (
              recentChanges.slice(0, 6).map((change) => (
                <div key={change.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #334155" }}>
                  <div>
                    <div style={{ fontWeight: 500, color: "#f1f5f9", fontSize: 14 }}>{change.policy_name}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{change.changed_by} · {change.changed_at ? new Date(change.changed_at).toLocaleDateString() : "—"}</div>
                  </div>
                  <span style={{ background: riskColors[change.risk_level] + "22", color: riskColors[change.risk_level], borderRadius: 99, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>{change.risk_level}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
