import {lab, json} from '../../../lib/env';
import {userId} from '../../../lib/auth';
import {imageType, MAX_IMAGE} from '../../../lib/image.mjs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const rows = await lab.DB.prepare('SELECT id,title,body,image_key,created_at FROM posts ORDER BY created_at DESC LIMIT 50').all();
    return json({posts:rows.results, source:'D1'});
  } catch (e) { console.error(e); return json({error:'D1 read failed. Apply migration first.'},500); }
}
export async function POST(request: Request) {
  const owner = await userId(request);
  if (!owner) return json({error:'Unauthorized or Clerk configuration incomplete'},401);
  const length = Number(request.headers.get('content-length'));
  if (length > MAX_IMAGE + 65536) return json({error:'Request too large'},413);
  // Bound the body even when content-length is missing or inaccurate.
  const reader = request.body?.getReader();
  if (!reader) return json({error:'Missing body'},400);
  const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const {done,value} = await reader.read(); if(done) break; size += value.byteLength; if(size > MAX_IMAGE+65536) {await reader.cancel();return json({error:'Request too large'},413);} chunks.push(value); } } catch {return json({error:'Invalid body'},400);}
  const buffer = new Uint8Array(size); let offset=0; for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}
  let form: FormData;
  try {form = await new Response(buffer,{headers:{'Content-Type':request.headers.get('content-type') || ''}}).formData();} catch {return json({error:'Invalid multipart form'},400);}
  const title = String(form.get('title') ?? '').trim(), body = String(form.get('body') ?? '').trim();
  if (!title || title.length > 120 || !body || body.length > 5000) return json({error:'Invalid title or body'},400);
  const file = form.get('image'); const id = crypto.randomUUID(); let key: string | null = null;
  if (file instanceof File && file.size) {
    if (file.size > MAX_IMAGE) return json({error:'Image limit: 2 MiB'},413);
    const bytes = new Uint8Array(await file.arrayBuffer()); const type = imageType(bytes);
    if (!type || type !== file.type) return json({error:'Use PNG, JPEG or WebP'},415);
    key = id;
    try {await lab.IMAGES.put(key,bytes,{httpMetadata:{contentType:type}});} catch(e){console.error(e);return json({error:'R2 upload failed'},500);}
  }
  try {await lab.DB.prepare('INSERT INTO posts (id,user_id,title,body,image_key) VALUES (?,?,?,?,?)').bind(id,owner,title,body,key).run();}
  catch(e){console.error(e);if(key) {try{await lab.IMAGES.delete(key);}catch(cleanup){console.error('R2 cleanup failed',cleanup);}} return json({error:'D1 insert failed'},500);}
  return json({id},201);
}
