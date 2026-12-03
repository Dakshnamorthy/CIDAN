import { supabase, supabaseConfigError } from '../lib/supabase'
import type { ComplianceRisk, TestCase } from '../data/complianceAnalysis'
import { getActiveBankProfile } from './bankDataService'
import { loadIntegrationDocument } from './integrationDocumentService'
import { buildIntegrationEndpointUrl, type IntegrationConfiguration } from './integrationService'

export const DEFAULT_AGENT_BASE_URL = 'https://virtusa-agent.onrender.com'
export const AGENT_API_BASE_URL = (
  import.meta.env.VITE_CIDAN_API_URL?.trim() || DEFAULT_AGENT_BASE_URL
).replace(/\/+$/, '')
const AGENT_FETCH_BASE_URL =
  import.meta.env.DEV && !import.meta.env.VITE_CIDAN_API_URL?.trim()
    ? '/cidan-agent'
    : AGENT_API_BASE_URL

export type AgentPolicyComparison = {
  id: string
  classification?: string
  confidenceScore?: number
  oldRule: {
    label: string
    badge: string
    title: string
    description: string
  }
  newRule: {
    label: string
    badge: string
    title: string
    description: string
  }
}

export type AgentComplianceAnalysis = {
  source: 'virtusa-agent'
  endpointUrl: string
  workflowId: string
  analysisName: string
  status: string
  engineUsed: string
  generatedAt: string
  summary: string
  metrics: {
    totalRules: number
    additionsCount: number
    modificationsCount: number
    removalsCount: number
    clarificationsCount: number
    manualReviewCount: number
  }
  policyComparisons: AgentPolicyComparison[]
  testCases: TestCase[]
  complianceRisks: ComplianceRisk[]
  markdownReport: string
  rawOutput: unknown
}

export type RunAgentAnalysisInput = {
  existingRules: File[]
  newRule: File[]
  selectedIntegration?: IntegrationConfiguration | null
  onStageChange?: (stageIndex: number) => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return fallback
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function formatObjectSummary(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (!isRecord(value)) return ''
  const preferredKeys = ['description', 'summary', 'rule_text', 'text', 'title', 'name', 'condition', 'action']
  for (const key of preferredKeys) {
    const candidate = asString(value[key])
    if (candidate) return candidate
  }
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return ''
  }
}

function getJwtAlgorithm(token: string): string | null {
  try {
    const headerSegment = token.split('.')[0]
    if (!headerSegment) return null
    const base64 = headerSegment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const header = JSON.parse(atob(padded)) as { alg?: unknown }
    return typeof header.alg === 'string' ? header.alg : null
  } catch {
    return null
  }
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!supabase) {
    throw new Error(supabaseConfigError ?? 'Supabase is not configured.')
  }

  const { data, error } = await supabase.auth.getSession()
  if (error) throw new Error(`Could not read the Supabase session: ${error.message}`)

  const currentSession = data.session
  const nowSeconds = Math.floor(Date.now() / 1000)
  const isExpiringSoon =
    currentSession?.expires_at !== undefined && currentSession.expires_at <= nowSeconds + 60

  if (!currentSession?.access_token || forceRefresh || isExpiringSoon) {
    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession()
    if (!refreshError && refreshed.session?.access_token) {
      return refreshed.session.access_token
    }
    if (!currentSession?.access_token) {
      throw new Error('Your Supabase session expired. Sign out and sign in again before running CIDAN Agent analysis.')
    }
    if (forceRefresh) {
      throw new Error(
        `Your Supabase session could not be refreshed (${refreshError?.message ?? 'expired token'}). Sign out and sign in again.`,
      )
    }
  }

  return currentSession.access_token
}

async function getOptionalBankId(): Promise<string | null> {
  try {
    const profile = await getActiveBankProfile()
    return profile.bank_id
  } catch {
    return null
  }
}

