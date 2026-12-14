/** Normalize a Next.js searchParams value (string | string[] | undefined) to a single string. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
