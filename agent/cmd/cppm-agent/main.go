package main

import (
	"crypto/sha256"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"runtime"
	"time"

	"github.com/cppm/agent/internal/config"
	"github.com/cppm/agent/internal/cppm"
	"github.com/cppm/agent/internal/dlp"
	"github.com/cppm/agent/internal/state"
)

const (
	AgentVersion = "1.0.0"
	AgentName    = "cPPM On-Premises Agent"
)

var (
	flagConfig   = flag.String("config", defaultConfigPath(), "Path to cppm_agent.ini config file")
	flagDaemon   = flag.Bool("daemon", false, "Run continuously on a schedule")
	flagTest     = flag.Bool("test", false, "Test DLP connection and exit")
	flagInstall  = flag.Bool("install", false, "Install as a system service (requires admin/root)")
	flagUninstall = flag.Bool("uninstall", false, "Remove the system service")
	flagVersion  = flag.Bool("version", false, "Print version and exit")
	flagInterval = flag.Int("interval", 0, "Override sync interval in seconds")
)

func defaultConfigPath() string {
	exe, _ := os.Executable()
	return filepath.Join(filepath.Dir(exe), "cppm_agent.ini")
}

// ─── Logger setup ─────────────────────────────────────────────────────────────

func setupLogger(logFile string) {
	f, err := os.OpenFile(logFile, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0644)
	if err != nil {
		log.Printf("Warning: could not open log file %s: %v", logFile, err)
		return
	}
	mw := io.MultiWriter(os.Stdout, f)
	log.SetOutput(mw)
	log.SetFlags(log.Ldate | log.Ltime | log.Lmsgprefix)
}

// ─── Fingerprint ──────────────────────────────────────────────────────────────

func fingerprint(data interface{}) string {
	b, _ := json.Marshal(data)
	h := sha256.Sum256(b)
	return fmt.Sprintf("%x", h[:8])
}

// ─── Core sync ────────────────────────────────────────────────────────────────

