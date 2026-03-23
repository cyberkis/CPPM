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

const EMPTY_FORM = {
  name: "", product_type: "DLP", vendor: "Symantec",
  api_endpoint: "", username: "", api_key_ref: "",
  sync_interval_minutes: 15, status: "Pending", metadata: {}
};

export default function Integrations() {
  const [integrations, setIntegrations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    Integration.list().then(setIntegrations);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const { username, ...rest } = form;
    await Integration.create({
      ...rest,
      metadata: { username, last_error: null }
    });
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

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch(`https://untitled-app-2d92abbc.base44.app/functions/symantecDlpSync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          test_mode: true,
          api_endpoint: form.api_endpoint,
          username: form.username,
          password: form.api_key_ref,
        }),
      });
      const data = await resp.json();
      if (data.ok || data.reachable) {
        setTestResult({ success: true, message: "Connection successful!" });
      } else {
        setTestResult({ success: false, message: data.error || "Connection failed" });
      }
    } catch (e) {
      setTestResult({ success: false, message: e.message });
    }
    setTesting(false);
  };

  const openAddForm = () => {
    setForm(EMPTY_FORM);
    setTestResult(null);
    setShowForm(true);
  };

  const statusColors = { Connected: "#22c55e", Disconnected: "#6b7280", Error: "#ef4444", Pending: "#eab308" };
  const typeIcons = { DLP: "🔒", ZTNA: "🌐", CWG: "☁️", CASB: "🛡️", EDR: "🖥️", NGFW: "🔥", IAM: "👤", SIEM: "📊", Other: "🔧" };

  return (
    <div style={{ background: "#0f172a", minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: "#e2e8f0" }}>
      {/* Header */}
      <div style={{ background: "#1e293b", borderBottom: "1px solid #334155", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a href="/Dashboard" style={{ color: "#64748b", textDecoration: "none", fontSize: 14 }}>← Dashboard</a>
          <div style={{ color: "#334155" }}>|</div>
          <div style={{ fontWeight: 600, fontSize: 16, color: "#f1f5f9" }}>Integrations</div>
        </div>
        <button onClick={openAddForm} style={{ background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
          + Add Integration
        </button>
      </div>

      <div style={{ padding: 32 }}>
        {integrations.length === 0 && !showForm ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#64748b" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔌</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: "#94a3b8", marginBottom: 8 }}>No integrations connected</div>
            <div style={{ marginBottom: 24 }}>Start by adding your first security product</div>
            <button onClick={openAddForm} style={{ background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "10px 24px", cursor: "pointer", fontWeight: 600 }}>
              Add Symantec DLP
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {integrations.map((int) => (
              <div key={int.id} style={{ background: "#1e293b", borderRadius: 12, border: "1px solid #334155", padding: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 28 }}>{typeIcons[int.product_type] || "🔧"}</div>
                    <div>
                      <div style={{ fontWeight: 600, color: "#f1f5f9" }}>{int.name}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{int.vendor} · {int.product_type}</div>
                    </div>
                  </div>
                  <span style={{ background: statusColors[int.status] + "22", color: statusColors[int.status], borderRadius: 99, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>{int.status}</span>
                </div>

                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <span style={{ background: "#334155", borderRadius: 6, padding: "3px 8px", fontSize: 12, color: "#94a3b8" }}>Sync every {int.sync_interval_minutes}m</span>
                  {int.metadata?.policies_monitored && (
                    <span style={{ background: "#334155", borderRadius: 6, padding: "3px 8px", fontSize: 12, color: "#94a3b8" }}>{int.metadata.policies_monitored} policies</span>
                  )}
                </div>

                {int.api_endpoint && (
                  <div style={{ fontSize: 12, color: "#475569", marginBottom: 8, wordBreak: "break-all" }}>{int.api_endpoint}</div>
                )}

                {int.metadata?.username && (
                  <div style={{ fontSize: 12, color: "#475569", marginBottom: 8 }}>👤 {int.metadata.username}</div>
                )}

                {int.last_sync && (
                  <div style={{ fontSize: 11, color: "#334155", marginBottom: 12 }}>
                    Last sync: {new Date(int.last_sync).toLocaleString()}
                  </div>
                )}

                {int.metadata?.last_error && (
                  <div style={{ background: "#7f1d1d33", border: "1px solid #ef444433", borderRadius: 6, padding: "8px 10px", fontSize: 12, color: "#fca5a5", marginBottom: 12 }}>
                    ⚠️ {int.metadata.last_error}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  <button style={{ flex: 1, background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 6, padding: "6px 0", cursor: "pointer", fontSize: 13 }}>Edit</button>
                  <button onClick={() => handleDelete(int.id)} style={{ background: "#7f1d1d", color: "#fca5a5", border: "none", borderRadius: 6, padding: "6px 12px", cursor: "pointer", fontSize: 13 }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Form Modal */}
        {showForm && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
            <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, width: 500, border: "1px solid #334155", maxHeight: "90vh", overflowY: "auto" }}>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6, color: "#f1f5f9" }}>Add Integration</div>
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 24 }}>Connect a security product to start monitoring policy changes</div>

              {/* Product Type + Vendor */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Product Type</label>
                  <select value={form.product_type} onChange={e => setForm({ ...form, product_type: e.target.value, vendor: VENDORS[e.target.value][0] })}
                    style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14 }}>
                    {PRODUCT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Vendor</label>
                  <select value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })}
                    style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14 }}>
                    {(VENDORS[form.product_type] || VENDORS.Other).map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>
              </div>

              {/* Name */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Integration Name</label>
                <input type="text" placeholder="e.g. Symantec DLP Production"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
              </div>

              {/* API Endpoint */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Enforce Server URL</label>
                <input type="text" placeholder="https://dlp-enforce.company.com"
                  value={form.api_endpoint} onChange={e => setForm({ ...form, api_endpoint: e.target.value })}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>Base URL of your Symantec DLP Enforce Server (no trailing slash)</div>
              </div>

              {/* Username + Password side by side */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>API Username</label>
                  <input type="text" placeholder="dlp-api-user"
                    value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
                    style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                  <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>AD users: user:DOMAIN</div>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Password</label>
                  <input type="password" placeholder="••••••••"
                    value={form.api_key_ref} onChange={e => setForm({ ...form, api_key_ref: e.target.value })}
                    style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
              </div>

              {/* Sync Interval */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Sync Interval (minutes)</label>
                <input type="number" placeholder="15" min="5"
                  value={form.sync_interval_minutes} onChange={e => setForm({ ...form, sync_interval_minutes: Number(e.target.value) })}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
              </div>

              {/* Test result */}
              {testResult && (
                <div style={{ background: testResult.success ? "#14532d33" : "#7f1d1d33", border: `1px solid ${testResult.success ? "#22c55e33" : "#ef444433"}`, borderRadius: 8, padding: "10px 14px", fontSize: 13, color: testResult.success ? "#86efac" : "#fca5a5", marginBottom: 16 }}>
                  {testResult.success ? "✅" : "❌"} {testResult.message}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => { setShowForm(false); setTestResult(null); }}
                  style={{ background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 8, padding: "10px 16px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
                  Cancel
                </button>
                <button onClick={handleTestConnection} disabled={testing || !form.api_endpoint || !form.username || !form.api_key_ref}
                  style={{ background: "#0f172a", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, padding: "10px 16px", cursor: "pointer", fontWeight: 600, fontSize: 14, opacity: testing ? 0.6 : 1 }}>
                  {testing ? "Testing..." : "Test Connection"}
                </button>
                <button onClick={handleSave} disabled={saving || !form.name || !form.api_endpoint}
                  style={{ flex: 1, background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "10px 0", cursor: "pointer", fontWeight: 600, fontSize: 14, opacity: saving || !form.name ? 0.6 : 1 }}>
                  {saving ? "Saving..." : "Add Integration"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
