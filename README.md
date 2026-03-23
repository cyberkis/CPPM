# cPPM — Centralized Policy Posture Management

A platform for security operations teams to monitor, diff, and audit policy changes across security products (DLP, ZTNA, CASB, EDR, NGFW).

## Architecture

```
On-Premises Network                     cPPM Cloud (Base44)
──────────────────                      ──────────────────
Symantec DLP Enforce  ──HTTPS push──►  agentIngest function
                                              │
                                        PolicySnapshot
                                        PolicyChangeEvent  ──► AI Analysis (GPT-4o)
                                        AuditLogEntry
                                              │
                                         Dashboard / Changes UI
```

## Components

### Portal (`/pages`)
- **Dashboard** — posture overview, risk distribution, recent changes
- **Integrations** — manage connected security products
- **Policy Changes** — change feed with AI risk scoring and rollback guidance
- **Download Agent** — download and setup guide for the on-prem agent

### Backend Functions (`/functions`)
- **agentIngest** — receives data from the on-prem agent, diffs snapshots, triggers AI analysis
- **symantecDlpSync** — cloud-side polling (alternative to agent for cloud-reachable instances)

### On-Premises Agent (`/agent`)
A lightweight Go binary that runs inside your network. Polls Symantec DLP locally and pushes changes to cPPM — **outbound HTTPS only**, no inbound ports needed.

#### Build
```bash
cd agent
go mod tidy
bash build.sh
# Output: dist/cppm-agent-linux-amd64
#         dist/cppm-agent-linux-arm64
#         dist/cppm-agent-windows-amd64.exe
```

#### Quick Start
```bash
# 1. Copy binary + config template to your server
cp dist/cppm-agent-linux-amd64 /opt/cppm-agent/
cp dist/cppm_agent.ini.template /opt/cppm-agent/cppm_agent.ini

# 2. Edit config
nano /opt/cppm-agent/cppm_agent.ini

# 3. Test connectivity
./cppm-agent-linux-amd64 --test

# 4. Install as systemd service
sudo ./cppm-agent-linux-amd64 --install
```

#### CLI Flags
| Flag | Description |
|------|-------------|
| `--daemon` | Run continuously on the configured interval |
| `--test` | Test DLP connectivity and exit |
| `--install` | Register as a system service (requires admin/root) |
| `--uninstall` | Remove the system service |
| `--config` | Path to config file (default: same dir as binary) |
| `--interval` | Override sync interval in seconds |
| `--version` | Print version and exit |

## Entity Schema

| Entity | Purpose |
|--------|---------|
| `Integration` | Connected security product (credentials, status, last sync) |
| `PolicySnapshot` | Full policy capture at a point in time |
| `PolicyChangeEvent` | Diff between two snapshots + AI analysis + risk score |
| `AuditLogEntry` | Raw audit events from the security product |

## Requirements
- Symantec DLP Enforce Server v15.5+ with REST API enabled
- Outbound HTTPS (port 443) from agent server to Enforce + cPPM
- Go 1.22+ to build the agent
