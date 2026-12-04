import {lab,json} from '../../../lib/env';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const mode = new URL(request.url).searchParams.get('mode');
  try {
    if(mode === 'kv') {
      const key='lab:public-clock:v1'; const value=await lab.CACHE.get(key);
      if(value) return json({cache:'KV',status:'HIT',generatedAt:value});
      const generatedAt=new Date().toISOString(); await lab.CACHE.put(key,generatedAt,{expirationTtl:60});
      return json({cache:'KV',status:'MISS',generatedAt});
    }
    if(mode === 'edge') {
      const key = new Request(new URL('/api/cache?mode=edge',request.url),{method:'GET'});
      const cache = caches.default; const hit=await cache.match(key);
      if(hit) return json({...await hit.json() as object, status:'HIT'});
      const data={cache:'Workers Cache API',generatedAt:new Date().toISOString()};
      await cache.put(key,Response.json(data,{headers:{'Cache-Control':'public, max-age=60'}}));
      return json({...data,status:'MISS'});
    }
    return json({error:'Use mode=kv or mode=edge'},400);
  } catch(e){console.error(e);return json({error:'Cache operation failed'},500);}
}
