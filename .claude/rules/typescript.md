---
paths:
  - "src/**/*.ts"
  - "src/**/*.vue"
---

# TypeScript rules

- `strict` is on. Don't loosen `tsconfig` to make an error go away.
- Exported functions, composables, and store actions have explicit parameter and return types.
- `interface` for object shapes; `type` for unions, mapped types, and function types.
- No `enum`. Use a const object plus a union type:
  ```ts
  export const ORDER_STATUS = { Pending: 'pending', Paid: 'paid', Shipped: 'shipped' } as const
  export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS]
  ```
- No non-null assertions (`value!`) — handle the `undefined` case or narrow first.
- Use optional chaining and `??`. Don't use `||` for defaults when `0`, `''`, or `false` are valid values.
- Types used by more than one file go in `src/types/<domain>.ts` (`types/order.ts` holds `Order`, `OrderStatus`, `CreateOrderPayload`). A type used by one file only can stay in that file.
- If the API shape (DTO) differs from what the UI needs, define both (`OrderDto`, `Order`) and map in the service file.
- Responses from our own API are a trusted contract: type them through the `http` generics with a DTO (`http.get<OrderDto[]>(…)`) and map them in the service — no runtime validation.
- Data we don't control is `unknown` until validated: third-party API responses, objects read from storage, URL query values, and `postMessage` data. Validate it with `yup` schemas (suggest `yup` if it's missing) rather than long hand-made type guards. A primitive read with a typed default, like `useLocalStorage<string>('preferred-currency', 'MYR')`, needs no schema.
- Generic type parameters: `T` is fine for a single obvious one; use descriptive names when there are several (`TItem`, `TKey`).
- Composables return an object of refs/functions (not a reactive object), with a named return type when it is exported:
  ```ts
  export interface OrderFilters {
    selectedStatus: Ref<OrderStatus | 'all'>
    resetFilters: () => void
  }
  export function useOrderFilters(): OrderFilters { … }
  ```
- Composables that accept inputs take `MaybeRefOrGetter<T>` and read them with `toValue()`.
