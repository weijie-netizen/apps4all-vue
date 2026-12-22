---
paths:
  - "src/services/**"
  - "env.d.ts"
---

# API and service rules

## The HTTP client (axios)
- `src/services/http.ts` holds the app's single axios instance (`axios.create`). It is the only file that imports axios. Never create a second instance, and never call `fetch`.
- It owns: base URL (`import.meta.env.VITE_API_BASE_URL`), timeout, the auth header (request interceptor), and turning every failure into an `ApiError` with `status`, `message`, and `details` (response interceptor).
- It exports at least these, and other files rely on them:
  - `http` — `get`, `post`, `put`, `patch`, `delete` helpers that return the response body directly (services never touch `response.data`) and accept `params`, `headers`, `signal`, and `timeout` options.
  - `ApiError` — `status` (HTTP status, or `0` for network errors and timeouts), `message` (the server's `message` field when present, otherwise a readable fallback), `details` (the parsed error body).
  - `setAuthTokenProvider(provider)` — the auth store registers a token getter here, so `http.ts` never imports a store.
  - `setUnauthorizedHandler(handler)` — called when a request that carried a token gets a 401, before the `ApiError` is thrown, so the app can end the session. `main.ts` registers it once (see `.claude/rules/state-pinia.md` → Logout); `http.ts` never imports a store or the router.
  - `toErrorMessage(error)` — turns anything thrown into a message safe to show users; stores use it for `errorMessage`.
  - `isRequestCancelled(error)` — `true` when the request was cancelled through its `AbortSignal`. Stores and composables return early on it instead of showing an error.
- Default timeout: 15 000 ms (`DEFAULT_TIMEOUT_MS`).
- Cancelled requests (`AbortSignal`) are re-thrown unchanged. Only `http.ts` calls `axios.isCancel()`; everything else uses `isRequestCancelled()`.
- `http.ts` is the one file that reads axios's `data` field, so ESLint's vague-name rule (`id-denylist`) is off there.
- Changes to `http.ts` affect every request — list the impact before editing it.
- If axios isn't installed yet, ask before writing `http.ts`: "Install axios with `pnpm add axios`?"

## Domain service files (`src/services/<domain>.api.ts`)
- One file per API resource: `orders.api.ts`, `users.api.ts`.
- Export plain async functions named verb + resource: `getOrders`, `getOrderById`, `createOrder`, `updateOrder`, `deleteOrder`.
- Fully typed input and output, with types from `@/types/<domain>`. No `any`, no untyped response bodies.
- No Vue or VueUse imports, no Pinia, no router, no stores. Services stay framework-free.
- Map DTO → UI model here when shapes differ (snake_case → camelCase, ISO string → `Date`, etc.).
- Responses from our own API are a trusted contract: type them with the `http` generics and a DTO (`http.get<OrderDto[]>(…)`) — no runtime validation. Responses from third-party APIs are `unknown` until validated with `yup`; if it isn't installed, suggest it (see `.claude/rules/dependencies.md`) instead of hand-writing type guards. Keep schemas next to the service (`services/order-schemas.ts`) and derive types with `InferType`.
- Search/typeahead functions accept an optional `AbortSignal` so callers can cancel stale requests; callers check `isRequestCancelled(error)`.
- Don't catch errors just to log them. Let `ApiError` bubble up to the store or composable, which decides what the user sees.

```ts
// src/services/orders.api.ts
import { http } from '@/services/http'
import type { CreateOrderPayload, Order, OrderDto } from '@/types/order'

function mapOrderDtoToOrder(orderDto: OrderDto): Order {
  return {
    id: orderDto.id,
    totalAmount: orderDto.total_amount,
    createdAt: new Date(orderDto.created_at),
    status: orderDto.status,
  }
}

export async function getOrders(signal?: AbortSignal): Promise<Order[]> {
  const orderDtos = await http.get<OrderDto[]>('/orders', { signal })
  return orderDtos.map(mapOrderDtoToOrder)
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const createdOrderDto = await http.post<OrderDto>('/orders', payload)
  return mapOrderDtoToOrder(createdOrderDto)
}
```

## Environment variables
- Only `VITE_`-prefixed variables reach the browser. Declare each one in `interface ImportMetaEnv` in the root `env.d.ts`.
- Anything in a `VITE_` variable is public. Never put API secrets, private keys, or service tokens in frontend env files.
- When you need a new variable, add it to `.env.example` — the only env file you may edit — and tell me which env files need it. Never edit `.env`, `.env.local`, `.env.development`, `.env.production`, or any other `.env*` file.
