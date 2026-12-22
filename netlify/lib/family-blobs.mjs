import { getStore } from '@netlify/blobs';
/* Real families and test deploys never share a shelf. */
export function familyBlobs(context) {
  const live = context?.deploy?.context === 'production';
  return getStore({ name: live ? 'family-copies' : 'family-copies-preview', consistency: 'strong' });
}
