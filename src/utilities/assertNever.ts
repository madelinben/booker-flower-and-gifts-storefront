/** Exhaustiveness guard for unions: the compiler flags any case left unhandled. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}
