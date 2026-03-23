package cppm

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// PolicySnapshot is a full policy capture to push to cPPM
type PolicySnapshot struct {
	PolicyID     string      `json:"policy_id"`
	PolicyName   string      `json:"policy_name"`
	PolicyType   string      `json:"policy_type"`
	Version      int         `json:"version"`
	SnapshotData interface{} `json:"snapshot_data"`
	RawJSON      string      `json:"raw_json"`
	CapturedAt   string      `json:"captured_at"`
	PrevVersion  int         `json:"prev_version"`
	PrevFP       string      `json:"prev_fp"`
	CurrFP       string      `json:"curr_fp"`
}

// Payload is what the agent sends to the cPPM ingest endpoint
type Payload struct {
	IntegrationID    string           `json:"integration_id"`
	AgentVersion     string           `json:"agent_version"`
	CollectedAt      string           `json:"collected_at"`
	PolicySnapshots  []PolicySnapshot `json:"policy_snapshots"`
	AuditEntries     []interface{}    `json:"audit_entries"`
}

// IngestResponse is what cPPM sends back
type IngestResponse struct {
	OK              bool   `json:"ok"`
	SnapshotsStored int    `json:"snapshots_stored"`
	ChangesCreated  int    `json:"changes_created"`
	Error           string `json:"error,omitempty"`
}

// Client pushes data to the cPPM cloud ingest endpoint
type Client struct {
	endpoint      string
	apiKey        string
	integrationID string
	http          *http.Client
}

func NewClient(endpoint, apiKey, integrationID string) *Client {
	return &Client{
		endpoint:      endpoint,
		apiKey:        apiKey,
		integrationID: integrationID,
		http:          &http.Client{Timeout: 30 * time.Second},
	}
}

func (c *Client) Push(payload Payload) (*IngestResponse, error) {
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal payload: %w", err)
	}

	req, err := http.NewRequest("POST", c.endpoint, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Agent-Key", c.apiKey)
	req.Header.Set("X-Integration", c.integrationID)

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("push request: %w", err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("cPPM ingest HTTP %d: %s", resp.StatusCode, string(respBody[:min(len(respBody), 300)]))
	}

	var result IngestResponse
	if err := json.Unmarshal(respBody, &result); err != nil {
		return nil, fmt.Errorf("parse ingest response: %w", err)
	}
	return &result, nil
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
