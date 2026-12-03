/** One resizable Suite window. Repeated clicks focus it instead of opening copies. */
export function createWindowLauncher(api){
  let pending=null;
  const base=api.runtime.getURL('ui/index.html');
  const expected=new URL(base);
  const isSuite=t=>{try{const u=new URL(t.url||t.pendingUrl);return u.protocol===expected.protocol&&u.host===expected.host&&u.pathname===expected.pathname;}catch{return false;}};
  async function open(mode){
    const windows=await api.windows.getAll({populate:true,windowTypes:['popup','normal']});
    const current=windows.find(w=>w.tabs?.some(isSuite));
    if(current){
      const selected=current.tabs.find(isSuite);
      if(selected?.id!==undefined)await api.tabs.update(selected.id,{active:true});
      await api.windows.update(current.id,{focused:true,...(current.state==='minimized'?{state:'normal'}:{})});
      return {reused:true};
    }
    if(mode==='tab'){await api.tabs.create({url:base+'?tab=1',active:true});return {opened:true};}
    await api.windows.create({url:base+'?window=1',type:'popup',state:'normal',width:1000,height:760,focused:true});
    return {opened:true};
  }
  return (mode='window')=>{
    if(!pending)pending=open(mode).finally(()=>{pending=null;});
    return pending;
  };
}
