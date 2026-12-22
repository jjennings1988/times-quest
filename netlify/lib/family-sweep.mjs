export const KEEP_DAYS = 400;
export async function sweep(blobs, now = Date.now()) {
  let removed = 0;
  for await (const page of blobs.list({ prefix: 'family/', paginate: true })) for (const { key } of page.blobs) {
    const saved = (await blobs.getMetadata(key))?.metadata?.saved;
    // A copy without a date is left alone rather than guessed at.
    if (Number.isFinite(saved) && now - saved > KEEP_DAYS * 864e5) { await blobs.delete(key); removed++; }
  }
  return removed;
}
