package config

import (
	"fmt"
	"os"
	"strconv"

	"gopkg.in/ini.v1"
)

type Config struct {
	// Symantec DLP
	DLPBaseURL   string
	DLPUsername  string
	DLPPassword  string
	DLPVerifySSL bool

	// cPPM Cloud
	CPPMEndpoint      string
	CPPMAPIKey        string
	CPPMIntegrationID string

	// Agent behaviour
	SyncIntervalSecs int
	StateFile        string
	BatchSize        int
	LogFile          string
}

func Load(path string) (*Config, error) {
	cfg := &Config{
		DLPVerifySSL:     true,
		SyncIntervalSecs: 900,
		StateFile:        "cppm_agent_state.json",
		BatchSize:        50,
		LogFile:          "cppm_agent.log",
		CPPMEndpoint:     "https://untitled-app-2d92abbc.base44.app/functions/agentIngest",
	}

	// 1. Load from INI file if it exists
	if path != "" {
		if _, err := os.Stat(path); err == nil {
			f, err := ini.Load(path)
			if err != nil {
				return nil, fmt.Errorf("failed to parse config file: %w", err)
			}
			s := f.Section("agent")
			cfg.DLPBaseURL        = s.Key("dlp_base_url").MustString(cfg.DLPBaseURL)
			cfg.DLPUsername       = s.Key("dlp_username").MustString(cfg.DLPUsername)
			cfg.DLPPassword       = s.Key("dlp_password").MustString(cfg.DLPPassword)
			cfg.DLPVerifySSL      = s.Key("dlp_verify_ssl").MustBool(cfg.DLPVerifySSL)
			cfg.CPPMEndpoint      = s.Key("cppm_endpoint").MustString(cfg.CPPMEndpoint)
			cfg.CPPMAPIKey        = s.Key("cppm_api_key").MustString(cfg.CPPMAPIKey)
			cfg.CPPMIntegrationID = s.Key("cppm_integration_id").MustString(cfg.CPPMIntegrationID)
			cfg.SyncIntervalSecs  = s.Key("sync_interval_seconds").MustInt(cfg.SyncIntervalSecs)
			cfg.StateFile         = s.Key("state_file").MustString(cfg.StateFile)
			cfg.BatchSize         = s.Key("batch_size").MustInt(cfg.BatchSize)
			cfg.LogFile           = s.Key("log_file").MustString(cfg.LogFile)
		}
	}

	// 2. Environment variables override file values
	override := func(key string, dest *string) {
		if v := os.Getenv(key); v != "" {
			*dest = v
		}
	}
	overrideInt := func(key string, dest *int) {
		if v := os.Getenv(key); v != "" {
			if n, err := strconv.Atoi(v); err == nil {
				*dest = n
			}
		}
	}
	overrideBool := func(key string, dest *bool) {
		if v := os.Getenv(key); v != "" {
			*dest = v == "true" || v == "1" || v == "yes"
		}
	}

	override("DLP_BASE_URL",        &cfg.DLPBaseURL)
	override("DLP_USERNAME",         &cfg.DLPUsername)
	override("DLP_PASSWORD",         &cfg.DLPPassword)
	overrideBool("DLP_VERIFY_SSL",   &cfg.DLPVerifySSL)
	override("CPPM_ENDPOINT",        &cfg.CPPMEndpoint)
	override("CPPM_API_KEY",         &cfg.CPPMAPIKey)
	override("CPPM_INTEGRATION_ID",  &cfg.CPPMIntegrationID)
	overrideInt("SYNC_INTERVAL_SECONDS", &cfg.SyncIntervalSecs)
	override("STATE_FILE",           &cfg.StateFile)
	override("LOG_FILE",             &cfg.LogFile)

	return cfg, nil
}

func (c *Config) Validate() error {
	missing := []string{}
	if c.DLPBaseURL        == "" { missing = append(missing, "dlp_base_url") }
	if c.DLPUsername       == "" { missing = append(missing, "dlp_username") }
	if c.DLPPassword       == "" { missing = append(missing, "dlp_password") }
	if c.CPPMAPIKey        == "" { missing = append(missing, "cppm_api_key") }
	if c.CPPMIntegrationID == "" { missing = append(missing, "cppm_integration_id") }
	if len(missing) > 0 {
		return fmt.Errorf("missing required config: %v", missing)
	}
	return nil
}
