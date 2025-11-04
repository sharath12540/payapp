declare module '@stripe/stripe-js' {
  export function loadStripe(key?: string | null): Promise<unknown>;
}

declare module '@stripe/react-stripe-js' {
  import * as React from 'react';
  export const Elements: React.FC<{ stripe?: unknown; children?: React.ReactNode }>;
  export const CardElement: React.FC<unknown>;
  export function useStripe(): unknown;
  export function useElements(): unknown;
  const _default: unknown;
  export default _default;
}
