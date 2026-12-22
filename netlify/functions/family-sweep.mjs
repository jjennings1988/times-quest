/* Once a month, delete shared copies no device has changed for thirteen months. */
import { familyBlobs } from '../lib/family-blobs.mjs';
import { sweep } from '../lib/family-sweep.mjs';

export default async (_request, context) => { await sweep(familyBlobs(context)); };
export const config = { schedule: '@monthly' };
