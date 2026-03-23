import { useState, useEffect } from "react";
import { Integration } from "../api/entities";

const PRODUCT_TYPES = ["DLP", "ZTNA", "CWG", "CASB", "EDR", "NGFW", "IAM", "SIEM", "Other"];
const VENDORS = {
  DLP: ["Symantec", "Forcepoint", "Digital Guardian", "Microsoft", "Other"],
  ZTNA: ["Zscaler", "Palo Alto", "Cloudflare", "Cisco", "Other"],
  CWG: ["Zscaler", "Symantec", "Cisco", "Netskope", "Other"],
  CASB: ["Netskope", "Microsoft Defender", "Zscaler", "Palo Alto", "Other"],
  EDR: ["CrowdStrike", "SentinelOne", "Microsoft Defender", "Carbon Black", "Other"],
  NGFW: ["Palo Alto", "Fortinet", "Check Point", "Cisco", "Other"],
  IAM: ["Okta", "Azure AD", "CyberArk", "SailPoint", "Other"],
  SIEM: ["Splunk", "Microsoft Sentinel", "IBM QRadar", "Elastic", "Other"],
  Other: ["Other"],
};
const EMPTY_FORM = { name: "", product_type: "DLP", vendor: "Symantec", api_endpoint: "", username: "", api_key_ref: "", sync_interval_minutes: 15, status: "Pending", metadata: {} };
const typeIcons = { DLP: "🔒", ZTNA: "🌐", CWG: "☁️", CASB: "🛡️", EDR: "🖥️", NGFW: "🔥", IAM: "👤", SIEM: "📊", Other: "🔧" };
const statusColors = { Connected: "#22c55e", Disconnected: "#6b7280", Error: "#ef4444", Pending: "#f59e0b" };
const statusBg = { Connected: "#22c55e15", Disconnected: "#6b728015", Error: "#ef444415", Pending: "#f59e0b15" };

