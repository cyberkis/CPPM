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

export default function Integrations() {
  const [integrations, setIntegrations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", product_type: "DLP", vendor: "Symantec", api_endpoint: "", api_key_ref: "", sync_interval_minutes: 15, status: "Pending" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Integration.list().then(setIntegrations);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await Integration.create(form);
    const updated = await Integration.list();
    setIntegrations(updated);
    setShowForm(false);
    setForm({ name: "", product_type: "DLP", vendor: "Symantec", api_endpoint: "", api_key_ref: "", sync_interval_minutes: 15, status: "Pending" });
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this integration?")) return;
    await Integration.delete(id);
    setIntegrations(integrations.filter(i => i.id !== id));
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
        <button onClick={() => setShowForm(true)} style={{ background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
          + Add Integration
        </button>
      </div>

      <div style={{ padding: 32 }}>
        {integrations.length === 0 && !showForm ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#64748b" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔌</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: "#94a3b8", marginBottom: 8 }}>No integrations connected</div>
            <div style={{ marginBottom: 24 }}>Start by adding your first security product</div>
            <button onClick={() => setShowForm(true)} style={{ background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "10px 24px", cursor: "pointer", fontWeight: 600 }}>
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
                      <div style={{ fontSize: 12, color: "#64748b" }}>{int.vendor}</div>
                    </div>
                  </div>
                  <span style={{ background: statusColors[int.status] + "22", color: statusColors[int.status], borderRadius: 99, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>{int.status}</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <span style={{ background: "#334155", borderRadius: 6, padding: "3px 8px", fontSize: 12, color: "#94a3b8" }}>{int.product_type}</span>
                  <span style={{ background: "#334155", borderRadius: 6, padding: "3px 8px", fontSize: 12, color: "#94a3b8" }}>Every {int.sync_interval_minutes}m</span>
                </div>
                {int.api_endpoint && (
                  <div style={{ fontSize: 12, color: "#475569", marginBottom: 12, wordBreak: "break-all" }}>{int.api_endpoint}</div>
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
            <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, width: 480, border: "1px solid #334155" }}>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 24, color: "#f1f5f9" }}>Add Integration</div>

              {[
                { label: "Name", key: "name", type: "text", placeholder: "e.g. Symantec DLP Production" },
                { label: "API Endpoint", key: "api_endpoint", type: "text", placeholder: "https://dlp.company.com/api" },
                { label: "API Key / Credential Ref", key: "api_key_ref", type: "text", placeholder: "Vault path or key name" },
                { label: "Sync Interval (minutes)", key: "sync_interval_minutes", type: "number", placeholder: "15" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key} style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={e => setForm({ ...form, [key]: type === "number" ? Number(e.target.value) : e.target.value })}
                    style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }}
                  />
                </div>
              ))}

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

              <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                <button onClick={() => setShowForm(false)} style={{ flex: 1, background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 8, padding: "10px 0", cursor: "pointer", fontWeight: 600 }}>Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.name} style={{ flex: 1, background: "#6366f1", color: "white", border: "none", borderRadius: 8, padding: "10px 0", cursor: "pointer", fontWeight: 600, opacity: saving || !form.name ? 0.6 : 1 }}>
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
