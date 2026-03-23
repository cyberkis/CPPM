package dlp

import (
	"bytes"
	"crypto/tls"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// Policy represents a Symantec DLP policy summary
type Policy struct {
	ID          string `json:"id"`
	PolicyID    string `json:"policyId"`
	Name        string `json:"name"`
	PolicyName  string `json:"policyName"`
	Version     int    `json:"version"`
	PolicyVersion int  `json:"policyVersion"`
	PolicyType  string `json:"policyType"`
}

// PolicyDetail is the full policy object from the detail endpoint
type PolicyDetail map[string]interface{}

// AuditEntry is a raw incident/audit log record from DLP
type AuditEntry map[string]interface{}

// Client talks to the Symantec DLP Enforce Server REST API
type Client struct {
	baseURL string
	http    *http.Client
	auth    string
}

func NewClient(baseURL, username, password string, verifySSL bool) *Client {
	transport := &http.Transport{
		TLSClientConfig: &tls.Config{InsecureSkipVerify: !verifySSL},
	}
	creds := base64.StdEncoding.EncodeToString([]byte(username + ":" + password))
	return &Client{
		baseURL: baseURL,
		auth:    "Basic " + creds,
		http: &http.Client{
			Transport: transport,
			Timeout:   30 * time.Second,
		},
	}
}

func (c *Client) get(path string) ([]byte, error) {
	req, err := http.NewRequest("GET", c.baseURL+path, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", c.auth)
	req.Header.Set("Accept", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("HTTP %d: %s", resp.StatusCode, string(body[:min(len(body), 300)]))
	}
	return body, nil
}

func (c *Client) post(path string, payload interface{}) ([]byte, error) {
	b, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequest("POST", c.baseURL+path, bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", c.auth)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("HTTP %d: %s", resp.StatusCode, string(body[:min(len(body), 300)]))
	}
	return body, nil
}

// TestConnection verifies credentials and connectivity
func (c *Client) TestConnection() (bool, string) {
	policies, err := c.ListPolicies()
	if err != nil {
		return false, err.Error()
	}
	return true, fmt.Sprintf("Connected. Found %d policies.", len(policies))
}

// ListPolicies returns all policies from the Enforce server
func (c *Client) ListPolicies() ([]Policy, error) {
	body, err := c.get("/ProtectManager/webservices/v2/policies")
	if err != nil {
		return nil, fmt.Errorf("list policies: %w", err)
	}
	var resp struct {
		Policies []Policy `json:"policies"`
	}
	if err := json.Unmarshal(body, &resp); err != nil {
		return nil, fmt.Errorf("parse policies: %w", err)
	}
	return resp.Policies, nil
}

// GetPolicyDetail returns full policy details by ID
func (c *Client) GetPolicyDetail(policyID string) (PolicyDetail, error) {
	body, err := c.get("/ProtectManager/webservices/v2/policies/" + policyID)
	if err != nil {
		return nil, fmt.Errorf("get policy %s: %w", policyID, err)
	}
	var detail PolicyDetail
	if err := json.Unmarshal(body, &detail); err != nil {
		return nil, fmt.Errorf("parse policy detail: %w", err)
	}
	return detail, nil
}

// GetAuditLog fetches incidents since sinceISO as an audit log proxy
func (c *Client) GetAuditLog(sinceISO string, limit int) ([]AuditEntry, error) {
	payload := map[string]interface{}{
		"select": []map[string]string{
			{"name": "incidentId"},
			{"name": "creationDate"},
			{"name": "policyId"},
			{"name": "policyVersion"},
			{"name": "policyName"},
			{"name": "severity"},
			{"name": "messageSource"},
			{"name": "messageType"},
			{"name": "detectionDate"},
		},
		"orderby": []map[string]interface{}{
			{"field": map[string]string{"name": "creationDate"}, "order": "DESC"},
		},
		"limit": limit,
		"conditions": map[string]interface{}{
			"operator": "AND",
			"filterList": []map[string]interface{}{
				{
					"filterType": "localDate",
					"operator":   "GT",
					"operands": []map[string]string{
						{"type": "field", "value": "creationDate"},
						{"type": "value", "value": sinceISO},
					},
				},
			},
		},
	}

	body, err := c.post("/ProtectManager/webservices/v2/incidents", payload)
	if err != nil {
		return nil, fmt.Errorf("get audit log: %w", err)
	}

	var resp struct {
		Incidents []AuditEntry `json:"incidents"`
	}
	if err := json.Unmarshal(body, &resp); err != nil {
		return nil, fmt.Errorf("parse audit log: %w", err)
	}
	return resp.Incidents, nil
}

// NormalizePolicy extracts consistent ID/name/version regardless of field naming
func NormalizePolicy(p Policy) (id, name string, version int) {
	if p.ID != "" {
		id = p.ID
	} else {
		id = p.PolicyID
	}
	if p.Name != "" {
		name = p.Name
	} else {
		name = p.PolicyName
	}
	if p.Version != 0 {
		version = p.Version
	} else {
		version = p.PolicyVersion
	}
	if version == 0 {
		version = 1
	}
	return
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
