import {
  buildIntegrationEndpointUrl,
  buildIntegrationRequestHeaders,
  type IntegrationConfiguration,
} from './integrationService'

export type IntegrationConnectionStatus = 'connected' | 'pending' | 'disconnected'

export type IntegrationDocumentData = {
  fileName?: string
  fileType?: string
  fileSize?: number
  connectionStatus?: IntegrationConnectionStatus
  extractedAt?: string
  fetchLog?: string
  rules: unknown[]
  rawContent: string | null
}

type ComplianceAuditMetadata = {
  connectionStatus?: IntegrationConnectionStatus
  extractedAt?: string
  fetchLog?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false
  if (Array.isArray(value)) return value.some(hasValue)
  if (isRecord(value)) return Object.values(value).some(hasValue)
  return true
}

function formatLabel(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function normalizeKey(key: string) {
  return key.replace(/[_\s-]/g, '').toLowerCase()
}

function getRuleValue(rule: Record<string, unknown>, keys: string[]) {
  const wanted = new Set(keys.map(normalizeKey))
  const entry = Object.entries(rule).find(([key, value]) =>
    wanted.has(normalizeKey(key)) && hasValue(value),
  )
  return entry?.[1]
}

function formatAuditValue(value: unknown, depth = 1): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(value)
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'

  const indent = '  '.repeat(depth)
  if (Array.isArray(value)) {
    return value
      .filter(hasValue)
      .map((item) => {
        const rendered = formatAuditValue(item, depth + 1)
        return `${indent}- ${rendered.replace(/\n/g, `\n${indent}  `)}`
      })
      .join('\n')
  }
  if (isRecord(value)) {
    return Object.entries(value)
      .filter(([, entryValue]) => hasValue(entryValue))
      .map(([key, entryValue]) =>
        `${indent}${formatLabel(key)}: ${formatAuditValue(entryValue, depth + 1)}`,
      )
      .join('\n')
  }
  return ''
}

function getIntegrationEngine(integration: IntegrationConfiguration) {
  switch (integration.integrationType) {
    case 'REST':
      return 'REST_API'
    case 'GraphQL':
      return 'GRAPHQL_API'
    case 'SQL':
      return 'SQL_DATABASE'
    case 'NoSQL':
      return 'NOSQL_DATABASE'
  }
}

function getIntegrationTarget(integration: IntegrationConfiguration) {
  if (integration.integrationType === 'SQL') {
    return [integration.host, integration.port].filter(Boolean).join(':')
  }
  return integration.baseUrl
}

function getIntegrationCollection(integration: IntegrationConfiguration) {
  switch (integration.integrationType) {
    case 'REST':
    case 'GraphQL':
      return integration.rulesEndpoint
    case 'SQL':
      return [integration.databaseName, integration.schema].filter(Boolean).join(' / ')
    case 'NoSQL':
      return [integration.databaseName, integration.collection].filter(Boolean).join(' / ')
  }
}

function getRuleHeader(rule: unknown, index: number) {
  if (!isRecord(rule)) return `[Rule ${index + 1}]`

  const ruleId = getRuleValue(rule, ['id', 'ruleId'])
  const title = getRuleValue(rule, ['title', 'ruleTitle', 'name'])
  const identifier = typeof ruleId === 'string' || typeof ruleId === 'number'
    ? String(ruleId).trim()
    : ''
  const ruleTitle = typeof title === 'string' || typeof title === 'number'
    ? String(title).trim()
    : ''

  return `[Rule ${index + 1}]${identifier ? ` ${identifier}` : ''}${ruleTitle ? `: ${ruleTitle}` : ''}`
}

function formatRule(rule: unknown, index: number) {
  const lines = [getRuleHeader(rule, index)]
  if (!isRecord(rule)) {
    if (hasValue(rule)) lines.push(`Details: ${formatAuditValue(rule)}`)
    return lines.join('\n')
  }

  const headerKeys = new Set(['id', 'ruleid', 'title', 'ruletitle', 'name'])
  for (const [key, value] of Object.entries(rule)) {
    if (headerKeys.has(normalizeKey(key)) || !hasValue(value)) continue
    const formattedValue = formatAuditValue(value)
    if (!formattedValue) continue
    if (Array.isArray(value) || isRecord(value)) {
      lines.push(`${formatLabel(key)}:\n${formattedValue}`)
    } else {
      lines.push(`${formatLabel(key)}: ${formattedValue}`)
    }
  }
  return lines.join('\n')
}

