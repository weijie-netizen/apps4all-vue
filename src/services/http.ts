import axios from 'axios'
import type { AxiosError, AxiosRequestConfig } from 'axios'

export const DEFAULT_TIMEOUT_MS = 15_000

/** The app's own error messages: translation key plus the English text. */
interface ErrorMessageText {
  translationKey: string
  englishText: string
}

const NETWORK_ERROR_MESSAGE: ErrorMessageText = {
  translationKey: 'error_network',
  englishText: 'Network error. Please check your connection and try again.'
}
const TIMEOUT_ERROR_MESSAGE: ErrorMessageText = {
  translationKey: 'error_timeout',
  englishText: 'The server took too long to respond. Please try again.'
}
const UNKNOWN_ERROR_MESSAGE: ErrorMessageText = {
  translationKey: 'error_unknown',
  englishText: 'Oops! Something went wrong. Please try again later.'
}

export class ApiError extends Error {
  readonly status: number
  readonly details: unknown
  /** Set when `message` is one of the app's own texts, so it can be shown translated. */
  readonly translationKey: string | null

  constructor(
    status: number,
    message: string,
    details: unknown = null,
    translationKey: string | null = null
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.translationKey = translationKey
  }
}

function createAppApiError(
  status: number,
  errorMessageText: ErrorMessageText,
  details: unknown = null
): ApiError {
  return new ApiError(
    status,
    errorMessageText.englishText,
    details,
    errorMessageText.translationKey
  )
}

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined>
  headers?: Record<string, string>
  signal?: AbortSignal
  timeout?: number
  /** Expected body type. Use `'text'` for HTML or other non-JSON files, `'blob'` for files to save. */
  responseType?: 'json' | 'text' | 'blob'
}

type AuthTokenProvider = () => string | null
type UnauthorizedHandler = () => void
type MessageTranslator = (translationKey: string, englishText: string) => string

let authTokenProvider: AuthTokenProvider | null = null
let unauthorizedHandler: UnauthorizedHandler | null = null
let messageTranslator: MessageTranslator | null = null

export function setAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider
}

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

/** `main.ts` registers the locale store's `t` here, so error messages follow the user's language. */
export function setMessageTranslator(translator: MessageTranslator | null): void {
  messageTranslator = translator
}

function translateMessage(errorMessageText: ErrorMessageText): string {
  return (
    messageTranslator?.(errorMessageText.translationKey, errorMessageText.englishText) ??
    errorMessageText.englishText
  )
}

const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS
})

httpClient.interceptors.request.use((requestConfig) => {
  const authToken = authTokenProvider?.()
  if (authToken) requestConfig.headers.set('Authorization', `Bearer ${authToken}`)
  return requestConfig
})

function readServerMessage(responseBody: unknown): string | null {
  if (typeof responseBody !== 'object' || responseBody === null) return null
  if (!('message' in responseBody)) return null
  const serverMessage = responseBody.message
  return typeof serverMessage === 'string' && serverMessage.trim() !== '' ? serverMessage : null
}

function toApiError(error: AxiosError): ApiError {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return createAppApiError(0, TIMEOUT_ERROR_MESSAGE)
  }
  if (!error.response) return createAppApiError(0, NETWORK_ERROR_MESSAGE)

  const responseBody: unknown = error.response.data
  const serverMessage = readServerMessage(responseBody)
  // The server's own message is shown as sent; only the app's fallback text is translated.
  return serverMessage
    ? new ApiError(error.response.status, serverMessage, responseBody ?? null)
    : createAppApiError(error.response.status, UNKNOWN_ERROR_MESSAGE, responseBody ?? null)
}

httpClient.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error)) return Promise.reject(error)
  if (!axios.isAxiosError(error)) return Promise.reject(error)

  const hadAuthHeader = Boolean(error.config?.headers?.Authorization)
  if (error.response?.status === 401 && hadAuthHeader) unauthorizedHandler?.()

  return Promise.reject(toApiError(error))
})

async function sendRequest<TResponse>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body: unknown,
  options: RequestOptions = {}
): Promise<TResponse> {
  const requestConfig: AxiosRequestConfig = {
    method,
    url,
    data: body,
    params: options.params,
    headers: options.headers,
    signal: options.signal,
    timeout: options.timeout ?? DEFAULT_TIMEOUT_MS,
    responseType: options.responseType ?? 'json'
  }
  const response = await httpClient.request<TResponse>(requestConfig)
  return response.data
}

/** HTTP helpers. Absolute URLs bypass the base URL, so other hosts share this one client. */
export const http = {
  get: <TResponse>(url: string, options?: RequestOptions): Promise<TResponse> =>
    sendRequest<TResponse>('GET', url, undefined, options),
  post: <TResponse>(url: string, body?: unknown, options?: RequestOptions): Promise<TResponse> =>
    sendRequest<TResponse>('POST', url, body, options),
  put: <TResponse>(url: string, body?: unknown, options?: RequestOptions): Promise<TResponse> =>
    sendRequest<TResponse>('PUT', url, body, options),
  patch: <TResponse>(url: string, body?: unknown, options?: RequestOptions): Promise<TResponse> =>
    sendRequest<TResponse>('PATCH', url, body, options),
  delete: <TResponse>(url: string, options?: RequestOptions): Promise<TResponse> =>
    sendRequest<TResponse>('DELETE', url, undefined, options)
}

export function isRequestCancelled(error: unknown): boolean {
  return axios.isCancel(error)
}

/** A message safe to show users, in their language when it's one of the app's own texts. */
export function toErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return translateMessage(UNKNOWN_ERROR_MESSAGE)
  if (error.translationKey === null) return error.message
  return translateMessage({ translationKey: error.translationKey, englishText: error.message })
}