function parseBody(text: string): unknown {
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

function extractErrorDetail(body: unknown): string {
  if (typeof body === 'string') return body.slice(0, 300)
  if (!isRecord(body)) return ''
  const detail = body.detail ?? body.message ?? body.error
  if (typeof detail === 'string') return detail.slice(0, 300)
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    if (isRecord(first) && typeof first.msg === 'string') return first.msg
  }
  return ''
}

class AgentHttpError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AgentHttpError'
    this.status = status
  }
}

async function performAgentFetch(
  path: string,
  options: {
    method: 'GET' | 'POST'
    accessToken: string
    json?: unknown
    formData?: FormData
    timeoutMs?: number
  },
): Promise<{ response: Response; body: unknown }> {
  const url = `${AGENT_FETCH_BASE_URL}${path}`
  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? 60_000
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  const headers: Record<string, string> = {
    Authorization: `Bearer ${options.accessToken}`,
    Accept: 'application/json',
  }
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(url, {
      method: options.method,
      headers,
      body: options.formData ?? (options.json !== undefined ? JSON.stringify(options.json) : undefined),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`CIDAN Agent request to ${path} timed out after ${Math.round(timeoutMs / 1000)}s.`, {
        cause: error,
      })
    }
    throw new Error(`Could not reach CIDAN Agent at ${AGENT_API_BASE_URL}. Check network connectivity or CORS.`, {
      cause: error,
    })
  } finally {
    window.clearTimeout(timer)
  }

  const body = parseBody(await response.text())
  return { response, body }
}

async function agentRequest(
  path: string,
  options: {
    method: 'GET' | 'POST'
    accessToken: string
    json?: unknown
    formData?: FormData
    timeoutMs?: number
  },
): Promise<unknown> {
  let tokenUsed = options.accessToken
  let { response, body } = await performAgentFetch(path, { ...options, accessToken: tokenUsed })

  if (response.status === 401) {
    tokenUsed = await getAccessToken(true)
    const retried = await performAgentFetch(path, { ...options, accessToken: tokenUsed })
    response = retried.response
    body = retried.body
  }

  if (!response.ok) {
    const detail = extractErrorDetail(body)
    if (response.status === 401) {
      const alg = getJwtAlgorithm(tokenUsed)
      const algHint = alg ? ` (JWT alg: ${alg})` : ''
      throw new AgentHttpError(
        `CIDAN Agent (${path}) returned HTTP 401${detail ? `: ${detail}` : ''}${algHint}. Render's backend rejected your Supabase access token — verify SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_JWT_SECRET (or JWKS for ES256) in Render Environment.`,
        401,
      )
    }
    throw new AgentHttpError(
      `CIDAN Agent (${path}) failed with HTTP ${response.status}${detail ? `: ${detail}` : ''}.`,
      response.status,
    )
  }
  return body
}

function mapDeltaToComparison(delta: Record<string, unknown>, index: number): AgentPolicyComparison {
  const ruleName = asString(delta.rule_name ?? delta.title ?? delta.name, `Policy Rule ${index + 1}`)
  const classification = asString(delta.classification, 'RULE DELTA')
  const prevRep = delta.previous_rule_representation ?? delta.old_rule ?? delta.existing_rule
  const newRep = delta.new_requirement_representation ?? delta.proposed_change ?? delta.new_rule
  const reason = asString(delta.reason ?? delta.description)
  const impact = asString(delta.impact_assessment)
  const diffs = Array.isArray(delta.identified_differences)
    ? delta.identified_differences
      .filter(isRecord)
      .map((diff) => `${asString(diff.field)}: ${asString(diff.previous_value, '—')} -> ${asString(diff.proposed_value, '—')}`)
      .filter(Boolean)
      .join('; ')
    : ''

  return {
    id: asString(delta.id, `DELTA-${index + 1}`),
    classification,
    confidenceScore: typeof delta.confidence_score === 'number' ? delta.confidence_score : undefined,
    oldRule: {
      label: 'EXISTING RULE / BASELINE',
      badge: classification,
      title: asString(isRecord(prevRep) ? prevRep.title ?? prevRep.rule_name : '', `${ruleName} (Baseline)`),
      description: formatObjectSummary(prevRep) || reason || 'Existing policy baseline evaluated by CIDAN Agent.',
    },
    newRule: {
      label: 'PROPOSED REQUIREMENT / AGENT OUTPUT',
      badge: asString(delta.regulatory_obligation_id, `OBL-${String(index + 1).padStart(3, '0')}`),
      title: ruleName,
      description:
        formatObjectSummary(newRep)
        || [reason, diffs, impact].filter(Boolean).join(' · ')
        || 'Updated regulatory requirement generated by CIDAN Agent.',
    },
  }
}

