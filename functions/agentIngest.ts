import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';
import OpenAI from 'npm:openai@4.28.0';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

// ─── Types ────────────────────────────────────────────────────────────────────

interface PolicySnapshot {
  policy_id:     string;
  policy_name:   string;
  policy_type:   string;
  version:       number;
  snapshot_data: Record<string, unknown>;
  raw_json:      string;
  captured_at:   string;
  prev_version:  number;
  prev_fp:       string;
  curr_fp:       string;
}

interface AgentPayload {
  integration_id:   string;
  agent_version:    string;
  collected_at:     string;
  policy_snapshots: PolicySnapshot[];
  audit_entries:    Record<string, unknown>[];
}

// ─── Diff helper ──────────────────────────────────────────────────────────────

function diffObjects(oldObj: Record<string, unknown>, newObj: Record<string, unknown>) {
  const changes: { field: string; from: unknown; to: unknown }[] = [];
  const keys = new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]);
  for (const key of keys) {
    if (JSON.stringify(oldObj?.[key]) !== JSON.stringify(newObj?.[key])) {
      changes.push({ field: key, from: oldObj?.[key], to: newObj?.[key] });
    }
  }
  const summary = changes.length === 0
    ? 'No structural changes.'
    : `${changes.length} field(s) changed: ${changes.map(c => c.field).join(', ')}`;
  return { summary, details: { changes } };
}

// ─── AI Analysis ─────────────────────────────────────────────────────────────

async function analyzeChange(policyName: string, diff: ReturnType<typeof diffObjects>, oldSnap: unknown, newSnap: unknown) {
  if (!OPENAI_API_KEY) {
    return { analysis: 'AI analysis unavailable — OPENAI_API_KEY not set.', recommendations: '', rollback: '', riskScore: 5, riskLevel: 'Medium' };
  }
  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
  const prompt = `You are a senior cybersecurity analyst specializing in DLP policy management.

Policy change detected in Symantec DLP:
- Policy: ${policyName}
- Changes: ${JSON.stringify(diff.details?.changes || [], null, 2)}
- Before: ${JSON.stringify(oldSnap, null, 2).slice(0, 1500)}
- After:  ${JSON.stringify(newSnap, null, 2).slice(0, 1500)}

Respond with JSON only:
{
  "risk_score": <1-10>,
  "risk_level": "Critical|High|Medium|Low|Info",
  "ai_analysis": "<2-4 sentence analysis>",
  "recommendations": "<bullet-point recommendations>",
  "rollback_steps": "<step-by-step rollback instructions>"
}`;

  const res = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });
  const r = JSON.parse(res.choices[0].message.content || '{}');
  return {
    analysis:      r.ai_analysis     || '',
    recommendations: r.recommendations || '',
    rollback:      r.rollback_steps   || '',
    riskScore:     r.risk_score       || 5,
    riskLevel:     r.risk_level       || 'Medium',
  };
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

