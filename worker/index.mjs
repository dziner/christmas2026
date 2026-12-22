const CATALOG = 'https://raw.githubusercontent.com/dziner/christmas2026/main/public/media.json';
const CORS = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Allow-Headers':'Range','Access-Control-Expose-Headers':'Content-Length, Content-Range, Accept-Ranges, Content-Disposition'};
let catalogCache = null;
let catalogDeadline = 0;
async function getCatalog() {
  if (catalogCache && Date.now() < catalogDeadline) return catalogCache;
  const response = await fetch(CATALOG, {headers:{'Accept':'application/json'}, cf:{cacheTtl:30,cacheEverything:true}});
  if (!response.ok) throw new Error('Catalog is unavailable');
  const catalog = await response.json();
  catalogCache = new Map(catalog.items.map(item=>[item.id,item]));
  catalogDeadline = Date.now()+30000;
  return catalogCache;
}
function fail(status,message) { return new Response(message,{status,headers:{...CORS,'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}}); }
export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers:CORS});
    if (!['GET','HEAD'].includes(request.method)) return fail(405,'Method not allowed');
    const url = new URL(request.url);
    if (url.pathname === '/health') return new Response('ok',{headers:CORS});
    const match = url.pathname.match(/^\/media\/([A-Za-z0-9_-]{15,100})$/);
    if (!match) return fail(404,'Not found');
    try {
      const item = (await getCatalog()).get(match[1]);
      if (!item) return fail(404,'File is not in the shared album');
      const upstream = new URL('https://drive.usercontent.google.com/download');
      upstream.searchParams.set('id',item.id);upstream.searchParams.set('export','download');upstream.searchParams.set('confirm','t');
      const headers = new Headers();
      const range = request.headers.get('Range');
      if (range) {
        if (!/^bytes=\d*-\d*$/.test(range)) return fail(416,'Invalid range');
        headers.set('Range',range);
      }
      // HEAD is served as a ranged GET so Drive need not support HEAD.
      if (request.method==='HEAD' && !range) headers.set('Range','bytes=0-0');
      const source = await fetch(upstream,{headers,redirect:'follow'});
      const upstreamType = source.headers.get('Content-Type') || '';
      if (source.status===416) return new Response(null,{status:416,headers:{...CORS,'Content-Range':source.headers.get('Content-Range')||`bytes */${item.bytes}`}});
      if (!source.ok || !/^(image\/|video\/|application\/octet-stream)/i.test(upstreamType)) { await source.body?.cancel(); return fail(502,'Drive temporarily could not return the media'); }
      const result = new Headers(CORS);
      result.set('Content-Type',item.mime || upstreamType);
      result.set('Accept-Ranges','bytes');
      result.set('Cache-Control','public, max-age=3600, stale-while-revalidate=60');
      if (request.method==='HEAD') {
        result.set('Content-Length',String(item.bytes));
        await source.body?.cancel();
        return new Response(null,{status:200,headers:result});
      }
      for (const header of ['Content-Length','Content-Range','ETag','Last-Modified']) {
        const value=source.headers.get(header);if(value) result.set(header,value);
      }
      if (url.searchParams.get('download')==='1') result.set('Content-Disposition',`attachment; filename*=UTF-8''${encodeURIComponent(item.name)}`);
      else result.set('Content-Disposition','inline');
      return new Response(source.body,{status:source.status,headers:result});
    } catch { return fail(502,'Media is temporarily unavailable'); }
  },
};