function mapTestCase(item: unknown, index: number): TestCase | null {
  if (!isRecord(item)) return null
  const id = asString(item.id ?? item.test_id, `TC-${String(index + 1).padStart(3, '0')}`)
  const title = asString(item.scenario_name ?? item.title ?? item.name, `Verification Case ${index + 1}`)
  const testType = asString(item.test_type)
  const rawStatus = asString(item.status ?? item.result).toUpperCase()
  const status: TestCase['status'] =
    rawStatus === 'PASS' || rawStatus === 'PASSED' ? 'PASS' : 'NEEDS REVIEW'
  const inputSummary = formatObjectSummary(item.input_data)
  const expectedSummary = formatObjectSummary(item.expected_result)

  return {
    id,
    title,
    description:
      asString(item.description)
      || [testType ? `[${testType}]` : '', inputSummary].filter(Boolean).join(' ')
      || 'Generated by CIDAN Agent.',
    status,
    observation: asString(item.observation) || (inputSummary ? `Input: ${inputSummary}` : 'Evaluated by CIDAN Agent.'),
    validation: asString(item.validation) || (expectedSummary ? `Expected: ${expectedSummary}` : 'Awaiting reviewer confirmation.'),
  }
}

function mapRiskSeverity(rawSeverity: string): ComplianceRisk['severity'] {
  const normalized = rawSeverity.toUpperCase()
  if (/(HIGH|CRITICAL|RED|ERROR|FAIL)/.test(normalized)) return 'red'
  if (/(MEDIUM|AMBER|WARN|NEEDS_REVIEW|REVIEW)/.test(normalized)) return 'amber'
  return 'purple'
}

function mapRisk(item: unknown, index: number): ComplianceRisk | null {
  if (!isRecord(item)) return null
  const rawSeverity = asString(item.severity ?? item.level ?? item.review_status, 'MEDIUM')
  const title = asString(item.title ?? item.rule_name ?? item.name, `Compliance Finding ${index + 1}`)
  const description = asString(
    item.description ?? item.reason ?? item.impact_assessment ?? item.message,
    'Review required based on CIDAN Agent analysis.',
  )
  return {
    id: asString(item.id, `RISK-${String(index + 1).padStart(3, '0')}`),
    category: asString(item.category ?? item.classification, 'COMPLIANCE FINDING').toUpperCase(),
    title,
    description,
    severity: mapRiskSeverity(rawSeverity),
    whyItMatters: asString(item.why_it_matters ?? item.impact_assessment, description),
    recommendation: asString(item.recommendation ?? item.remediation ?? item.action, 'Confirm finding with Compliance Officer before deployment.'),
    owner: asString(item.owner, 'Compliance Officer / Policy Owner'),
  }
}

function findArray(sources: Record<string, unknown>[], keys: string[]): unknown[] {
  for (const source of sources) {
    for (const key of keys) {
      const value = source[key]
      if (Array.isArray(value) && value.length > 0) return value
    }
  }
  return []
}

function findString(sources: Record<string, unknown>[], keys: string[]): string {
  for (const source of sources) {
    for (const key of keys) {
      const value = asString(source[key])
      if (value) return value
    }
  }
  return ''
}