async function verifyAgentKey(base44: ReturnType<typeof createClientFromRequest>, integrationId: string, agentKey: string): Promise<boolean> {
  try {
    const results = await base44.asServiceRole.entities.Integration.filter({ id: integrationId });
    const integration = results[0];
    if (!integration) return false;
    // Agent key is stored in metadata.agent_key
    return integration.metadata?.agent_key === agentKey;
  } catch {
    return false;
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Auth
    const agentKey     = req.headers.get('X-Agent-Key')     || '';
    const integrationId = req.headers.get('X-Integration')  || '';

    if (!agentKey || !integrationId) {
      return Response.json({ error: 'Missing X-Agent-Key or X-Integration header' }, { status: 401 });
    }

    const authed = await verifyAgentKey(base44, integrationId, agentKey);
    if (!authed) {
      return Response.json({ error: 'Invalid agent key or integration ID' }, { status: 403 });
    }

    const payload: AgentPayload = await req.json();
    let snapshotsStored = 0;
    let changesCreated  = 0;

    // ── Process each policy snapshot ─────────────────────────────────────
    for (const snap of (payload.policy_snapshots || [])) {
      const isFirstSnapshot = !snap.prev_fp;

      // Save new snapshot record
      const newSnapRecord = await base44.asServiceRole.entities.PolicySnapshot.create({
        integration_id: integrationId,
        policy_id:      snap.policy_id,
        policy_name:    snap.policy_name,
        policy_type:    snap.policy_type,
        version:        snap.version,
        snapshot_data:  snap.snapshot_data,
        raw_json:       snap.raw_json,
        captured_at:    snap.captured_at,
        captured_by:    `agent-v${payload.agent_version}`,
      });
      snapshotsStored++;

      // Skip change event for first-time captures (no previous state to diff against)
      if (isFirstSnapshot) {
        console.log(`First snapshot for ${snap.policy_name} — baseline captured, no change event.`);
        continue;
      }

      // Find previous snapshot
      const prevSnaps = await base44.asServiceRole.entities.PolicySnapshot.filter({
        integration_id: integrationId,
        policy_id:      snap.policy_id,
      });
      prevSnaps.sort((a: any, b: any) => (b.version || 0) - (a.version || 0));
      const prevSnap = prevSnaps.find((s: any) => s.id !== newSnapRecord.id);

      const oldData = prevSnap?.snapshot_data || {};
      const newData = snap.snapshot_data || {};
      const diff    = diffObjects(oldData as Record<string, unknown>, newData as Record<string, unknown>);

      // AI analysis
      const ai = await analyzeChange(snap.policy_name, diff, oldData, newData);

      // Create change event
      await base44.asServiceRole.entities.PolicyChangeEvent.create({
        integration_id:       integrationId,
        policy_id:            snap.policy_id,
        policy_name:          snap.policy_name,
        changed_by:           `agent-v${payload.agent_version}`,
        changed_at:           snap.captured_at,
        previous_snapshot_id: prevSnap?.id || null,
        new_snapshot_id:      newSnapRecord.id,
        diff_summary:         diff.summary,
        diff_details:         diff.details,
        risk_score:           ai.riskScore,
        risk_level:           ai.riskLevel,
        ai_analysis:          ai.analysis,
        recommendations:      ai.recommendations,
        rollback_steps:       ai.rollback,
        status:               'New',
        audit_log_source:     'on-prem-agent',
      });
      changesCreated++;
    }

    // ── Process audit log entries ─────────────────────────────────────────
    for (const entry of (payload.audit_entries || [])) {
      const e = entry as Record<string, unknown>;
      await base44.asServiceRole.entities.AuditLogEntry.create({
        integration_id: integrationId,
        event_type:     String(e.messageType || 'incident'),
        event_time:     String(e.creationDate || payload.collected_at),
        actor:          String(e.userName     || 'unknown'),
        resource_type:  'policy',
        resource_id:    String(e.policyId     || ''),
        resource_name:  String(e.policyName   || ''),
        action:         String(e.messageSource || 'detected'),
        raw_event:      e,
        processed:      true,
      });
    }

    // ── Update integration status + last_sync ─────────────────────────────
    await base44.asServiceRole.entities.Integration.update(integrationId, {
      status:    'Connected',
      last_sync: payload.collected_at,
      metadata: {
        last_agent_version:  payload.agent_version,
        last_agent_push:     payload.collected_at,
        policies_monitored:  payload.policy_snapshots?.length || 0,
      },
    });

    console.log(`[agentIngest] integration=${integrationId} snapshots=${snapshotsStored} changes=${changesCreated} audit=${payload.audit_entries?.length || 0}`);

    return Response.json({
      ok:               true,
      snapshots_stored: snapshotsStored,
      changes_created:  changesCreated,
      audit_stored:     payload.audit_entries?.length || 0,
    });

  } catch (err) {
    console.error('agentIngest error:', err);
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }
});
