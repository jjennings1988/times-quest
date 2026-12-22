/* Family sharing. Off until FAMILY_SYNC=on is set for the site; see CLOUD-BACKUP.md before switching it on. */
import { handleFamilySync } from '../lib/family-store.mjs';
import { familyBlobs } from '../lib/family-blobs.mjs';

export default async (request, context) => {
  try {
    const blobs = familyBlobs(context);
    const store = {
      async read(key) {
        const found = await blobs.getWithMetadata(key, { type: 'arrayBuffer' });
        if (!found) return null;
        // Without a version there is no safe way to update, so stop here rather than overwrite blindly.
        if (!found.etag) throw new Error('no version');
        return { body: found.data, version: found.etag };
      },
      async write(key, body, { version, fresh }) {
        const result = await blobs.set(key, body.buffer, { metadata: { saved: Date.now() }, ...(fresh ? { onlyIfNew: true } : { onlyIfMatch: version }) });
        return result.modified;
      },
      remove: key => blobs.delete(key)
    };
    return await handleFamilySync(request, { store, on: process.env.FAMILY_SYNC === 'on' });
  } catch {
    // Say nothing about the request: even an error log should hold no family details.
    console.error('family-sync: storage error');
    return new Response(null, { status: 500, headers: { 'X-Family-Sync': '1', 'Cache-Control': 'no-store' } });
  }
};
export const config = { path: '/api/family-sync', rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
