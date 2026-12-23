/**
 * Runs async work with a hard concurrency ceiling while preserving result order.
 * Workers pull from a shared cursor instead of pre-slicing, so slow tasks don't
 * leave a worker idle at the tail.
 */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const workerCount = Math.max(1, Math.min(Math.floor(limit), items.length));
  const results = new Array<R>(items.length);
  let cursor = 0;

  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await mapper(items[index]!, index);
    }
  };

  await Promise.all(Array.from({ length: workerCount }, worker));
  return results;
}
