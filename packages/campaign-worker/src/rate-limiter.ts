export async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  workerFn: (item: T) => Promise<R>
): Promise<R[]> {
  const safeConcurrency = Math.max(1, concurrency);
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runner() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      const item = items[idx]!;
      results[idx] = await workerFn(item);
    }
  }

  const pool = Array.from(
    { length: Math.min(safeConcurrency, items.length) },
    () => runner()
  );
  await Promise.all(pool);
  return results;
}
