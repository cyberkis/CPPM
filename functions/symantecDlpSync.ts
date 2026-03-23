import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';
import OpenAI from 'npm:openai@4.28.0';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

// ─── Symantec DLP REST API helpers ───────────────────────────────────────────

function makeAuthHeader(username: string, password: string) {
  return 'Basic ' + btoa(`${username}:${password}`);
}

async function fetchSymantecAuditLog(
  baseUrl: string,
  username: string,
  password: string,
  sinceDate: string
): Promise<any[]> {
  // Symantec DLP 15.7+ REST API: GET /ProtectManager/webservices/v2/incidents
  // We use a POST to filter by creation date (audit log proxy via incidents)
  const url = `${baseUrl}/ProtectManager/webservices/v2/incidents`;
  const body = {
    select: [
      { name: "incidentId" },
      { name: "creationDate" },
      { name: "policyId" },
      { name: "policyVersion" },
      { name: "policyName" },
      { name: "severity" },
      { name: "messageSource" },
      { name: "messageType" },
      { name: "detectionDate" }
    ],
    orderby: [{ field: { name: "creationDate" }, order: "DESC" }],
    limit: 50,
    // Filter for recent events
    conditions: {
      operator: "AND",
      filterList: [
        {
          filterType: "localDate",
          operator: "GT",
          operands: [
            { type: "field", value: "creationDate" },
            { type: "value", value: sinceDate }
          ]
        }
      ]
    }
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': makeAuthHeader(username, password),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Symantec DLP API error ${resp.status}: ${text}`);
  }

  const data = await resp.json();
  return data.incidents || [];
}

async function fetchPolicyDetails(
  baseUrl: string,
  username: string,
  password: string,
  policyId: string
): Promise<any> {
  // GET /ProtectManager/webservices/v2/policies/{policyId}
  const url = `${baseUrl}/ProtectManager/webservices/v2/policies/${policyId}`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': makeAuthHeader(username, password),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Policy fetch error ${resp.status}: ${text}`);
  }
  return await resp.json();
}

async function fetchPolicyList(
  baseUrl: string,
  username: string,
  password: string
): Promise<any[]> {
  const url = `${baseUrl}/ProtectManager/webservices/v2/policies`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': makeAuthHeader(username, password),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Policy list error ${resp.status}: ${text}`);
  }
  const data = await resp.json();
  return data.policies || [];
}

// ─── Diff helper ─────────────────────────────────────────────────────────────

function diffSnapshots(oldData: any, newData: any): { summary: string; details: any } {
  const changes: any[] = [];
  const allKeys = new Set([...Object.keys(oldData || {}), ...Object.keys(newData || {})]);

  for (const key of allKeys) {
    const oldVal = oldData?.[key];
    const newVal = newData?.[key];
    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      changes.push({ field: key, from: oldVal, to: newVal });
    }
  }

  const summary = changes.length === 0
    ? 'No structural changes detected.'
    : `${changes.length} field(s) changed: ${changes.map(c => c.field).join(', ')}`;

  return { summary, details: { changes } };
}

// ─── AI Analysis ─────────────────────────────────────────────────────────────

