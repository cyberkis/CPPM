import { useState, useEffect } from "react";
import { Integration, PolicyChangeEvent } from "../api/entities";

const riskColors = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e", Info: "#3b82f6" };
const riskBg = { Critical: "#ef444415", High: "#f9731615", Medium: "#eab30815", Low: "#22c55e15", Info: "#3b82f615" };
const statusColors = { Connected: "#22c55e", Disconnected: "#6b7280", Error: "#ef4444", Pending: "#f59e0b" };
const statusBg = { Connected: "#22c55e15", Disconnected: "#6b728015", Error: "#ef444415", Pending: "#f59e0b15" };
const typeIcons = { DLP: "🔒", ZTNA: "🌐", CWG: "☁️", CASB: "🛡️", EDR: "🖥️", NGFW: "🔥", IAM: "👤", SIEM: "📊", Other: "🔧" };

function Nav({ active }) {
  const newCount = active;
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
          { href: "/Dashboard", icon: "⬛", label: "Dashboard", emoji: "▣" },
          { href: "/Integrations", icon: "🔌", label: "Integrations" },
          { href: "/Changes", icon: "🔄", label: "Policy Changes", badge: active },
          { href: "/DownloadAgent", icon: "↓", label: "Download Agent" },
        ].map(({ href, icon, label, badge }) => {
          const isActive = typeof window !== "undefined" && window.location.pathname.includes(label.split(" ")[0]);
          return (
            <a key={href} href={href} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "9px 12px", borderRadius: 8, marginBottom: 2, textDecoration: "none",
              background: isActive ? "#1e293b" : "transparent",
              color: isActive ? "#f1f5f9" : "#64748b",
              fontSize: 14, fontWeight: isActive ? 600 : 400,
              transition: "all 0.15s"
            }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 15 }}>{icon}</span>{label}
              </span>
              {badge > 0 && <span style={{ background: "#ef4444", color: "white", borderRadius: 99, padding: "1px 7px", fontSize: 11, fontWeight: 700 }}>{badge}</span>}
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

