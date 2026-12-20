import {start,actors,hash,keccak256} from './engine.mjs';
const key=document.body.dataset.key;
const $=id=>document.getElementById(id);
const panel=$('panel'),status=$('status');
const select=(id,label,items,selected=0)=>'<label>'+label+'<select id="'+id+'">'+items.map((n,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
const btn=(id,label,secondary=false)=>'<button id="'+id+'" '+(secondary?'class="light"':'')+'>'+label+'</button>';
const field=(label,value)=>'<div class="metric"><small>'+label+'</small><strong>'+value+'</strong></div>';
const bar=(label,n,max)=>'<div class="line"><b>'+label+'</b><b>'+n+'</b></div><progress aria-label="'+label+'" value="'+n+'" max="'+max+'"></progress>';
const text=(id,value)=>{$(id).textContent=value};
const forms={
 custody:'<label>Batch reference<input id="batch" maxlength="80" value="COFFEE-024"></label>'+btn('lookup','Track batch',true)+btn('register','Register as producer')+btn('offer','Offer handover')+btn('accept','Accept')+btn('cancel','Cancel offer',true),
};
let app,busy=false,activeBatch='';
const show=(...ids)=>{for(const el of panel.querySelectorAll('button'))el.hidden=!ids.includes(el.id)};
function describe(args){return ['Registered','Offered','Cancelled','Accepted'][args[2]]+' · '+['Producer','Carrier','Shop'][actors.indexOf(args[3])]+' · '+args[0].slice(0,10)+'…'}
function log(){
 $('download').disabled=!app.history.length;
 const rows=app.history.slice(-25).reverse().map(({name,args,gas},i)=>{
  const div=document.createElement('div'),b=document.createElement('b'),p=document.createElement('p');
  b.textContent='#'+(app.history.length-i)+'  '+name+' · '+gas+' gas';
  p.textContent=args.map(x=>{
    const a=actors.indexOf(x);
    if(a>=0)return x.slice(0,6)+'…'+x.slice(-4);
    return String(x).length>18?x.slice(0,8)+'…'+x.slice(-6):x;
  }).join(' / ');
  const detail=document.createElement('p');detail.textContent=describe(args);
  div.append(detail,b,p);return div;
 });
 $('log').replaceChildren(...rows.length?rows:['Contract ready. No events yet.']);
}
async function perform(fn){
 if(busy)return;
 busy=true;panel.inert=true;$('restart').disabled=true;
 status.className='';
 try{const msg=await fn();await render();status.textContent=msg||'Ready to explore.'}
 catch(e){status.className='error';status.textContent='Blocked · '+e.message}
 finally{busy=false;panel.inert=false;$('restart').disabled=false}
}
function bind(id,fn,event='click'){$(id).addEventListener(event,()=>perform(fn))}
const index=id=>Number($(id).value);
function batch(){
 const code=$('batch').value.trim();
 if(!code)throw Error('Enter a batch reference.');
 return hash(code);
}
async function reset(){
 app=await start(key);
 const {send,read}=app;
 panel.innerHTML='<div id="summary"></div>'+forms[key];
 switch(key){
 case 'custody':
  $('batch').oninput=()=>{show('lookup');text('summary','Track this reference to load its current stage.');status.textContent=''};
  bind('lookup',()=>{activeBatch=batch();return 'Batch checked.'});activeBatch=batch();
  for(const id of ['register','offer','accept','cancel'])bind(id,async()=>{
   if(batch()!==activeBatch)throw Error('Track this batch first.');
   const [s,,n]=await read('batches',activeBatch);
   if(id==='register')await send(0,id,activeBatch);
   else if(id==='offer')await send(Number(s)-1,id,activeBatch);
   else await send(Number(s)-(id==='accept'?0:1),'respond',activeBatch,n,id==='accept');
   return 'Batch updated.';
  });break;
 }
 return 'Local contract ready.';
}
async function render(){
 const {read,history}=app,summary=$('summary');
 log();
 switch(key){
 case 'custody':{
  const [s,p,n]=await read('batches',activeBatch),route=['Unregistered','Producer','Carrier','Shop'];
  summary.innerHTML=field('Holder · '+route[s],p?'Awaiting '+route[Number(s)+1]:s===3n?'Delivered':s?'In custody':'New batch')+'<code>'+activeBatch+'</code>';
  show('lookup',...(!s?['register']:s===3n?[]:p?['accept','cancel']:['offer']));
  if(s>0n&&s<3n){text('offer',route[s]+' · Offer to '+route[Number(s)+1]);text('accept',route[Number(s)+1]+' · Accept #'+n)}break;
 }
 }
}
bind('restart',reset);
perform(reset);
function download(data){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,(_,v)=>typeof v==='bigint'?String(v):v,2)],{type:'application/json'}));
 a.href=url;a.download='vamshi-lotrelay-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
$('download').onclick=()=>download({project:'LotRelay',network:'Local VM',events:app.history.map(e=>({...e,description:describe(e.args)}))});
