/** Interpret bounded replies without retaining server text, keys or packet data. */
export const MAX_REPLY_BYTES=65536;
export const OUTCOMES=Object.freeze({
  accepted:'HTTP request accepted; cache insertion unverified',
  route_missing:'Hub delivery route not found; delivery paused',
  access_denied:'Hub refused access; delivery paused',
  server_error:'Hub returned a server error; delivery paused',
  cache_error:'Hub reported an internal cache error; delivery paused',
  rb4_rejected:'RB4 rejected the request; delivery paused',
  unconfirmed:'HTTP response has no success confirmation; delivery paused',
  http_error:'HTTP request rejected; delivery paused',
  reply_too_large:'Hub reply exceeded the size limit; delivery paused',
  timeout:'Request timed out; delivery paused',
  network_error:'Hub connection failed; delivery paused'
});
export class DeliveryError extends Error {
  constructor(code){super(OUTCOMES[code]);this.code=code;}
}
async function readReply(response){
  const size=Number(response.headers.get('content-length'));
  if(size>MAX_REPLY_BYTES) {void response.body?.cancel().catch(()=>{});throw new DeliveryError('reply_too_large');}
  const reader=response.body?.getReader();if(!reader)return '';
  const decoder=new TextDecoder();let bytes=0,text='';
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)return text+decoder.decode();
      bytes+=value.byteLength;
      if(bytes>MAX_REPLY_BYTES){void reader.cancel().catch(()=>{});throw new DeliveryError('reply_too_large');}
      text+=decoder.decode(value,{stream:true});
    }
  }finally{reader.releaseLock();}
}
export async function confirmReply(response){
  // HTTP status takes precedence: an HTML 404 or JSON 500 is never success.
  if(!response.ok){
    void response.body?.cancel().catch(()=>{});
    throw new DeliveryError(response.status===404?'route_missing':[401,403].includes(response.status)?'access_denied':response.status>=500?'server_error':'http_error');
  }
  const text=await readReply(response);
  // Some handlers expose application failures in a successful HTTP response.
  let result=null;try{result=JSON.parse(text);}catch{/* Unconfirmed, never an assumed success. */}
  if(/SiteHandler\s*\.\s*GetCache|NullReferenceException|Object reference not set to an instance of an object/i.test(text)) throw new DeliveryError('cache_error');
  if(result?.success===false)throw new DeliveryError('rb4_rejected');
  if(result?.success!==true||result.error||result.errors)throw new DeliveryError('unconfirmed');
  return true;
}
/** Original RB3 background.js accepts HTTP 2xx without a JSON success field. */
export async function confirmRb3Reply(response){
 if(!response.ok)return confirmReply(response);
 void response.body?.cancel().catch(()=>{});return true;
}
export function failureCode(error){
  return error instanceof DeliveryError?error.code:error?.name==='TimeoutError'||error?.name==='AbortError'?'timeout':'network_error';
}
export function routeFromGet(response){
  return response.status===405&&/(?:^|[,\s])POST(?:$|[,\s])/i.test(response.headers.get('allow')||'');
}