export function generateComplianceAuditText(
  integration: IntegrationConfiguration,
  complianceRules: unknown[],
  metadata: ComplianceAuditMetadata = {},
): string {
  const rules = complianceRules.filter(hasValue)
  if (rules.length === 0) return ''

  const lines: string[] = []
  const bank = [
    integration.bankName.trim(),
    integration.bankIdentifier.trim() ? `(${integration.bankIdentifier.trim()})` : '',
  ].filter(Boolean).join(' ')
  const fields: Array<[string, string]> = [
    ['Bank', bank],
    ['Integration Source', integration.integrationName.trim()],
    ['Engine', getIntegrationEngine(integration)],
    ['Environment', integration.targetEnvironment.trim()],
    ['Target DB / Service', getIntegrationTarget(integration).trim()],
    ['Table / Collection', getIntegrationCollection(integration).trim()],
    ['Connection Status', metadata.connectionStatus ?? 'pending'],
    ['Extracted At', metadata.extractedAt?.trim() ?? ''],
    ['Fetch Log', metadata.fetchLog?.trim() ?? ''],
  ]

  for (const [label, value] of fields) {
    if (!value) continue
    const displayValue = label === 'Connection Status'
      ? value.charAt(0).toUpperCase() + value.slice(1)
      : value
    lines.push(`${label}: ${displayValue}`)
  }

  lines.push(
    `Rules Retrieved: ${rules.length}`,
    '',
    '='.repeat(60),
    '',
    `RETRIEVED COMPLIANCE RULES (${rules.length} RULES FOUND)`,
    '',
  )
  lines.push(...rules.map(formatRule))
  return lines.join('\n')
}

type GraphqlTypeRef = {
  kind?: string
  name?: string | null
  ofType?: GraphqlTypeRef | null
}

type GraphqlFieldInfo = {
  name: string
  args?: Array<{ name: string; type?: GraphqlTypeRef | null }>
  type?: GraphqlTypeRef | null
}

type GraphqlTypeInfo = {
  name?: string
  kind?: string
  fields?: GraphqlFieldInfo[] | null
}

function unwrapNamedType(typeRef: GraphqlTypeRef | null | undefined): {
  isList: boolean
  namedType: string | null
} {
  let current = typeRef
  let isList = false
  while (current) {
    if (current.kind === 'LIST') isList = true
    if (current.name) return { isList, namedType: current.name }
    current = current.ofType
  }
  return { isList, namedType: null }
}

function isScalarOrEnum(typeRef: GraphqlTypeRef | null | undefined): boolean {
  let current = typeRef
  while (current) {
    if (current.kind === 'SCALAR' || current.kind === 'ENUM') return true
    if (current.kind === 'OBJECT' || current.kind === 'INTERFACE' || current.kind === 'UNION') {
      return false
    }
    current = current.ofType
  }
  return false
}

function hasRequiredArgs(field: GraphqlFieldInfo): boolean {
  return (field.args ?? []).some((arg) => arg.type?.kind === 'NON_NULL')
}

async function postGraphql(
  url: string,
  method: string,
  headers: Record<string, string>,
  query: string,
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const normalizedMethod = method.toUpperCase() === 'GET' ? 'GET' : 'POST'
  const requestUrl = normalizedMethod === 'GET'
    ? `${url}${url.includes('?') ? '&' : '?'}query=${encodeURIComponent(query)}`
    : url
  const response = await fetch(requestUrl, {
    method: normalizedMethod,
    headers,
    body: normalizedMethod === 'POST' ? JSON.stringify({ query }) : undefined,
  })
  if (!response.ok) {
    throw new Error(`Endpoint returned HTTP ${response.status} ${response.statusText}`.trim())
  }
  const parsed: unknown = await response.json()
  if (!isRecord(parsed)) {
    throw new Error('GraphQL endpoint did not return a JSON object.')
  }
  const data = isRecord(parsed.data) ? parsed.data : null
  if (!data && Array.isArray(parsed.errors) && parsed.errors.length > 0) {
    const first = parsed.errors[0]
    const message = isRecord(first) && typeof first.message === 'string'
      ? first.message
      : 'GraphQL query failed.'
    throw new Error(message)
  }
  return { status: response.status, data }
}

function extractRulesFromRestPayload(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (!isRecord(payload)) return payload === null || payload === undefined ? [] : [payload]

  const candidateKeys = ['rules', 'complianceRules', 'data', 'items', 'results', 'records', 'policies']
  for (const key of candidateKeys) {
    const value = payload[key]
    if (Array.isArray(value)) return value
  }
  const firstArray = Object.values(payload).find((value) => Array.isArray(value))
  if (Array.isArray(firstArray)) return firstArray
  return [payload]
}