export default function Dashboard() {
  const [integrations, setIntegrations] = useState([]);
  const [recentChanges, setRecentChanges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      Integration.list(),
      PolicyChangeEvent.list({ limit: 20, sort: "-changed_at" }),
    ]).then(([ints, changes]) => {
      setIntegrations(ints);
      setRecentChanges(changes);
      setLoading(false);
    });
  }, []);

  const newCount = recentChanges.filter(c => c.status === "New").length;
  const riskCounts = recentChanges.reduce((acc, c) => { acc[c.risk_level] = (acc[c.risk_level] || 0) + 1; return acc; }, {});
  const connectedCount = integrations.filter(i => i.status === "Connected").length;

  if (loading) return (
    <div style={{ background: "#0d1117", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter',sans-serif" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 32, marginBottom: 12, animation: "spin 1s linear infinite" }}>⟳</div>
        <div style={{ color: "#475569", fontSize: 14 }}>Loading cPPM...</div>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#0d1117", fontFamily: "'Inter',sans-serif", color: "#e2e8f0" }}>
      <Nav active={newCount} />
      <main style={{ flex: 1, overflowY: "auto" }}>
        {/* Top bar */}
        <div style={{ padding: "20px 32px", borderBottom: "1px solid #1e2a3a", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#0d1117", position: "sticky", top: 0, zIndex: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 20, color: "#f1f5f9" }}>Dashboard</div>
            <div style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>Centralized Policy Posture Management</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: 12, color: "#475569" }}>{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
          </div>
        </div>

        <div style={{ padding: "28px 32px" }}>
          {/* Stat Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
            {[
              { label: "Connected", sublabel: "Integrations", value: connectedCount, total: integrations.length, icon: "🔗", color: "#22c55e", bg: "#22c55e10" },
              { label: "Unreviewed", sublabel: "Policy Changes", value: newCount, icon: "🔔", color: "#f97316", bg: "#f9731610" },
              { label: "Critical", sublabel: "Risk Events", value: riskCounts["Critical"] || 0, icon: "🚨", color: "#ef4444", bg: "#ef444410" },
              { label: "High", sublabel: "Risk Events", value: riskCounts["High"] || 0, icon: "⚠️", color: "#f97316", bg: "#f9731610" },
            ].map((s, i) => (
              <div key={i} style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 14, padding: "20px 22px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 16, right: 16, fontSize: 22, opacity: 0.6 }}>{s.icon}</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                {s.total !== undefined && <div style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>of {s.total} total</div>}
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8" }}>{s.label}</div>
                  <div style={{ fontSize: 12, color: "#334155" }}>{s.sublabel}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Risk bar */}
          {recentChanges.length > 0 && (
            <div style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 14, padding: "18px 24px", marginBottom: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#94a3b8" }}>Risk Distribution <span style={{ color: "#334155", fontWeight: 400 }}>— last {recentChanges.length} changes</span></div>
                <a href="/Changes" style={{ fontSize: 12, color: "#6366f1", textDecoration: "none" }}>View all →</a>
              </div>
              <div style={{ display: "flex", gap: 20 }}>
                {["Critical","High","Medium","Low","Info"].map(r => (
                  <div key={r} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: riskColors[r] }} />
                    <span style={{ fontSize: 13, color: "#64748b" }}>{r}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: riskColors[r] }}>{riskCounts[r] || 0}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", height: 6, borderRadius: 99, overflow: "hidden", marginTop: 14, gap: 2 }}>
                {["Critical","High","Medium","Low","Info"].map(r => {
                  const pct = recentChanges.length ? ((riskCounts[r] || 0) / recentChanges.length) * 100 : 0;
                  return pct > 0 ? <div key={r} style={{ width: `${pct}%`, background: riskColors[r], borderRadius: 99 }} /> : null;
                })}
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 20 }}>
            {/* Integrations panel */}
            <div style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e2a3a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#94a3b8" }}>Integrations</div>
                <a href="/Integrations" style={{ fontSize: 12, color: "#6366f1", textDecoration: "none" }}>Manage →</a>
              </div>
              {integrations.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#334155" }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>🔌</div>
                  <div style={{ fontSize: 13 }}>No integrations connected</div>
                  <a href="/Integrations" style={{ color: "#6366f1", fontSize: 13, marginTop: 8, display: "inline-block" }}>Add one →</a>
                </div>
              ) : integrations.map((int, idx) => (
                <div key={int.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 20px", borderBottom: idx < integrations.length - 1 ? "1px solid #1e2a3a" : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ background: "#1e293b", borderRadius: 8, width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{typeIcons[int.product_type] || "🔧"}</div>
                    <div>
                      <div style={{ fontWeight: 500, color: "#e2e8f0", fontSize: 13 }}>{int.name}</div>
                      <div style={{ fontSize: 11, color: "#475569" }}>{int.vendor} · {int.product_type}</div>
                    </div>
                  </div>
                  <span style={{ background: statusBg[int.status], color: statusColors[int.status], borderRadius: 99, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>{int.status}</span>
                </div>
              ))}
            </div>

            {/* Recent Changes panel */}
            <div style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e2a3a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#94a3b8" }}>Recent Policy Changes</div>
                <a href="/Changes" style={{ fontSize: 12, color: "#6366f1", textDecoration: "none" }}>View all →</a>
              </div>
              {recentChanges.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#334155" }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>📋</div>
                  <div style={{ fontSize: 13 }}>No policy changes detected yet</div>
                </div>
              ) : recentChanges.slice(0, 7).map((change, idx) => (
                <a key={change.id} href="/Changes" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: idx < 6 ? "1px solid #1e2a3a" : "none", textDecoration: "none", transition: "background 0.12s" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, color: "#e2e8f0", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{change.policy_name || "Unnamed Policy"}</div>
                    <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{change.changed_by || "unknown"} · {change.changed_at ? new Date(change.changed_at).toLocaleDateString() : "—"}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, marginLeft: 12 }}>
                    {change.status === "New" && <span style={{ background: "#6366f115", color: "#6366f1", borderRadius: 99, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>NEW</span>}
                    <span style={{ background: riskBg[change.risk_level], color: riskColors[change.risk_level], borderRadius: 99, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>{change.risk_level}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
