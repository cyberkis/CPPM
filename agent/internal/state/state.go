package state

import (
	"encoding/json"
	"os"
	"time"
)

// PolicyRecord tracks the last-seen version and fingerprint of a policy
type PolicyRecord struct {
	Version     int    `json:"version"`
	Fingerprint string `json:"fingerprint"`
	Name        string `json:"name"`
}

// State is persisted between runs so we only push real changes
type State struct {
	PolicyVersions map[string]PolicyRecord `json:"policy_versions"`
	LastSync       *time.Time              `json:"last_sync,omitempty"`
}

func Load(path string) *State {
	data, err := os.ReadFile(path)
	if err != nil {
		return &State{PolicyVersions: make(map[string]PolicyRecord)}
	}
	var s State
	if err := json.Unmarshal(data, &s); err != nil {
		return &State{PolicyVersions: make(map[string]PolicyRecord)}
	}
	if s.PolicyVersions == nil {
		s.PolicyVersions = make(map[string]PolicyRecord)
	}
	return &s
}

func (s *State) Save(path string) error {
	data, err := json.MarshalIndent(s, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(path, data, 0600)
}

func (s *State) LastSyncISO() string {
	if s.LastSync == nil {
		t := time.Now().UTC().Add(-24 * time.Hour)
		return t.Format(time.RFC3339)
	}
	return s.LastSync.Format(time.RFC3339)
}

func (s *State) TouchLastSync() {
	now := time.Now().UTC()
	s.LastSync = &now
}
