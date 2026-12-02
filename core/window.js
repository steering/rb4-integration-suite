/** One resizable Suite window. Repeated clicks focus it instead of opening copies. */
export function createWindowLauncher(api){
  let pending=null;
  const base=api.runtime.getURL('ui/index.html');
  const expected=new URL(base);
  const isSuite=t=>{try{const u=new URL(t.url||t.pendingUrl);return u.protocol===expected.protocol&&u.host===expected.host&&u.pathname===expected.pathname;}catch{return false;}};
  async function open(){
    const windows=await api.windows.getAll({populate:true,windowTypes:['popup','normal']});
    const current=windows.find(w=>w.tabs?.some(isSuite));
    if(current){
      const selected=current.tabs.find(isSuite);
      if(selected?.id!==undefined)await api.tabs.update(selected.id,{active:true});
      await api.windows.update(current.id,{focused:true,...(current.state==='minimized'?{state:'maximized'}:{})});
      return current;
    }
    return api.windows.create({url:base+'?window=1',type:'popup',state:'maximized',focused:true});
  }
  return ()=>{
    if(!pending)pending=open().finally(()=>{pending=null;});
    return pending;
  };
}
