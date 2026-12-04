import {lab, json} from '../../../lib/env';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!/^[a-f0-9-]{36}$/.test(key)) return json({error:'Invalid image key'},400);
  const row = await lab.DB.prepare('SELECT id FROM posts WHERE image_key = ?').bind(key).first();
  if (!row) return json({error:'Not found'},404);
  const object = await lab.IMAGES.get(key);
  if (!object) return json({error:'Not found'},404);
  const type = object.httpMetadata?.contentType || '';
  if (!['image/png','image/jpeg','image/webp'].includes(type)) return json({error:'Unsupported image'},415);
  return new Response(object.body,{headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
}
