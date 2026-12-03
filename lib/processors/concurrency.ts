export function getOptimalConcurrency(max = 4): number {
  if (typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number") {
    return Math.max(2, Math.min(max, navigator.hardwareConcurrency));
  }
  return 2;
}

/**
 * Runs async tasks across a fixed concurrency pool while preserving input item order.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
  onItemDone?: (completed: number, total: number) => void
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(concurrency, items.length));
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let completed = 0;

  async function worker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= items.length) return;
      results[current] = await fn(items[current], current);
      completed += 1;
      onItemDone?.(completed, items.length);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}