function normalizeAgentResponse(params: {
  endpointUrl: string
  analysisName: string
  rawPayload: unknown
  extraTestCases?: unknown[]
}): AgentComplianceAnalysis {
  const { endpointUrl, analysisName, rawPayload, extraTestCases = [] } = params
  const root = isRecord(rawPayload) ? rawPayload : {}
  const nestedSources: Record<string, unknown>[] = [root]
  for (const key of ['result', 'report', 'analysis', 'delta_analysis', 'workflow', 'data']) {
    if (isRecord(root[key])) nestedSources.push(root[key])
  }

  const rawDeltas = findArray(nestedSources, [
    'deltas',
    'rule_deltas',
    'policy_deltas',
    'changes',
    'policy_comparisons',
    'obligations',
  ])
  const policyComparisons: AgentPolicyComparison[] = rawDeltas
    .filter(isRecord)
    .map(mapDeltaToComparison)

  if (policyComparisons.length === 0) {
    const oldRuleObj = nestedSources.map((s) => s.old_rule ?? s.existing_rule).find(isRecord)
    const newRuleObj = nestedSources.map((s) => s.new_rule ?? s.proposed_rule).find(isRecord)
    if (oldRuleObj || newRuleObj) {
      policyComparisons.push(
        mapDeltaToComparison(
          {
            rule_name: analysisName,
            previous_rule_representation: oldRuleObj ?? null,
            new_requirement_representation: newRuleObj ?? null,
            reason: findString(nestedSources, ['summary', 'reason']),
          },
          0,
        ),
      )
    }
  }

  const rawTests = [
    ...findArray(nestedSources, ['test_cases', 'testCases', 'tests', 'verification_tests', 'sandbox_tests']),
    ...extraTestCases,
  ]
  const testCases = rawTests
    .map(mapTestCase)
    .filter((item): item is TestCase => item !== null)

  const rawRisks = findArray(nestedSources, [
    'risks',
    'compliance_risks',
    'problems',
    'issues',
    'findings',
    'validation_findings',
    'gaps',
  ])
  let complianceRisks = rawRisks
    .map(mapRisk)
    .filter((item): item is ComplianceRisk => item !== null)

  if (complianceRisks.length === 0 && rawDeltas.length > 0) {
    complianceRisks = rawDeltas
      .filter(isRecord)
      .filter((delta) => Boolean(asString(delta.impact_assessment) || asString(delta.reason)))
      .slice(0, 6)
      .map((delta, index) => ({
        id: asString(delta.id, `RISK-${String(index + 1).padStart(3, '0')}`),
        category: asString(delta.classification, 'POLICY IMPACT').toUpperCase(),
        title: asString(delta.rule_name, `Rule Delta ${index + 1}`),
        description: asString(delta.reason, 'Rule change detected by CIDAN Agent.'),
        severity: mapRiskSeverity(asString(delta.review_status, 'AMBER')),
        whyItMatters: asString(delta.impact_assessment, asString(delta.reason, 'Requires compliance review.')),
        recommendation: 'Review rule difference and approve updated policy controls before deployment.',
        owner: 'Compliance Officer / Legal Team',
      }))
  }

  const summary = findString(nestedSources, [
    'summary',
    'executive_summary',
    'analysis_summary',
    'message',
    'conclusion',
  ])
  const markdownReport = findString(nestedSources, [
    'markdown',
    'markdown_report',
    'report_markdown',
  ])

  const workflowId = findString(nestedSources, ['workflow_id', 'id']) || `WF-${Date.now()}`
  const status = findString(nestedSources, ['status']) || 'COMPLETED'
  const engineUsed = findString(nestedSources, ['engine_used', 'llm_model', 'model']) || 'CIDAN_AI'

  return {
    source: 'virtusa-agent',
    endpointUrl,
    workflowId,
    analysisName: findString(nestedSources, ['analysis_name', 'title']) || analysisName,
    status,
    engineUsed,
    generatedAt: new Date().toISOString(),
    summary,
    metrics: {
      totalRules: asNumber(root.total_rules, policyComparisons.length),
      additionsCount: asNumber(root.additions_count, 0),
      modificationsCount: asNumber(root.modifications_count, 0),
      removalsCount: asNumber(root.removals_count, 0),
      clarificationsCount: asNumber(root.clarifications_count, 0),
      manualReviewCount: asNumber(root.manual_review_count, complianceRisks.length),
    },
    policyComparisons,
    testCases,
    complianceRisks,
    markdownReport,
    rawOutput: rawPayload,
  }
}

