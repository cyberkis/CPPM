import { useState } from "react";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #080c12; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #1e2a3a; border-radius: 99px; }
  .nav-link:hover { background: rgba(255,255,255,0.04) !important; color: #94a3b8 !important; }
  .dl-card { transition: border-color 0.2s, transform 0.15s, box-shadow 0.2s; cursor: pointer; }
  .dl-card:hover { border-color: #4f46e5 !important; transform: translateY(-2px); box-shadow: 0 8px 32px rgba(99,102,241,0.12) !important; }
  .dl-card.active { border-color: #6366f1 !important; box-shadow: 0 0 0 1px #6366f1, 0 8px 32px rgba(99,102,241,0.15) !important; }
  .copy-btn { transition: background 0.15s, color 0.15s; }
  .copy-btn:hover { background: #1e2a3a !important; color: #e2e8f0 !important; }
  .dl-btn { transition: opacity 0.15s, transform 0.1s; }
  .dl-btn:hover { opacity: 0.9; transform: translateY(-1px); }
  .dl-btn:active { transform: translateY(0); }
  .pulse { animation: pulse 2s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .fade-in { animation: fadeIn 0.25s ease forwards; }
  .step-num { font-family: 'JetBrains Mono', monospace; }
`;

const VERSION = "1.0.0";
const INGEST_URL = "https://untitled-app-2d92abbc.base44.app/functions/agentIngest";

const PLATFORMS = [
  {
    id: "linux-amd64",
    label: "Linux",
    arch: "x86_64 (amd64)",
    icon: "🐧",
    file: `cppm-agent-linux-amd64`,
    ext: "",
    badge: "Recommended",
    badgeColor: "#34d399",
    installCmd: "sudo ./cppm-agent-linux-amd64 --install",
    runCmd: "./cppm-agent-linux-amd64 --daemon",
    testCmd: "./cppm-agent-linux-amd64 --test",
    serviceType: "systemd",
  },
  {
    id: "linux-arm64",
    label: "Linux",
    arch: "ARM64",
    icon: "🐧",
    file: `cppm-agent-linux-arm64`,
    ext: "",
    badge: null,
    installCmd: "sudo ./cppm-agent-linux-arm64 --install",
    runCmd: "./cppm-agent-linux-arm64 --daemon",
    testCmd: "./cppm-agent-linux-arm64 --test",
    serviceType: "systemd",
  },
  {
    id: "windows-amd64",
    label: "Windows",
    arch: "x64",
    icon: "🪟",
    file: `cppm-agent-windows-amd64.exe`,
    ext: ".exe",
    badge: null,
    installCmd: ".\\cppm-agent-windows-amd64.exe --install",
    runCmd: ".\\cppm-agent-windows-amd64.exe --daemon",
    testCmd: ".\\cppm-agent-windows-amd64.exe --test",
    serviceType: "Windows Service",
  },
];

const INI_TEMPLATE = `[agent]
; ── Symantec DLP Enforce Server ─────────────────────────────────────────────
dlp_base_url         = https://dlp-enforce.company.com
dlp_username         = svc-cppm
dlp_password         = CHANGE_ME
dlp_verify_ssl       = true

; ── cPPM Cloud ───────────────────────────────────────────────────────────────
cppm_endpoint        = ${INGEST_URL}
cppm_api_key         = PASTE_YOUR_API_KEY_HERE
cppm_integration_id  = PASTE_YOUR_INTEGRATION_ID_HERE

; ── Behaviour ────────────────────────────────────────────────────────────────
sync_interval_seconds = 900
batch_size            = 50
log_file              = cppm_agent.log`;

function Sidebar() {
  const path = typeof window !== "undefined" ? window.location.pathname : "";
  const links = [
    { href: "/Dashboard",     icon: "#",  label: "Dashboard" },
    { href: "/Integrations",  icon: "◈",  label: "Integrations" },
    { href: "/Changes",       icon: "⟳",  label: "Policy Changes" },
    { href: "/DownloadAgent", icon: "↓",  label: "Download Agent" },
  ];
  return (
    <aside style={{ width: 232, background: "#080c12", borderRight: "1px solid #0f1923", display: "flex", flexDirection: "column", minHeight: "100vh", flexShrink: 0 }}>
      <div style={{ padding: "28px 20px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 36 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, boxShadow: "0 0 20px rgba(99,102,241,0.3)" }}>🛡️</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#f8fafc" }}>cPPM</div>
            <div style={{ fontSize: 10, color: "#334155", letterSpacing: "0.8px", textTransform: "uppercase", marginTop: 1 }}>Centralized Policy Posture Management</div>
          </div>
        </div>
        <div style={{ fontSize: 10, color: "#1e2a3a", textTransform: "uppercase", letterSpacing: "1.2px", marginBottom: 6, padding: "0 8px" }}>Menu</div>
        {links.map(({ href, icon, label }) => {
          const active = path.includes(label.replace(/\s/g, ""));
          return (
            <a key={href} href={href} className="nav-link" style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 10px", borderRadius: 8, marginBottom: 1, textDecoration: "none", background: active ? "rgba(99,102,241,0.1)" : "transparent", color: active ? "#a5b4fc" : "#475569", fontSize: 13, fontWeight: active ? 600 : 400, border: active ? "1px solid rgba(99,102,241,0.2)" : "1px solid transparent" }}>
              <span style={{ fontSize: 14, color: active ? "#6366f1" : "#2d3f55", fontFamily: "monospace", fontWeight: 700 }}>{icon}</span>{label}
            </a>
          );
        })}
      </div>
      <div style={{ marginTop: "auto", padding: "16px 20px", borderTop: "1px solid #0f1923" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
          <div className="pulse" style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399" }} />
          <span style={{ fontSize: 11, color: "#34d399", fontWeight: 500 }}>All systems active</span>
        </div>
        <div style={{ fontSize: 11, color: "#1e2a3a" }}>Auto-syncing every 15 min</div>
      </div>
    </aside>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button className="copy-btn" onClick={copy} style={{ background: "#0f1923", border: "1px solid #1e2a3a", borderRadius: 7, padding: "5px 12px", cursor: "pointer", fontSize: 11, color: copied ? "#34d399" : "#475569", fontWeight: 500, flexShrink: 0, transition: "all 0.15s" }}>
      {copied ? "✓ Copied" : "Copy"}
    </button>
  );
}

function CodeBlock({ code, label }) {
  return (
    <div style={{ marginBottom: 10 }}>
      {label && <div style={{ fontSize: 11, color: "#334155", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.6px" }}>{label}</div>}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <pre style={{ flex: 1, background: "#080c12", border: "1px solid #1e2a3a", borderRadius: 9, padding: "11px 14px", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#a5b4fc", overflowX: "auto", lineHeight: 1.7, margin: 0 }}>{code}</pre>
        <CopyButton text={code} />
      </div>
    </div>
  );
}

function Step({ num, title, children }) {
  return (
    <div style={{ display: "flex", gap: 18, marginBottom: 32 }}>
      <div style={{ flexShrink: 0 }}>
        <div className="step-num" style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#818cf8" }}>{num}</div>
        {num < 5 && <div style={{ width: 1, background: "linear-gradient(to bottom, rgba(99,102,241,0.2), transparent)", height: "calc(100% - 32px)", margin: "4px auto 0", marginLeft: 15 }} />}
      </div>
      <div style={{ flex: 1, paddingTop: 5 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: "#e2e8f0", marginBottom: 12 }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

export default function DownloadAgent() {
  const [selected, setSelected] = useState("linux-amd64");
  const platform = PLATFORMS.find(p => p.id === selected);

  const downloadIni = () => {
    const blob = new Blob([INI_TEMPLATE], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "cppm_agent.ini"; a.click();
    URL.revokeObjectURL(url);
  };

  // Simulated download — in production these would be real CDN URLs
  const downloadBinary = () => {
    alert(`In production, this would download:\n\n${platform.file}\n\nBuild the binary with:\n  cd agent && bash build.sh\n\nThen host the binaries on a CDN or file server.`);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#080c12", fontFamily: "'Inter',system-ui,sans-serif", color: "#e2e8f0" }}>
      <style>{css}</style>
      <Sidebar />

      <main style={{ flex: 1, overflowY: "auto" }}>
        {/* Topbar */}
        <div style={{ padding: "18px 32px", borderBottom: "1px solid #0f1923", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(8,12,18,0.85)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 20 }}>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: 18, color: "#f8fafc", letterSpacing: "-0.4px" }}>On-Premises Agent</h1>
            <p style={{ fontSize: 12, color: "#334155", marginTop: 2 }}>Deploy inside your network — outbound only, no inbound ports required</p>
          </div>
          <div style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 8, padding: "5px 14px", fontSize: 12, color: "#818cf8", fontWeight: 600 }}>
            v{VERSION}
          </div>
        </div>

        <div style={{ padding: "32px", maxWidth: 860, margin: "0 auto" }}>

          {/* Hero */}
          <div className="fade-in" style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(168,85,247,0.05) 100%)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: 16, padding: "24px 28px", marginBottom: 32, display: "flex", gap: 20, alignItems: "center" }}>
            <div style={{ fontSize: 40, flexShrink: 0 }}>🤖</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: "#f8fafc", marginBottom: 6 }}>cPPM On-Premises Agent</div>
              <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.7 }}>
                A lightweight Go binary that runs inside your network. It polls Symantec DLP locally and pushes policy snapshots to the cPPM cloud — <span style={{ color: "#a5b4fc" }}>outbound HTTPS only</span>, no firewall rules or VPNs needed.
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
                {[["⚡","Single binary, no runtime"], ["🔒","Outbound only"], ["🔄","Auto-restarts as a service"], ["📋","Policy diff + AI analysis"]].map(([icon, label]) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#475569" }}>
                    <span>{icon}</span><span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platform picker */}
          <div className="fade-in" style={{ marginBottom: 32 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14 }}>Select Platform</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
              {PLATFORMS.map(p => (
                <div key={p.id} className={`dl-card${selected === p.id ? " active" : ""}`} onClick={() => setSelected(p.id)}
                  style={{ background: "#0d1420", border: "1px solid #0f1923", borderRadius: 14, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
                  {p.badge && (
                    <div style={{ position: "absolute", top: 10, right: 10, background: `${p.badgeColor}15`, color: p.badgeColor, border: `1px solid ${p.badgeColor}30`, borderRadius: 99, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>{p.badge}</div>
                  )}
                  <div style={{ fontSize: 26, marginBottom: 10 }}>{p.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: selected === p.id ? "#f8fafc" : "#94a3b8", marginBottom: 3 }}>{p.label}</div>
                  <div style={{ fontSize: 11, color: "#334155" }}>{p.arch}</div>
                  <div style={{ fontSize: 11, color: "#1e2a3a", marginTop: 6, fontFamily: "monospace" }}>{p.file}</div>
                  {selected === p.id && (
                    <div style={{ position: "absolute", bottom: 10, right: 10, width: 8, height: 8, borderRadius: "50%", background: "#6366f1" }} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Download buttons */}
          <div className="fade-in" style={{ display: "flex", gap: 12, marginBottom: 40 }}>
            <button className="dl-btn" onClick={downloadBinary}
              style={{ flex: 1, background: "linear-gradient(135deg,#4f46e5,#7c3aed)", color: "white", border: "none", borderRadius: 11, padding: "14px 24px", cursor: "pointer", fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: "0 4px 24px rgba(99,102,241,0.3)" }}>
              <span style={{ fontSize: 20 }}>↓</span>
              Download {platform.file}
            </button>
            <button className="dl-btn" onClick={downloadIni}
              style={{ background: "#0d1420", border: "1px solid #1e2a3a", color: "#94a3b8", borderRadius: 11, padding: "14px 20px", cursor: "pointer", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <span>📄</span>
              Config template
            </button>
          </div>

          {/* Setup guide */}
          <div className="fade-in">
            <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 24 }}>Setup Guide — {platform.label} {platform.arch}</div>

            <Step num={1} title="Create an Integration in cPPM">
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 10, lineHeight: 1.7 }}>
                Go to the <a href="/Integrations" style={{ color: "#818cf8", textDecoration: "none" }}>Integrations page</a> and click <strong style={{ color: "#e2e8f0" }}>+ Add Integration</strong>. After saving, you'll receive your <code style={{ background: "#0f1923", padding: "1px 6px", borderRadius: 4, fontSize: 12, color: "#a5b4fc" }}>CPPM_INTEGRATION_ID</code> and <code style={{ background: "#0f1923", padding: "1px 6px", borderRadius: 4, fontSize: 12, color: "#a5b4fc" }}>CPPM_API_KEY</code> — copy them.
              </div>
            </Step>

            <Step num={2} title="Place the binary and config on your server">
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12, lineHeight: 1.7 }}>
                Download the binary and config template above. Place both in a directory on your server (e.g. <code style={{ background: "#0f1923", padding: "1px 6px", borderRadius: 4, fontSize: 12, color: "#a5b4fc" }}>/opt/cppm-agent/</code>).
              </div>
              <CodeBlock label="Recommended directory" code={`/opt/cppm-agent/\n  ├── ${platform.file}\n  └── cppm_agent.ini`} />
            </Step>

            <Step num={3} title="Edit cppm_agent.ini">
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12, lineHeight: 1.7 }}>
                Fill in your Symantec DLP credentials and paste the cPPM keys from Step 1.
              </div>
              <CodeBlock code={INI_TEMPLATE} />
              <div style={{ background: "rgba(251,191,36,0.06)", border: "1px solid rgba(251,191,36,0.15)", borderRadius: 9, padding: "10px 14px", fontSize: 12, color: "#fcd34d", display: "flex", gap: 8, marginTop: 8 }}>
                <span>⚠️</span>
                <span>Restrict file permissions so only the service account can read it: <code style={{ color: "#fbbf24" }}>chmod 600 cppm_agent.ini</code></span>
              </div>
            </Step>

            <Step num={4} title="Test the connection">
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12, lineHeight: 1.7 }}>
                Run the <code style={{ background: "#0f1923", padding: "1px 6px", borderRadius: 4, fontSize: 12, color: "#a5b4fc" }}>--test</code> flag to verify connectivity before installing the service.
              </div>
              <CodeBlock code={platform.testCmd} />
              <div style={{ fontSize: 12, color: "#334155", marginTop: 6 }}>
                Expected output: <code style={{ color: "#34d399" }}>✅  Connected. Found N policies.</code>
              </div>
            </Step>

            <Step num={5} title={`Install as a ${platform.serviceType} service`}>
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12, lineHeight: 1.7 }}>
                The <code style={{ background: "#0f1923", padding: "1px 6px", borderRadius: 4, fontSize: 12, color: "#a5b4fc" }}>--install</code> flag registers the agent as a system service that starts automatically on boot.
              </div>
              <CodeBlock code={platform.installCmd} />
              {platform.serviceType === "systemd" && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, color: "#334155", marginBottom: 8 }}>Useful commands after install:</div>
                  <CodeBlock code={`systemctl status cppm-agent\njournalctl -u cppm-agent -f`} />
                </div>
              )}
              {platform.serviceType === "Windows Service" && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, color: "#334155", marginBottom: 8 }}>Manage via Services console or:</div>
                  <CodeBlock code={`sc query CPPMAgent\nsc stop CPPMAgent\nsc start CPPMAgent`} />
                </div>
              )}
              <div style={{ background: "rgba(52,211,153,0.06)", border: "1px solid rgba(52,211,153,0.15)", borderRadius: 9, padding: "10px 14px", fontSize: 12, color: "#6ee7b7", display: "flex", gap: 8, marginTop: 12 }}>
                <span>✓</span>
                <span>Once running, your integration status in cPPM will change to <strong>Connected</strong> within the first sync interval.</span>
              </div>
            </Step>
          </div>

          {/* Requirements */}
          <div className="fade-in" style={{ background: "#0d1420", border: "1px solid #0f1923", borderRadius: 16, padding: "22px 26px", marginTop: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#475569", marginBottom: 16 }}>System Requirements</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                ["OS", "Linux (kernel 3.10+) or Windows Server 2016+"],
                ["Architecture", "amd64 (x86-64) or arm64"],
                ["Runtime", "None — single static binary"],
                ["Memory", "~20 MB RAM"],
                ["Network", "Outbound HTTPS (port 443) to Enforce Server + cPPM"],
                ["Symantec DLP", "v15.5+ with REST API enabled"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 10 }}>
                  <div style={{ fontSize: 12, color: "#334155", width: 100, flexShrink: 0 }}>{k}</div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* CLI reference */}
          <div className="fade-in" style={{ background: "#0d1420", border: "1px solid #0f1923", borderRadius: 16, padding: "22px 26px", marginTop: 16, marginBottom: 40 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#475569", marginBottom: 16 }}>CLI Reference</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                ["--daemon",   "Run continuously, syncing on the configured interval"],
                ["--test",     "Test DLP connectivity and exit"],
                ["--install",  "Register as a system service (requires admin/root)"],
                ["--uninstall","Remove the system service"],
                ["--config",   "Path to cppm_agent.ini (default: same dir as binary)"],
                ["--interval", "Override sync interval in seconds"],
                ["--version",  "Print version and exit"],
              ].map(([flag, desc]) => (
                <div key={flag} style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
                  <code style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: "#a5b4fc", width: 120, flexShrink: 0 }}>{flag}</code>
                  <span style={{ fontSize: 12, color: "#475569" }}>{desc}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