export async function loadIntegrationDocument(
  integration: IntegrationConfiguration,
): Promise<IntegrationDocumentData> {
  if (
    integration.integrationType === 'SQL'
    || (integration.integrationType === 'NoSQL' && !/^https?:\/\//i.test(integration.baseUrl.trim()))
  ) {
    throw new Error(
      'Direct TCP database document retrieval requires a backend gateway. Use a REST, GraphQL, or HTTPS endpoint to fetch live data.',
    )
  }

  const targetUrl = buildIntegrationEndpointUrl(integration)
  const headers = buildIntegrationRequestHeaders(integration)
  const extractedAt = new Date().toISOString()

  if (integration.integrationType === 'GraphQL') {
    const introspectionQuery = `
      query IntrospectComplianceSchema {
        __schema {
          queryType {
            name
            fields {
              name
              args { name type { kind } }
              type {
                kind
                name
                ofType { kind name ofType { kind name ofType { kind name } } }
              }
            }
          }
          types {
            name
            kind
            fields {
              name
              type { kind ofType { kind ofType { kind } } }
            }
          }
        }
      }
    `
    let rules: unknown[] = []
    let fetchLog: string

    try {
      const { status, data } = await postGraphql(
        targetUrl,
        integration.httpMethod,
        headers,
        introspectionQuery,
      )
      fetchLog = `HTTP ${status} from ${targetUrl}`

      const schema = isRecord(data?.__schema) ? data.__schema : null
      const queryType = schema && isRecord(schema.queryType) ? schema.queryType : null
      const queryFields = queryType && Array.isArray(queryType.fields)
        ? (queryType.fields as GraphqlFieldInfo[])
        : []
      const schemaTypes = schema && Array.isArray(schema.types)
        ? (schema.types as GraphqlTypeInfo[])
        : []

      const typeMap = new Map<string, GraphqlTypeInfo>()
      for (const typeInfo of schemaTypes) {
        if (typeInfo.name) typeMap.set(typeInfo.name, typeInfo)
      }

      const listCandidates = queryFields
        .filter((field) => !field.name.startsWith('__') && !hasRequiredArgs(field))
        .map((field) => ({ field, ...unwrapNamedType(field.type) }))
        .filter((entry) => entry.isList && entry.namedType && typeMap.get(entry.namedType)?.kind === 'OBJECT')
        .sort((a, b) => {
          const priority = /rule|compliance|policy|regulation|circular|audit|standard|control/i
          return Number(priority.test(b.field.name)) - Number(priority.test(a.field.name))
        })
        .slice(0, 3)

      const selections: string[] = []
      for (const candidate of listCandidates) {
        const objectType = candidate.namedType ? typeMap.get(candidate.namedType) : undefined
        const scalarFields = (objectType?.fields ?? [])
          .filter((subField) => isScalarOrEnum(subField.type))
          .slice(0, 12)
          .map((subField) => subField.name)
        if (scalarFields.length > 0) {
          selections.push(`${candidate.field.name} { ${scalarFields.join(' ')} }`)
        }
      }

      if (selections.length > 0) {
        const rulesResult = await postGraphql(
          targetUrl,
          integration.httpMethod,
          headers,
          `query FetchComplianceRules { ${selections.join(' ')} }`,
        )
        const resultData = rulesResult.data ?? {}
        rules = Object.entries(resultData).flatMap(([fieldName, value]) => {
          if (!Array.isArray(value)) return []
          return value.map((item) =>
            isRecord(item) ? { sourceField: fieldName, ...item } : { sourceField: fieldName, value: item },
          )
        })
        fetchLog = `HTTP ${rulesResult.status} · Queried ${listCandidates.map((c) => c.field.name).join(', ')}`
      } else if (queryFields.length > 0) {
        rules = queryFields
          .filter((field) => !field.name.startsWith('__'))
          .slice(0, 20)
          .map((field) => ({
            queryField: field.name,
            returnType: unwrapNamedType(field.type).namedType ?? 'Unknown',
          }))
      }
    } catch {
      const ping = await postGraphql(
        targetUrl,
        integration.httpMethod,
        headers,
        'query VerifyEndpoint { __typename }',
      )
      fetchLog = `HTTP ${ping.status} from ${targetUrl}`
      if (ping.data) rules = [ping.data]
    }

    const rawContent = generateComplianceAuditText(integration, rules, {
      connectionStatus: 'connected',
      extractedAt,
      fetchLog,
    })

    return {
      fileName: `${integration.integrationName} (${integration.integrationType})`,
      fileType: 'GRAPHQL',
      fileSize: rawContent ? new Blob([rawContent]).size : undefined,
      connectionStatus: 'connected',
      extractedAt,
      fetchLog,
      rules,
      rawContent: rawContent || null,
    }
  }

  const method = integration.httpMethod.toUpperCase() === 'POST' ? 'POST' : 'GET'
  const response = await fetch(targetUrl, {
    method,
    headers,
    body: method === 'POST' ? '{}' : undefined,
  })
  if (!response.ok) {
    throw new Error(`Endpoint returned HTTP ${response.status} ${response.statusText}`.trim())
  }

  const contentType = response.headers.get('content-type') ?? ''
  let rules: unknown[]
  if (contentType.includes('application/json')) {
    const payload: unknown = await response.json()
    rules = extractRulesFromRestPayload(payload)
  } else {
    const text = await response.text()
    rules = text.trim() ? [{ rawResponse: text.trim() }] : []
  }

  const fetchLog = `HTTP ${response.status} from ${targetUrl}`
  const rawContent = generateComplianceAuditText(integration, rules, {
    connectionStatus: 'connected',
    extractedAt,
    fetchLog,
  })

  return {
    fileName: `${integration.integrationName} (${integration.integrationType})`,
    fileType: 'REST',
    fileSize: rawContent ? new Blob([rawContent]).size : undefined,
    connectionStatus: 'connected',
    extractedAt,
    fetchLog,
    rules,
    rawContent: rawContent || null,
  }
}