function mergeWorkflowPayload(
  analyzePayload: unknown,
  detailPayload: unknown,
  reportPayload: unknown,
  markdownPayload: unknown,
): Record<string, unknown> {
  const merged: Record<string, unknown> = {}
  for (const part of [analyzePayload, detailPayload, reportPayload]) {
    if (isRecord(part)) Object.assign(merged, part)
  }
  if (typeof markdownPayload === 'string' && markdownPayload.trim()) {
    merged.markdown_report = markdownPayload
  } else if (isRecord(markdownPayload) && typeof markdownPayload.markdown === 'string') {
    merged.markdown_report = markdownPayload.markdown
  }
  return merged
}

export async function runAgentComplianceAnalysis(
  input: RunAgentAnalysisInput,
): Promise<AgentComplianceAnalysis> {
  const { existingRules, newRule, selectedIntegration, onStageChange } = input
  const accessToken = await getAccessToken()
  const bankId = await getOptionalBankId()

  if (existingRules.length > 0 && newRule.length > 0) {
    onStageChange?.(0)
    const uploadForm = new FormData()
    uploadForm.append('handbook', existingRules[0])
    uploadForm.append('circular', newRule[0])

    let uploadedWithDocumentsEndpoint: boolean
    try {
      await agentRequest('/documents/upload', {
        method: 'POST',
        accessToken,
        formData: uploadForm,
      })
      uploadedWithDocumentsEndpoint = true
    } catch (error) {
      // Only fall back when /documents/upload rejects the route or file format; surface auth/network errors directly.
      if (error instanceof AgentHttpError && [400, 404, 405, 415, 422].includes(error.status)) {
        uploadedWithDocumentsEndpoint = false
      } else {
        throw error
      }
    }

    if (uploadedWithDocumentsEndpoint) {
      onStageChange?.(1)
      await agentRequest('/ingest', { method: 'POST', accessToken })

      onStageChange?.(2)
      const analyzeResult = await agentRequest('/workflows/analyze', {
        method: 'POST',
        accessToken,
      })

      onStageChange?.(3)
      const analyzeRecord = isRecord(analyzeResult) ? analyzeResult : {}
      const workflowId = asString(analyzeRecord.workflow_id ?? analyzeRecord.id)

      let detailPayload: unknown = null
      let reportPayload: unknown = null
      let markdownPayload: unknown = null
      if (workflowId) {
        const [detailRes, reportRes, mdRes] = await Promise.allSettled([
          agentRequest(`/workflows/${encodeURIComponent(workflowId)}`, { method: 'GET', accessToken }),
          agentRequest(`/workflows/${encodeURIComponent(workflowId)}/report`, { method: 'GET', accessToken }),
          agentRequest(`/workflows/${encodeURIComponent(workflowId)}/report/markdown`, { method: 'GET', accessToken }),
        ])
        if (detailRes.status === 'fulfilled') detailPayload = detailRes.value
        if (reportRes.status === 'fulfilled') reportPayload = reportRes.value
        if (mdRes.status === 'fulfilled') markdownPayload = mdRes.value
      }

      const merged = mergeWorkflowPayload(analyzeResult, detailPayload, reportPayload, markdownPayload)
      return normalizeAgentResponse({
        endpointUrl: `${AGENT_API_BASE_URL}/workflows/analyze`,
        analysisName: newRule[0].name,
        rawPayload: Object.keys(merged).length > 0 ? merged : analyzeResult,
      })
    }

    // Fallback for non-PDF files or when /documents/upload declines a format:
    // extract rules from both files and run /deltas/analyze + /testing/generate-cases.
    onStageChange?.(1)
    const existingForm = new FormData()
    existingForm.append('file', existingRules[0])
    const circularForm = new FormData()
    circularForm.append('file', newRule[0])

    const [extractedExisting, extractedCircular] = await Promise.all([
      agentRequest(`/rules/extract-file${bankId ? `?bank_id=${encodeURIComponent(bankId)}` : ''}`, {
        method: 'POST',
        accessToken,
        formData: existingForm,
      }),
      agentRequest(`/rules/extract-file${bankId ? `?bank_id=${encodeURIComponent(bankId)}` : ''}`, {
        method: 'POST',
        accessToken,
        formData: circularForm,
      }),
    ])

    onStageChange?.(2)
    const deltaPayload = await agentRequest('/deltas/analyze', {
      method: 'POST',
      accessToken,
      json: {
        analysis_name: `Analysis for ${newRule[0].name}`,
        circular_number: newRule[0].name,
        circular_obligations: Array.isArray(extractedCircular) ? extractedCircular : [],
        existing_rules: Array.isArray(extractedExisting) ? extractedExisting : [],
        bank_id: bankId,
      },
    })

    onStageChange?.(3)
    let extraTestCases: unknown[] = []
    if (Array.isArray(extractedCircular) && isRecord(extractedCircular[0])) {
      try {
        const generated = await agentRequest('/testing/generate-cases', {
          method: 'POST',
          accessToken,
          json: { rule_ir: extractedCircular[0], bank_id: bankId },
        })
        if (Array.isArray(generated)) extraTestCases = generated
      } catch {
        extraTestCases = []
      }
    }

    return normalizeAgentResponse({
      endpointUrl: `${AGENT_API_BASE_URL}/deltas/analyze`,
      analysisName: newRule[0].name,
      rawPayload: deltaPayload,
      extraTestCases,
    })
  }

  if (selectedIntegration) {
    onStageChange?.(0)
    const integrationDoc = await loadIntegrationDocument(selectedIntegration)
    const integrationRules = integrationDoc.rules.filter(isRecord)

    let circularObligations: Record<string, unknown>[] | null = null
    if (newRule.length > 0) {
      onStageChange?.(1)
      const circularForm = new FormData()
      circularForm.append('file', newRule[0])
      const extracted = await agentRequest(
        `/rules/extract-file${bankId ? `?bank_id=${encodeURIComponent(bankId)}` : ''}`,
        { method: 'POST', accessToken, formData: circularForm },
      )
      if (Array.isArray(extracted)) {
        circularObligations = extracted.filter(isRecord)
      }
    } else {
      onStageChange?.(1)
    }

    onStageChange?.(2)
    const analysisTitle = newRule[0]?.name || selectedIntegration.integrationName
    const endpointLocation = buildIntegrationEndpointUrl(selectedIntegration)
    const deltaPayload = await agentRequest('/deltas/analyze', {
      method: 'POST',
      accessToken,
      json: {
        analysis_name: analysisTitle,
        circular_number: selectedIntegration.integrationName,
        circular_text:
          integrationDoc.rawContent
          || `Compliance rules retrieved from ${endpointLocation} (${integrationDoc.rules.length} entries).`,
        circular_obligations: circularObligations,
        existing_rules: integrationRules,
        bank_id: bankId,
      },
    })

    onStageChange?.(3)
    let extraTestCases: unknown[] = []
    const testRuleSeed = circularObligations?.[0] ?? integrationRules[0]
    if (testRuleSeed) {
      try {
        const generated = await agentRequest('/testing/generate-cases', {
          method: 'POST',
          accessToken,
          json: { rule_ir: testRuleSeed, bank_id: bankId },
        })
        if (Array.isArray(generated)) extraTestCases = generated
      } catch {
        extraTestCases = []
      }
    }

    return normalizeAgentResponse({
      endpointUrl: `${AGENT_API_BASE_URL}/deltas/analyze`,
      analysisName: analysisTitle,
      rawPayload: deltaPayload,
      extraTestCases,
    })
  }

  throw new Error('Upload existing rules and a new circular, or select a verified integration source.')
}
