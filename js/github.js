const USER='wiayouhi';
const store={get(k,d){try{return JSON.parse(localStorage.getItem('wia:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('wia:'+k,JSON.stringify(v))}catch{}}};
// Cached GitHub GET. Falls back to stale cache on errors or rate limits.
async function gh(path,ttl,force){
  const c=store.get('gh:'+path);
  if(c&&!force&&Date.now()-c.t<ttl)return c.d;
  try{
    const r=await fetch('https://api.github.com'+path,{headers:{Accept:'application/vnd.github+json'}});
    if(r.status===409){return[]} // empty repository
    if(!r.ok)throw Error(r.headers.get('x-ratelimit-remaining')==='0'?'GitHub rate limit reached. Try again after '+new Date(r.headers.get('x-ratelimit-reset')*1000).toLocaleTimeString():'GitHub request failed ('+r.status+')');
    const d=await r.json();store.set('gh:'+path,{t:Date.now(),d});return d;
  }catch(e){if(c){gh.warn=e.message+' Showing saved data.';return c.d}throw e}
}
