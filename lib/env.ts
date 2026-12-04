import { env } from 'cloudflare:workers';
export type LabEnv = { DB: D1Database; IMAGES: R2Bucket; CACHE: KVNamespace; CLERK_PUBLISHABLE_KEY?: string; CLERK_SECRET_KEY?: string; CLERK_ALLOWED_ORIGINS?: string };
export const lab = env as unknown as LabEnv;
export function json(data: unknown, status = 200) { return Response.json(data, {status, headers: {'Cache-Control':'no-store'}}); }
