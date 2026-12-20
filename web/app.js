'use strict';
const $ = id => document.getElementById(id);
const inputs = ['y1','y2','y3','rate','growth'];
const samples = {
  rebound: [100,103,105,101,108,111,110,106,107,98,94,89,91,96,92,95,102,104,100,105,108,107,111,115,110,114,118,116,120,121],
  rise: [80,81,83,82,84,84,86,87,86,88,89,92,93,92,94,95,96,94,97,99,100,102,101,102,104,103,105,107,108,109],
  fall: [135,131,137,136,128,132,125,115,118,126,119,123,120,114,113,119,105,101,102,109,112,108,107,100,102,93,91,94,89,92]
};
let wasm, mode='valuation', report='', plot;
const encode=new TextEncoder(), decode=new TextDecoder();
function calc(command) {
  const bytes=encode.encode(command);
  if (bytes.length>131072) throw Error('Shorten the input series.');
  new Uint8Array(wasm.memory.buffer,wasm.buffer(),bytes.length).set(bytes);
  const len=wasm.calculate(bytes.length);
  if(!len) throw Error('These inputs are outside the calculator range.');
  return decode.decode(new Uint8Array(wasm.memory.buffer,wasm.buffer(),len));
}
const money=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'M';
const pct=n=>(n*100).toFixed(2)+'%';
const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
function show(title,value,badge,stats,notes){
  $('metric').textContent=title;
  $('big').textContent=value;
  $('delta').textContent=badge;
  $('stats').innerHTML=stats.map(([name,v])=>'<div><small>'+name+'</small><strong>'+v+'</strong></div>').join('');
  $('notes').innerHTML=notes.map(s=>'<p>'+s+'</p>').join('');
  report='# Trading-R1 in Rattle — '+title+'\n\n**'+value+'** · '+badge+'\n\n'+
    stats.map(([name,v])=>'- '+name+' — '+v).join('\n')+'\n\n## Research notes\n\n'+$('notes').innerText+'\n\n';
}
function chart(){
  if(!plot) return;
  const {ys,labels,focus,unit}=plot;
  const w=$('chart').clientWidth,h=$('chart').clientHeight;
  const hi=Math.max(...ys),lo=Math.min(...ys);
  const margin=hi===lo?Math.max(1,hi*.05):(hi-lo)*.08;
  const top=hi+margin,bottom=lo-margin;
  const left=w<420?52:64,right=w-18;
  const x=i=>left+(right-left)*i/(ys.length-1);
  const y=v=>10+(h-38)*(top-v)/(top-bottom);
  const f=focus??ys.length-1;
  const d=ys.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
  let s='<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#42ebd2" stop-opacity=".3"/><stop offset="1" stop-color="#42ebd2" stop-opacity=".01"/></linearGradient></defs>';
  const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});
  for(let i=0;i<5;i++){
    const v=hi-(hi-lo)*i/4;
    if(hi===lo&&i>0) break;
    s+='<path d="M'+left+' '+y(v)+'H'+right+'" stroke="#29404e" stroke-dasharray="3 5"/><text x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+compact.format(v)+unit+'</text>';
  }
  s+='<path d="'+d+'V'+(h-28)+'H'+left+'Z" fill="url(#shade)"/><path d="'+d+'" fill="none" stroke="#62ead1" stroke-width="2.6"/>';
  s+='<path d="M'+x(f)+' 6V'+(h-28)+'" stroke="#62ead1" stroke-dasharray="4 5" opacity=".6"/>';
  for(const i of labels){
    s+='<text class="'+(i===f?'current':'')+'" x="'+x(i)+'" y="'+(h-5)+'" text-anchor="middle">'+(mode==='valuation'?(6+i/2)+'%':i+1)+'</text>';
  }
  s+='<circle cx="'+x(f)+'" cy="'+y(ys[f])+'" r="11" fill="#62ead12b"/><circle cx="'+x(f)+'" cy="'+y(ys[f])+'" r="5" fill="#091a21" stroke="#62ead1" stroke-width="3"/>';
  $('chart').innerHTML='<svg role="img" aria-label="'+$('chartLabel').textContent+', from '+num(ys[0])+' to '+num(ys.at(-1))+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>';
}
function value(){
  const [a,b,c,r,g]=inputs.map(id=>$(id).valueAsNumber);
  for(const id of ['rate','growth']){
    const el=$(id);
    $(id+'Text').textContent=el.value+'%';
    el.style.setProperty('--fill',(el.value-el.min)/(el.max-el.min)*100+'%');
  }
  const flows=[a,b,c];
  if(flows.some(n=>!Number.isFinite(n)||n<0||n>1e6))
    throw Error('Enter three annual cash flows between 0 and 1,000,000 million.');
  const dcf=(rate,growth)=>Number(calc('dcf '+rate/100+' '+growth/100+' '+flows.join(' ')));
  const pv=dcf(r,g),base=dcf(10,2);
  const explicit=Number(calc('npv '+r/100+' 0 '+flows.join(' ')));
  const terminal=Math.max(0,pv-explicit);
  const changes=dcf(r+1,g)-pv;
  const delta=base>0?(pv-base)/base:0;
  const badge=(r===10&&g===2)?'Base case':(delta>0?'+':'')+pct(delta)+' vs base';
  const notes=[
    'At <b>'+r+'% discount</b> and <b>'+g+'% growth</b>, the three forecast cash flows contribute <b>'+money(explicit)+'</b> today.',
    pv?'Cash flows after year three account for <b>'+pct(terminal/pv)+'</b> of present value.':'All three cash flows are zero, so the terminal value is zero.',
    'Raising the discount rate to <b>'+(r+1)+'%</b> reduces the valuation by <b>'+money(Math.abs(changes))+'</b> with growth held constant.'
  ];
  show('Present value',money(pv),badge,[['Forecast PV',money(explicit)],['Terminal PV',money(terminal)],['Base case',money(base)]],notes);
  $('chartLabel').textContent='Value by discount rate';
  $('chartUnit').textContent='USD millions';
  plot={ys:Array.from({length:21},(_,i)=>dcf(6+i/2,g)),focus:(r-6)*2,labels:[0,4,8,12,16,20],unit:'M'};
  $('gridTitle').textContent='Sensitivity table';
  $('gridNote').textContent='Rows set the discount rate. Columns set perpetual growth. Select a value to apply both.';
  const rates=Array.from({length:5},(_,i)=>Math.min(12,Math.max(6,r-2))+i);
  const growths=Array.from({length:3},(_,i)=>Math.min(3,Math.max(0,g-1))+i);
  // Keep the current half-point assumption in the table near either limit.
  if(!rates.includes(r)) rates[r<8?0:4]=r;
  if(!growths.includes(g)) growths[g<1?0:2]=g;
  rates.sort((a,b)=>a-b); growths.sort((a,b)=>a-b);
  const rows=rates.map(rate=>growths.map(gr=>dcf(rate,gr)));
  const max=Math.max(...rows.flat()),min=Math.min(...rows.flat());
  const head=['Rate',...growths.map(gr=>gr+'%')];
  const body=rows.map((row,i)=>'<tr><th scope="row">'+rates[i]+'%</th>'+row.map((v,j)=>{
    const t=(v-min)/(max-min||1),text=v>=1e4?(v/1000).toFixed(1)+'B':v.toFixed(2)+'M';
    return '<td><button data-rate="'+rates[i]+'" data-growth="'+growths[j]+'" aria-label="'+rates[i]+'% discount, '+growths[j]+'% growth, '+money(v)+'" aria-pressed="'+(rates[i]===r&&growths[j]===g)+'" style="background:hsl('+(203-30*t)+' 62% '+(20+12*t)+'%)">'+text+'</button></td>';
  }).join('')+'</tr>').join('');
  table(head,body);
  report+='## Cash flows (USD millions)\n\n'+flows.join(' → ')+'\n\n## Sensitivity (USD millions)\n\n| '+head.join(' | ')+' |\n|---|---|---|---|\n'+
    rows.map((row,i)=>'| '+rates[i]+'% | '+row.map(v=>v.toFixed(2)).join(' | ')+' |').join('\n');
}
function table(head,body){
  $('table').innerHTML='<table class="'+(mode==='risk'?'history':'')+'"><thead><tr>'+head.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function risk(){
  const tokens=$('prices').value.trim().split(/[\s,]+/);
  const prices=tokens.map(Number),period=Number($('period').value);
  if(prices.length<3||prices.length>2000||prices.some((n,i)=>!Number.isFinite(n)||n<.0001||n>1e9||!/^\d*\.?\d+$/.test(tokens[i])))
    throw Error('Enter 3–2,000 closing prices from 0.0001 to 1 billion. Use a decimal point and no thousands separators.');
  const metrics=Object.fromEntries(calc('risk '+period+' '+prices.join(' ')).split(' ').map(pair=>pair.split('=')));
  const {total_return:ret,annual_volatility:vol,max_drawdown:dd}=metrics;
  let peak=0,peakAt=0,from=0,to=0,worst=0;
  const history=prices.map((v,i)=>{
    if(v>peak){peak=v;peakAt=i}
    const loss=v/peak-1;
    if(loss<worst){worst=loss;from=peakAt;to=i}
    return [i+1,num(v),i?pct(v/prices[i-1]-1):'—',pct(loss)];
  });
  const len=prices.length;
  show('Total return',pct(ret),len+' closes',[['Max drawdown',pct(dd)],['Annual volatility',pct(vol)],['Last close',num(prices.at(-1))]],[
    'The series moves from <b>'+num(prices[0])+'</b> to <b>'+num(prices.at(-1))+'</b> across '+(len-1)+' returns.',
    worst?'The deepest drawdown starts at close <b>'+(from+1)+'</b> and bottoms at close <b>'+(to+1)+'</b> ('+pct(dd)+').':'The series never closes below a previous peak.',
    'Volatility assumes <b>'+period+' periods per year</b>. Short histories can make this estimate unstable.'
  ]);
  $('chartLabel').textContent='Closing price';
  $('chartUnit').textContent=worst?'Marker at deepest drawdown':'Marker at last close';
  plot={ys:prices,labels:[...new Set(Array.from({length:Math.min(5,len)},(_,i)=>Math.round((len-1)*i/(Math.min(5,len)-1))))],focus:worst?to:len-1,unit:''};
  $('gridTitle').textContent='Price history';
  $('gridNote').textContent='Last '+Math.min(len,5)+' observations. Export the report for the complete series.';
  const head=['Period','Close','Return','Drawdown'];
  table(head,history.slice(-5).map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join(''));
  report+='## Price series\n\n| '+head.join(' | ')+' |\n|---|---|---|---|\n'+history.map(row=>'| '+row.join(' | ')+' |').join('\n');
}
function render(){
  if(!wasm)return;
  $('error').hidden=true;
  document.querySelectorAll('.results,.insight,.matrix').forEach(node=>node.hidden=false);
  try{
    if(mode==='valuation')value();else risk();
    chart();
    $('export').disabled=false;
  }catch(err){
    $('error').textContent=err.message;
    $('error').hidden=false;
    $('export').disabled=true;
    plot=null;
    document.querySelectorAll('.results,.insight,.matrix').forEach(node=>node.hidden=true);
  }
}
function select(next){
  mode=next;
  $('dcfForm').hidden=mode==='risk';
  $('riskForm').hidden=mode==='valuation';
  for(const id of ['valuation','risk']) $(id).setAttribute('aria-pressed',id===mode);
  render();
}
function sample(){
  $('prices').value=(samples[$('sample').value]||[]).join(', ');
  if(!$('prices').value)$('prices').focus();
  render();
}
$('sample').onchange=sample;
$('period').onchange=render;
$('prices').oninput=()=>{$('sample').value='custom';render()};
for(const id of inputs) $(id).oninput=render;
for(const id of ['valuation','risk']) $(id).onclick=()=>select(id);
$('table').onclick=e=>{
  if(!e.target.dataset.rate)return;
  $('rate').value=e.target.dataset.rate;
  $('growth').value=e.target.dataset.growth;
  render();
  $('table').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
};
$('reset').onclick=()=>{
  if(mode==='valuation'){
    inputs.forEach(id=>$(id).value=$(id).defaultValue);
    render();
  }else{
    $('sample').value='rebound';$('period').value='252';sample();
  }
};
$('export').onclick=()=>{
  const link=document.createElement('a');
  const foot='\n\nCalculated locally with Trading-R1 in Rattle. Fictional or user-supplied data. No live quotes or model calls. Educational use only.\n\nhttps://henryzhangpku.github.io/trading-r1-rattle-demo/\n';
  link.href=URL.createObjectURL(new Blob([report+foot],{type:'text/markdown'}));
  link.download='trading-r1-'+mode+'.md';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
new ResizeObserver(chart).observe($('chart'));
sample();
fetch('finance.wasm').then(response=>response.arrayBuffer()).then(bytes=>WebAssembly.instantiate(bytes)).then(result=>{
  wasm=result.instance.exports;
  render();
}).catch(()=>{
  $('error').textContent='The calculator could not load. Enable WebAssembly and reload this page over HTTPS.';
  $('error').hidden=false;
});
