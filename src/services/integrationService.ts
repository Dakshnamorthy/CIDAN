export type IntegrationType = 'REST' | 'GraphQL' | 'SQL' | 'NoSQL'

export type IntegrationConfiguration = {
  bankName: string
  bankIdentifier: string
  integrationName: string
  targetEnvironment: string
  integrationType: IntegrationType
  baseUrl: string
  rulesEndpoint: string
  httpMethod: string
  authenticationType: string
  credentialReference: string
  customHeaders: Record<string, string>
  databaseType: string
  host: string
  port: string
  databaseName: string
  schema: string
  connectionReference: string
  collection: string
}

export type IntegrationVerificationResult = {
  endpointUrl: string
  verifiedAt: string
  statusCode: number
}

export class IntegrationVerificationUnavailableError extends Error {
  constructor(message?: string) {
    super(
      message
        ?? 'Browser apps cannot open direct TCP database connections (MySQL, PostgreSQL, MongoDB, Redis). A backend gateway service is required for live database verification.',
    )
    this.name = 'IntegrationVerificationUnavailableError'
  }
}

export function buildIntegrationEndpointUrl(configuration: IntegrationConfiguration): string {
  const baseUrl = configuration.baseUrl.trim()
  const endpoint = configuration.rulesEndpoint.trim()
  if (!endpoint) return baseUrl
  return `${baseUrl.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`
}

export function buildIntegrationRequestHeaders(
  configuration: IntegrationConfiguration,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...configuration.customHeaders,
  }
  const hasContentType = Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')
  if (!hasContentType && (configuration.integrationType === 'GraphQL' || configuration.httpMethod === 'POST')) {
    headers['Content-Type'] = 'application/json'
  }
  return headers
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 12_000,
): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(
        `Connection to ${url} timed out after ${Math.round(timeoutMs / 1000)}s.`,
        { cause: error },
      )
    }
    throw new Error(
      `Could not reach ${url}. Verify the URL and ensure the endpoint allows browser CORS requests.`,
      { cause: error },
    )
  } finally {
    window.clearTimeout(timer)
  }
}

async function executeGraphqlCheck(
  url: string,
  method: string,
  headers: Record<string, string>,
  query: string,
): Promise<{ response: Response; payload: Record<string, unknown> | null }> {
  const normalizedMethod = method.toUpperCase() === 'GET' ? 'GET' : 'POST'
  const requestUrl = normalizedMethod === 'GET'
    ? `${url}${url.includes('?') ? '&' : '?'}query=${encodeURIComponent(query)}`
    : url
  const response = await fetchWithTimeout(requestUrl, {
    method: normalizedMethod,
    headers,
    body: normalizedMethod === 'POST' ? JSON.stringify({ query }) : undefined,
  })

  let payload: Record<string, unknown> | null = null
  try {
    const parsed: unknown = await response.json()
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      payload = parsed as Record<string, unknown>
    }
  } catch {
    payload = null
  }
  return { response, payload }
}

function getGraphqlErrorMessage(payload: Record<string, unknown> | null): string | null {
  if (!payload || !Array.isArray(payload.errors) || payload.errors.length === 0) return null
  const first = payload.errors[0]
  if (typeof first === 'object' && first !== null && 'message' in first && typeof first.message === 'string') {
    return first.message
  }
  return 'GraphQL endpoint returned an error.'
}

export async function verifyIntegrationConfiguration(
  configuration: IntegrationConfiguration,
): Promise<IntegrationVerificationResult> {
  if (configuration.integrationType === 'SQL') {
    throw new IntegrationVerificationUnavailableError()
  }

  if (
    configuration.integrationType === 'NoSQL'
    && !/^https?:\/\//i.test(configuration.baseUrl.trim())
  ) {
    throw new IntegrationVerificationUnavailableError()
  }

  const endpointUrl = buildIntegrationEndpointUrl(configuration)
  const headers = buildIntegrationRequestHeaders(configuration)

  if (configuration.integrationType === 'GraphQL') {
    let { response, payload } = await executeGraphqlCheck(
      endpointUrl,
      configuration.httpMethod,
      headers,
      'query VerifyGateway { __schema { queryType { name } } }',
    )

    if (!response.ok || (getGraphqlErrorMessage(payload) && !payload?.data)) {
      const fallback = await executeGraphqlCheck(
        endpointUrl,
        configuration.httpMethod,
        headers,
        'query VerifyGateway { __typename }',
      )
      response = fallback.response
      payload = fallback.payload
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          `Endpoint ${endpointUrl} responded with HTTP ${response.status}. Check authentication permissions or public access.`,
        )
      }
      throw new Error(
        `Endpoint returned HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}.`,
      )
    }

    const graphqlError = getGraphqlErrorMessage(payload)
    if (graphqlError && !payload?.data) {
      throw new Error(`GraphQL error: ${graphqlError}`)
    }

    return {
      endpointUrl,
      verifiedAt: new Date().toISOString(),
      statusCode: response.status,
    }
  }

  const method = configuration.httpMethod.toUpperCase() === 'POST' ? 'POST' : 'GET'
  const response = await fetchWithTimeout(endpointUrl, {
    method,
    headers,
    body: method === 'POST' ? '{}' : undefined,
  })

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Endpoint ${endpointUrl} responded with HTTP ${response.status}. Check authentication permissions or headers.`,
      )
    }
    throw new Error(
      `Endpoint returned HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}.`,
    )
  }

  return {
    endpointUrl,
    verifiedAt: new Date().toISOString(),
    statusCode: response.status,
  }
}