func runSync(cfg *config.Config, st *state.State) error {
	log.Println("────────────────────────────────────────────")
	log.Printf("[cPPM] Starting sync  agent=%s  integration=%s", AgentVersion, cfg.CPPMIntegrationID)

	dlpClient  := dlp.NewClient(cfg.DLPBaseURL, cfg.DLPUsername, cfg.DLPPassword, cfg.DLPVerifySSL)
	cppmClient := cppm.NewClient(cfg.CPPMEndpoint, cfg.CPPMAPIKey, cfg.CPPMIntegrationID)

	// 1. Test connectivity
	ok, msg := dlpClient.TestConnection()
	if !ok {
		return fmt.Errorf("DLP connection failed: %s", msg)
	}
	log.Printf("[DLP]  %s", msg)

	// 2. Fetch policies
	policies, err := dlpClient.ListPolicies()
	if err != nil {
		return fmt.Errorf("list policies: %w", err)
	}
	log.Printf("[DLP]  %d policies fetched", len(policies))

	var snapshots []cppm.PolicySnapshot

	for _, pol := range policies {
		pid, pname, pversion := dlp.NormalizePolicy(pol)
		if pid == "" {
			continue
		}

		prev      := st.PolicyVersions[pid]
		details, detailErr := dlpClient.GetPolicyDetail(pid)
		if detailErr != nil {
			log.Printf("[DLP]  WARN: could not fetch detail for %s (%s): %v", pname, pid, detailErr)
			// Fall back to summary
			raw, _ := json.Marshal(pol)
			var fallback dlp.PolicyDetail
			json.Unmarshal(raw, &fallback)
			details = fallback
		}

		currFP := fingerprint(details)

		if pversion != prev.Version || currFP != prev.Fingerprint {
			log.Printf("[DLP]  CHANGED  %-40s  v%d → v%d  fp=%s", pname, prev.Version, pversion, currFP)

			rawJSON, _ := json.Marshal(details)
			snapshots = append(snapshots, cppm.PolicySnapshot{
				PolicyID:     pid,
				PolicyName:   pname,
				PolicyType:   valueOrDefault(details["policyType"], "DLP Policy"),
				Version:      pversion,
				SnapshotData: details,
				RawJSON:      string(rawJSON),
				CapturedAt:   time.Now().UTC().Format(time.RFC3339),
				PrevVersion:  prev.Version,
				PrevFP:       prev.Fingerprint,
				CurrFP:       currFP,
			})

			st.PolicyVersions[pid] = state.PolicyRecord{
				Version:     pversion,
				Fingerprint: currFP,
				Name:        pname,
			}
		} else {
			log.Printf("[DLP]  OK       %-40s  v%d  fp=%s", pname, pversion, currFP)
		}
	}

	// 3. Fetch audit log
	auditEntries, err := dlpClient.GetAuditLog(st.LastSyncISO(), cfg.BatchSize)
	if err != nil {
		log.Printf("[DLP]  WARN: audit log fetch failed: %v", err)
		auditEntries = nil
	}
	log.Printf("[DLP]  %d audit entries fetched since %s", len(auditEntries), st.LastSyncISO())

	// 4. Push to cPPM (only if there's something to send)
	if len(snapshots) > 0 || len(auditEntries) > 0 {
		auditRaw := make([]interface{}, len(auditEntries))
		for i, e := range auditEntries {
			auditRaw[i] = e
		}

		payload := cppm.Payload{
			IntegrationID:   cfg.CPPMIntegrationID,
			AgentVersion:    AgentVersion,
			CollectedAt:     time.Now().UTC().Format(time.RFC3339),
			PolicySnapshots: snapshots,
			AuditEntries:    auditRaw,
		}

		result, err := cppmClient.Push(payload)
		if err != nil {
			return fmt.Errorf("push to cPPM: %w", err)
		}
		log.Printf("[cPPM] Accepted → snapshots=%d  changes=%d", result.SnapshotsStored, result.ChangesCreated)
	} else {
		log.Println("[cPPM] No changes to push")
	}

	st.TouchLastSync()
	log.Printf("[cPPM] Sync complete. %d snapshot(s), %d audit event(s).", len(snapshots), len(auditEntries))
	return nil
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

func valueOrDefault(v interface{}, def string) string {
	if s, ok := v.(string); ok && s != "" {
		return s
	}
	return def
}

func printBanner() {
	fmt.Printf(`
  ██████╗██████╗ ██████╗ ███╗   ███╗
 ██╔════╝██╔══██╗██╔══██╗████╗ ████║
 ██║     ██████╔╝██████╔╝██╔████╔██║
 ██║     ██╔═══╝ ██╔═══╝ ██║╚██╔╝██║
 ╚██████╗██║     ██║     ██║ ╚═╝ ██║
  ╚═════╝╚═╝     ╚═╝     ╚═╝     ╚═╝

  %s  v%s
  OS: %s/%s
  ─────────────────────────────────────
`, AgentName, AgentVersion, runtime.GOOS, runtime.GOARCH)
}

// ─── Entry point ──────────────────────────────────────────────────────────────

func main() {
	flag.Parse()

	if *flagVersion {
		fmt.Printf("%s v%s (%s/%s)\n", AgentName, AgentVersion, runtime.GOOS, runtime.GOARCH)
		os.Exit(0)
	}

	printBanner()

	cfg, err := config.Load(*flagConfig)
	if err != nil {
		log.Fatalf("Config error: %v", err)
	}

	setupLogger(cfg.LogFile)

	if *flagInterval > 0 {
		cfg.SyncIntervalSecs = *flagInterval
	}

	// ── Service install/uninstall ──────────────────────────────────────────
	if *flagInstall {
		if err := installService(cfg); err != nil {
			log.Fatalf("Install failed: %v", err)
		}
		os.Exit(0)
	}
	if *flagUninstall {
		if err := uninstallService(); err != nil {
			log.Fatalf("Uninstall failed: %v", err)
		}
		os.Exit(0)
	}

	// ── Connection test ────────────────────────────────────────────────────
	if *flagTest {
		dlpClient := dlp.NewClient(cfg.DLPBaseURL, cfg.DLPUsername, cfg.DLPPassword, cfg.DLPVerifySSL)
		ok, msg := dlpClient.TestConnection()
		if ok {
			fmt.Printf("\n✅  %s\n\n", msg)
			os.Exit(0)
		} else {
			fmt.Printf("\n❌  %s\n\n", msg)
			os.Exit(1)
		}
	}

	// ── Validate config ────────────────────────────────────────────────────
	if err := cfg.Validate(); err != nil {
		log.Fatalf("Invalid config: %v\nEdit %s to fix this.", err, *flagConfig)
	}

	log.Printf("Config loaded from: %s", *flagConfig)
	log.Printf("DLP endpoint:       %s", cfg.DLPBaseURL)
	log.Printf("cPPM endpoint:      %s", cfg.CPPMEndpoint)
	log.Printf("Integration ID:     %s", cfg.CPPMIntegrationID)
	log.Printf("Sync interval:      %ds", cfg.SyncIntervalSecs)

	// ── Run ───────────────────────────────────────────────────────────────
	if *flagDaemon {
		log.Println("Running in daemon mode. Press Ctrl+C to stop.")
		for {
			st := state.Load(cfg.StateFile)
			if err := runSync(cfg, st); err != nil {
				log.Printf("ERROR: %v", err)
			} else {
				if err := st.Save(cfg.StateFile); err != nil {
					log.Printf("WARN: could not save state: %v", err)
				}
			}
			log.Printf("Sleeping %ds until next sync...", cfg.SyncIntervalSecs)
			time.Sleep(time.Duration(cfg.SyncIntervalSecs) * time.Second)
		}
	} else {
		// Single run
		st := state.Load(cfg.StateFile)
		if err := runSync(cfg, st); err != nil {
			log.Printf("ERROR: %v", err)
			os.Exit(1)
		}
		if err := st.Save(cfg.StateFile); err != nil {
			log.Printf("WARN: could not save state: %v", err)
		}
	}
}