function Nav() {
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
          { href: "/Changes", icon: "🔄", label: "Policy Changes" },
          { href: "/DownloadAgent", icon: "↓", label: "Download Agent" },
        ].map(({ href, icon, label }) => {
          const isActive = typeof window !== "undefined" && window.location.pathname.includes(label.split(" ")[0]);
          return (
            <a key={href} href={href} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 8, marginBottom: 2, textDecoration: "none", background: isActive ? "#1e293b" : "transparent", color: isActive ? "#f1f5f9" : "#64748b", fontSize: 14, fontWeight: isActive ? 600 : 400 }}>
              <span style={{ fontSize: 15 }}>{icon}</span>{label}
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

function FormField({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
      {children}
      {hint && <div style={{ fontSize: 11, color: "#334155", marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

const inputStyle = { width: "100%", background: "#0d1117", border: "1px solid #1e2a3a", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", outline: "none" };

export default function Integrations() {
  const [integrations, setIntegrations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [createdAgent, setCreatedAgent] = useState(null);

  useEffect(() => { Integration.list().then(setIntegrations); }, []);

  const generateKey = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

  const handleSave = async () => {
    setSaving(true);
    const { username, ...rest } = form;
    const agentKey = generateKey();
    const created = await Integration.create({ ...rest, metadata: { username, agent_key: agentKey, last_error: null } });
    setCreatedAgent({ id: created.id, agentKey });
    const updated = await Integration.list();
    setIntegrations(updated);
    setShowForm(false);
    setForm(EMPTY_FORM);
    setTestResult(null);
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this integration?")) return;
    await Integration.delete(id);
    setIntegrations(integrations.filter(i => i.id !== id));
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch("https://untitled-app-2d92abbc.base44.app/functions/symantecDlpSync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test_mode: true, api_endpoint: form.api_endpoint, username: form.username, password: form.api_key_ref }),
      });
      const data = await resp.json();
      setTestResult(data.ok || data.reachable
        ? { success: true, message: "Connection successful! Credentials verified." }
        : { success: false, message: data.error || "Connection failed. Check your credentials." });
    } catch (e) {
      setTestResult({ success: false, message: e.message });
    }
    setTesting(false);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#0d1117", fontFamily: "'Inter',sans-serif", color: "#e2e8f0" }}>
      <Nav />
      <main style={{ flex: 1, overflowY: "auto" }}>
        {/* Top bar */}
        <div style={{ padding: "20px 32px", borderBottom: "1px solid #1e2a3a", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#0d1117", position: "sticky", top: 0, zIndex: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 20, color: "#f1f5f9" }}>Integrations</div>
            <div style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>Manage your connected security products</div>
          </div>
          <button onClick={() => { setForm(EMPTY_FORM); setTestResult(null); setShowForm(true); }}
            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", border: "none", borderRadius: 9, padding: "9px 18px", cursor: "pointer", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
            + Add Integration
          </button>
        </div>

        <div style={{ padding: "28px 32px" }}>
          {integrations.length === 0 ? (
            <div style={{ textAlign: "center", padding: "100px 20px" }}>
              <div style={{ fontSize: 52, marginBottom: 16 }}>🔌</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#94a3b8", marginBottom: 8 }}>No integrations yet</div>
              <div style={{ color: "#475569", marginBottom: 28, fontSize: 14 }}>Connect your first security product to start monitoring policy changes</div>
              <button onClick={() => { setForm(EMPTY_FORM); setTestResult(null); setShowForm(true); }}
                style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", border: "none", borderRadius: 9, padding: "11px 28px", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>
                Connect Symantec DLP
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
              {integrations.map(int => (
                <div key={int.id} style={{ background: "#111827", border: "1px solid #1e2a3a", borderRadius: 14, padding: 22, transition: "border-color 0.2s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ background: "#1e293b", borderRadius: 10, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{typeIcons[int.product_type] || "🔧"}</div>
                      <div>
                        <div style={{ fontWeight: 600, color: "#f1f5f9", fontSize: 15 }}>{int.name}</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>{int.vendor}</div>
                      </div>
                    </div>
                    <span style={{ background: statusBg[int.status], color: statusColors[int.status], borderRadius: 99, padding: "4px 12px", fontSize: 12, fontWeight: 600 }}>{int.status}</span>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                    <span style={{ background: "#1e293b", borderRadius: 6, padding: "3px 10px", fontSize: 12, color: "#64748b" }}>{int.product_type}</span>
                    <span style={{ background: "#1e293b", borderRadius: 6, padding: "3px 10px", fontSize: 12, color: "#64748b" }}>↻ {int.sync_interval_minutes}m</span>
                    {int.metadata?.policies_monitored > 0 && (
                      <span style={{ background: "#6366f115", borderRadius: 6, padding: "3px 10px", fontSize: 12, color: "#6366f1" }}>{int.metadata.policies_monitored} policies</span>
                    )}
                  </div>

                  {int.api_endpoint && (
                    <div style={{ fontSize: 12, color: "#334155", marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>🌐 {int.api_endpoint}</div>
                  )}
                  {int.metadata?.username && (
                    <div style={{ fontSize: 12, color: "#334155", marginBottom: 6 }}>👤 {int.metadata.username}</div>
                  )}
                  {int.last_sync && (
                    <div style={{ fontSize: 11, color: "#1e2a3a", marginBottom: 10 }}>Last sync: {new Date(int.last_sync).toLocaleString()}</div>
                  )}

                  {int.metadata?.last_error && (
                    <div style={{ background: "#ef444410", border: "1px solid #ef444425", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#f87171", marginBottom: 12 }}>
                      ⚠️ {int.metadata.last_error}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                    <button style={{ flex: 1, background: "#1e293b", color: "#94a3b8", border: "1px solid #1e2a3a", borderRadius: 8, padding: "7px 0", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>Edit</button>
                    <button onClick={() => handleDelete(int.id)} style={{ background: "#ef444410", color: "#f87171", border: "1px solid #ef444420", borderRadius: 8, padding: "7px 16px", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal */}
        {showForm && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
            <div style={{ background: "#111827", borderRadius: 16, padding: 32, width: 520, border: "1px solid #1e2a3a", maxHeight: "92vh", overflowY: "auto", boxShadow: "0 25px 60px rgba(0,0,0,0.5)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: "#f1f5f9" }}>Add Integration</div>
                  <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>Connect a security product to start monitoring policy changes</div>
                </div>
                <button onClick={() => { setShowForm(false); setTestResult(null); }}
                  style={{ background: "#1e293b", border: "none", color: "#64748b", borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
                <FormField label="Product Type">
                  <select value={form.product_type} onChange={e => setForm({ ...form, product_type: e.target.value, vendor: VENDORS[e.target.value][0] })} style={inputStyle}>
                    {PRODUCT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </FormField>
                <FormField label="Vendor">
                  <select value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })} style={inputStyle}>
                    {(VENDORS[form.product_type] || VENDORS.Other).map(v => <option key={v}>{v}</option>)}
                  </select>
                </FormField>
              </div>

              <FormField label="Integration Name">
                <input type="text" placeholder="e.g. Symantec DLP Production" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={inputStyle} />
              </FormField>

              <FormField label="Enforce Server URL" hint="Base URL of your Symantec DLP Enforce Server (no trailing slash)">
                <input type="text" placeholder="https://dlp-enforce.company.com" value={form.api_endpoint} onChange={e => setForm({ ...form, api_endpoint: e.target.value })} style={inputStyle} />
              </FormField>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
                <FormField label="API Username" hint="AD users: user:DOMAIN">
                  <input type="text" placeholder="dlp-api-user" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} style={inputStyle} />
                </FormField>
                <FormField label="Password">
                  <input type="password" placeholder="••••••••" value={form.api_key_ref} onChange={e => setForm({ ...form, api_key_ref: e.target.value })} style={inputStyle} />
                </FormField>
              </div>

              <FormField label="Sync Interval (minutes)">
                <input type="number" placeholder="15" min="5" value={form.sync_interval_minutes} onChange={e => setForm({ ...form, sync_interval_minutes: Number(e.target.value) })} style={{ ...inputStyle, width: "50%" }} />
              </FormField>

              {testResult && (
                <div style={{ background: testResult.success ? "#22c55e10" : "#ef444410", border: `1px solid ${testResult.success ? "#22c55e25" : "#ef444425"}`, borderRadius: 8, padding: "10px 14px", fontSize: 13, color: testResult.success ? "#86efac" : "#f87171", marginBottom: 16 }}>
                  {testResult.success ? "✅" : "❌"} {testResult.message}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button onClick={() => { setShowForm(false); setTestResult(null); }}
                  style={{ background: "#1e293b", color: "#94a3b8", border: "1px solid #1e2a3a", borderRadius: 9, padding: "10px 16px", cursor: "pointer", fontWeight: 500, fontSize: 14 }}>
                  Cancel
                </button>
                <button onClick={handleTest} disabled={testing || !form.api_endpoint || !form.username || !form.api_key_ref}
                  style={{ background: "#1e293b", color: "#64748b", border: "1px solid #1e2a3a", borderRadius: 9, padding: "10px 16px", cursor: "pointer", fontWeight: 500, fontSize: 14, opacity: testing ? 0.6 : 1 }}>
                  {testing ? "Testing..." : "Test Connection"}
                </button>
                <button onClick={handleSave} disabled={saving || !form.name || !form.api_endpoint}
                  style={{ flex: 1, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white", border: "none", borderRadius: 9, padding: "10px 0", cursor: "pointer", fontWeight: 600, fontSize: 14, opacity: saving || !form.name ? 0.6 : 1 }}>
                  {saving ? "Saving..." : "Add Integration"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Agent Setup Modal */}
        {createdAgent && (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, backdropFilter:"blur(6px)" }}>
            <div style={{ background:"#111827", borderRadius:18, padding:36, width:560, border:"1px solid #1e2a3a", boxShadow:"0 30px 80px rgba(0,0,0,0.7)" }}>
              <div style={{ textAlign:"center", marginBottom:28 }}>
                <div style={{ fontSize:40, marginBottom:12 }}>🎉</div>
                <div style={{ fontWeight:700, fontSize:18, color:"#f8fafc", marginBottom:6 }}>Integration created!</div>
                <div style={{ fontSize:13, color:"#475569" }}>Copy the credentials below and configure the on-premises agent.</div>
              </div>

              <div style={{ background:"#080c12", border:"1px solid #1e2a3a", borderRadius:12, padding:20, marginBottom:20 }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#475569", textTransform:"uppercase", letterSpacing:"0.7px", marginBottom:14 }}>Agent Configuration</div>
                {[
                  { label:"CPPM_INTEGRATION_ID", value: createdAgent.id },
                  { label:"CPPM_API_KEY",         value: createdAgent.agentKey },
                  { label:"CPPM_ENDPOINT",        value:"https://untitled-app-2d92abbc.base44.app/functions/agentIngest" },
                ].map(({ label, value }) => (
                  <div key={label} style={{ marginBottom:12 }}>
                    <div style={{ fontSize:11, color:"#334155", marginBottom:4 }}>{label}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <code style={{ flex:1, background:"#0d1420", border:"1px solid #1e2a3a", borderRadius:7, padding:"8px 12px", fontSize:12, color:"#a5b4fc", wordBreak:"break-all" }}>{value}</code>
                      <button onClick={() => navigator.clipboard.writeText(value)} style={{ background:"#1e293b", border:"1px solid #1e2a3a", borderRadius:7, padding:"8px 10px", cursor:"pointer", fontSize:12, color:"#64748b", flexShrink:0 }}>Copy</button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background:"rgba(251,191,36,0.06)", border:"1px solid rgba(251,191,36,0.15)", borderRadius:10, padding:"12px 16px", fontSize:12, color:"#fcd34d", marginBottom:20, display:"flex", gap:8 }}>
                <span style={{ flexShrink:0 }}>⚠️</span>
                <span>Save the API key — it won't be shown again. Paste these values into your <code style={{color:"#fbbf24"}}>cppm_agent.ini</code> file on your on-prem server.</span>
              </div>

              <div style={{ fontSize:12, color:"#334155", marginBottom:20 }}>
                <div style={{ fontWeight:600, color:"#475569", marginBottom:8 }}>Quick start on your server:</div>
                <div style={{ background:"#080c12", borderRadius:8, padding:"12px 14px", fontFamily:"monospace", lineHeight:2, border:"1px solid #1e2a3a" }}>
                  <div style={{ color:"#6ee7b7" }}># Linux</div>
                  <div style={{ color:"#94a3b8" }}>./cppm-agent-linux-amd64 --test</div>
                  <div style={{ color:"#94a3b8" }}>./cppm-agent-linux-amd64 --daemon</div>
                  <div style={{ color:"#64748b", marginTop:8 }}># Install as systemd service</div>
                  <div style={{ color:"#94a3b8" }}>sudo ./cppm-agent-linux-amd64 --install</div>
                </div>
              </div>

              <button onClick={() => setCreatedAgent(null)} style={{ width:"100%", background:"linear-gradient(135deg,#4f46e5,#7c3aed)", color:"white", border:"none", borderRadius:9, padding:"11px", cursor:"pointer", fontWeight:600, fontSize:14 }}>
                Got it — close
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
