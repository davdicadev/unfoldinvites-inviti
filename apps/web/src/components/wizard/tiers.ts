const RANK = { essential: 1, complete: 2 } as const;
export function tierAllowsClient(tier: string, required: string): boolean {
  return (RANK[tier as keyof typeof RANK] ?? 0) >= (RANK[required as keyof typeof RANK] ?? 1);
}
