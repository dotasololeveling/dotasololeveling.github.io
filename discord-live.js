'use strict';
(()=>{
 const date=/^20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
 const archived=[...patches],original=[...promoCodes];
 let previous='',busy=false;
 function apply(feed){
   if(!Array.isArray(feed.patches)||!Array.isArray(feed.codes))return;
   const fingerprint=JSON.stringify(feed);
   if(previous===fingerprint)return;
   const days=new Set(archived.map(p=>p.date)),names=new Set();
   const added=[];
   for(const p of feed.patches){
     if(typeof p.date!=='string'||!date.test(p.date)||days.has(p.date))continue;
     const localized=[p.ru,p.en,p.zh].map(v=>typeof v==='string'?v.trim():'');
     if(!localized[0]&&!localized[1])continue;
     const lines=localized.map(v=>(v||localized[1]||localized[0]).split(/\n+/).map(s=>s.trim()).filter(Boolean));
     const title=lines.map(a=>a.length>1?a.shift():'Dota Solo Leveling');
     const heading=[localized[0]?'Обновление':'Оригинал на английском',localized[1]?'Update':'Russian original',localized[2]?'更新公告 · 机器翻译':'翻译中 · 原文'];
     added.push({date:p.date,title,get sections(){
       const rows=lines[lang].map(s=>[/^[-•●]\s/.test(s)?'li':'p',s.replace(/^[-•●]\s/,'')]);
       return [{heading,lines:rows}];
     }});
     days.add(p.date);
   }
   const merged=[];
   for(const row of [...feed.codes,...original]){
     if(!Array.isArray(row)||!row.every(x=>typeof x==='string')||row.length!==3)continue;
     const [code,day,id]=row;
     if(!/^[A-Za-z0-9][A-Za-z0-9_-]{2,47}$/.test(code)||!date.test(day)||!/^\d{17,20}$/.test(id)||names.has(code))continue;
     names.add(code);merged.push(row);
   }
   if(!previous&&!added.length&&JSON.stringify(merged)===JSON.stringify(original))return;
   patches.splice(0,patches.length,...[...added,...archived].sort((a,b)=>b.date.localeCompare(a.date)));
   promoCodes.splice(0,promoCodes.length,...merged);
   previous=fingerprint;
   const layout=document.querySelector('.newsLayout'),shortcuts=document.querySelector('.newsShortcuts');
   if(layout&&shortcuts){
     shortcuts.outerHTML=newsShortcuts();
     layout.outerHTML=newsFeed();
   }
 }
 async function refresh(){
   if(document.hidden||busy)return;
   busy=true;
   try{
     const res=await fetch('news.json',{cache:'no-cache',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)});
     if(res.ok)apply(await res.json());
   }catch{}finally{busy=false}
 }
 refresh();
 setInterval(refresh,900000);
 document.addEventListener('visibilitychange',refresh);
})();