async function analyzeWithAI(
  policyName: string,
  diffDetails: any,
  oldSnapshot: any,
  newSnapshot: any
): Promise<{ analysis: string; recommendations: string; rollback: string; riskScore: number; riskLevel: string }> {
  if (!OPENAI_API_KEY) {
    return {
      analysis: 'AI analysis not available — OPENAI_API_KEY not configured.',
      recommendations: 'Configure OPENAI_API_KEY to enable AI-powered recommendations.',
      rollback: 'Configure OPENAI_API_KEY to enable rollback guidance.',
      riskScore: 5,
      riskLevel: 'Medium',
    };
  }

  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

  const prompt = `You are a senior cybersecurity analyst specializing in DLP (Data Loss Prevention) policy management.

A policy change was detected in Symantec DLP:
- Policy Name: ${policyName}
- Changes detected: ${JSON.stringify(diffDetails?.changes || [], null, 2)}
- Previous policy state: ${JSON.stringify(oldSnapshot, null, 2).slice(0, 2000)}
- New policy state: ${JSON.stringify(newSnapshot, null, 2).slice(0, 2000)}

Please provide:
1. RISK_SCORE: A numeric score from 1-10 (10 = most critical)
2. RISK_LEVEL: One of Critical, High, Medium, Low, Info
3. AI_ANALYSIS: A clear security analysis of what changed and why it matters (2-4 sentences)
4. RECOMMENDATIONS: Specific actionable recommendations for the SecOps team (bullet points)
5. ROLLBACK_STEPS: Exact step-by-step instructions to revert these changes in Symantec DLP Enforce console

Format your response as JSON:
{
  "risk_score": <number>,
  "risk_level": "<string>",
  "ai_analysis": "<string>",
  "recommendations": "<string>",
  "rollback_steps": "<string>"
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  const result = JSON.parse(response.choices[0].message.content || '{}');
  return {
    analysis: result.ai_analysis || 'Analysis unavailable.',
    recommendations: result.recommendations || 'No recommendations.',
    rollback: result.rollback_steps || 'No rollback steps.',
    riskScore: result.risk_score || 5,
    riskLevel: result.risk_level || 'Medium',
  };
}

// ─── Main handler ─────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const body = await req.json().catch(() => ({}));
    const { integration_id, mode = 'sync' } = body;

    // Load integration config
    let integration: any;
    if (integration_id) {
      const results = await base44.asServiceRole.entities.Integration.filter({ id: integration_id });
      integration = results[0];
    } else {
      // Sync all active Symantec DLP integrations
      const all = await base44.asServiceRole.entities.Integration.list();
      const symantecIntegrations = all.filter((i: any) => i.vendor === 'Symantec' && i.status === 'Connected');
      
      const syncResults = [];
      for (const int of symantecIntegrations) {
        const result = await syncIntegration(base44, int);
        syncResults.push({ integration_id: int.id, name: int.name, ...result });
      }
      return Response.json({ ok: true, results: syncResults });
    }

    if (!integration) {
      return Response.json({ error: 'Integration not found' }, { status: 404 });
    }

    const result = await syncIntegration(base44, integration);
    return Response.json({ ok: true, integration_id, ...result });

  } catch (error) {
    console.error('symantecDlpSync error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

async function syncIntegration(base44: any, integration: any) {
  const { id: integrationId, api_endpoint, api_key_ref, metadata } = integration;
  
  // Credentials: stored in metadata.username + api_key_ref as password
  const username = metadata?.username || '';
  const password = api_key_ref || '';
  
  if (!api_endpoint || !username || !password) {
    await base44.asServiceRole.entities.Integration.update(integrationId, {
      status: 'Error',
      metadata: { ...metadata, last_error: 'Missing api_endpoint, username, or password' }
    });
    return { error: 'Missing credentials' };
  }

  const sinceDate = integration.last_sync
    ? new Date(integration.last_sync).toISOString()
    : new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  let newChanges = 0;

  try {
    // 1. Fetch policy list to detect version changes
    const policies = await fetchPolicyList(api_endpoint, username, password);

    for (const policy of policies) {
      const policyId = String(policy.id || policy.policyId);
      const policyName = policy.name || policy.policyName || `Policy ${policyId}`;
      const currentVersion = policy.version || policy.policyVersion || 1;

      // 2. Get the latest snapshot for this policy
      const existingSnapshots = await base44.asServiceRole.entities.PolicySnapshot.filter({
        integration_id: integrationId,
        policy_id: policyId,
      });

      // Sort by version descending to get latest
      existingSnapshots.sort((a: any, b: any) => (b.version || 0) - (a.version || 0));
      const latestSnapshot = existingSnapshots[0];

      // 3. Check if version changed (or no snapshot exists)
      if (!latestSnapshot || latestSnapshot.version < currentVersion) {
        // Fetch full policy details
        let policyDetails: any;
        try {
          policyDetails = await fetchPolicyDetails(api_endpoint, username, password, policyId);
        } catch (e) {
          policyDetails = policy; // fallback to summary data
        }

        // Create new snapshot
        const newSnapshot = await base44.asServiceRole.entities.PolicySnapshot.create({
          integration_id: integrationId,
          policy_id: policyId,
          policy_name: policyName,
          policy_type: policyDetails.policyType || 'DLP Policy',
          version: currentVersion,
          snapshot_data: policyDetails,
          raw_json: JSON.stringify(policyDetails),
          captured_at: new Date().toISOString(),
          captured_by: 'system',
        });

        // 4. If previous snapshot exists → create a change event
        if (latestSnapshot) {
          const oldData = latestSnapshot.snapshot_data || {};
          const newData = policyDetails;
          const { summary, details } = diffSnapshots(oldData, newData);

          // 5. AI analysis
          const ai = await analyzeWithAI(policyName, details, oldData, newData);

          // 6. Store audit log entry
          const auditEntry = await base44.asServiceRole.entities.AuditLogEntry.create({
            integration_id: integrationId,
            event_type: 'policy_change',
            event_time: new Date().toISOString(),
            actor: 'system_detected',
            resource_type: 'DLP Policy',
            resource_id: policyId,
            resource_name: policyName,
            action: 'modified',
            raw_event: policyDetails,
            processed: true,
          });

          // 7. Create change event
          const changeEvent = await base44.asServiceRole.entities.PolicyChangeEvent.create({
            integration_id: integrationId,
            policy_id: policyId,
            policy_name: policyName,
            changed_by: policyDetails.lastModifiedBy || 'unknown',
            changed_at: policyDetails.lastModified || new Date().toISOString(),
            previous_snapshot_id: latestSnapshot.id,
            new_snapshot_id: newSnapshot.id,
            diff_summary: summary,
            diff_details: details,
            risk_score: ai.riskScore,
            risk_level: ai.riskLevel,
            ai_analysis: ai.analysis,
            recommendations: ai.recommendations,
            rollback_steps: ai.rollback,
            status: 'New',
            audit_log_source: auditEntry.id,
          });

          // Update audit entry with change event link
          await base44.asServiceRole.entities.AuditLogEntry.update(auditEntry.id, {
            change_event_id: changeEvent.id
          });

          newChanges++;
        }

        // Update snapshot with change event id if it exists
      }
    }

    // Update integration last_sync and status
    await base44.asServiceRole.entities.Integration.update(integrationId, {
      status: 'Connected',
      last_sync: new Date().toISOString(),
      metadata: { ...metadata, last_error: null, policies_monitored: policies.length }
    });

    return { new_changes: newChanges, policies_checked: policies.length };

  } catch (error) {
    await base44.asServiceRole.entities.Integration.update(integrationId, {
      status: 'Error',
      metadata: { ...metadata, last_error: error.message }
    });
    throw error;
  }
}
