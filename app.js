'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}
const example=`API local start
DB local warm
API send query
Worker local boot
DB recv query
DB send result
Worker send ready
API recv result
API recv ready
API local done`;
const label=e=>'E'+(e.i+1)+' · '+e.node+' '+e.op+' '+e.id;

function diagram(r,a,b,chain) {
  const width=Math.max(680,r.events.length*56+108),height=r.nodes.length*76+26;
  const x=i=>96+(width-127)*i/Math.max(1,r.events.length-1);
  const y=lane=>48+76*lane;
  const lanes=r.nodes.map((node,i)=>'<text x="9" y="'+(y(i)+5)+'">'+node+
    '</text><path stroke="#acbed4" stroke-width="2" d="M80 '+y(i)+'H'+(width-8)+'"/>');
  const arcs=r.arcs.map(({from,to})=>{
    const u=x(from),v=y(r.events[from].lane),dx=x(to)-u,dy=y(r.events[to].lane)-v;
    const length=Math.hypot(dx,dy)-20;
    const color=chain.includes(from)&&chain.includes(to)?'#135abc':'#627fa4';
    return '<g transform="translate('+u+' '+v+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')">'+
      '<path stroke="'+color+'" stroke-width="2.5" d="M0 0H'+length+'"/><path fill="'+color+
      '" d="M'+length+' 0l-11 -6v12Z"/></g>';
  });
  const dots=r.events.map(e=>{
    const color=e.i===a||e.i===b?'#144fa5':chain.includes(e.i)?'#08776a':'#334863';
    return '<g transform="translate('+x(e.i)+' '+y(e.lane)+')" text-anchor="middle"><title>'+label(e)+
      '</title><circle r="18" fill="'+color+'"/><text y="5" fill="white">E'+(e.i+1)+'</text>'+
      '<text y="33" font-size="11">'+e.id+'</text></g>';
  });
  $('diagram').innerHTML='<svg style="min-width:'+width*.89+'px" font-size="13" font-weight="600" fill="#294365" viewBox="0 0 '+
    width+' '+height+'">'+lanes.concat(arcs,dots).join('')+'</svg>';
}
function compareEvents(r) {
  const a=+$('first').value,b=+$('second').value;
  const one=r.events[a],two=r.events[b];
  const order=relation(one.v,two.v);
  const chain=order==='After'?witness(r.events,b,a):witness(r.events,a,b);
  $('state').textContent=r.pending.length+' in transit';
  $('detail').innerHTML='<b>E'+(a+1)+' vs E'+(b+1)+' · '+order+'</b><p>Lamport '+one.time+' vs '+two.time+
    '　 ·　 Vectors ['+one.v.join(', ')+'] and ['+two.v.join(', ')+']</p>'+
    (chain.length?'Causal path　'+chain.map(i=>'E'+(i+1)).join(' → '):'Neither vector dominates. No causal path connects these events.');
  $('order').textContent='Vector order　'+r.nodes.join(' · ');
  $('table').innerHTML='<table><tr><th>Event</th><th>Lamport</th><th>Vector clock</th></tr>'+r.events.map(e=>
    '<tr class="'+([a,b].includes(e.i)?'active':'')+'"><td>'+label(e)+'</td><td>'+e.time+'</td><td>['+e.v.join(', ')+']</td></tr>').join('')+'</table>';
  diagram(r,a,b,chain);
}
$('go').onclick=()=>run(()=>{
  const r=replay($('data').value);
  metrics({'Processes':r.nodes.length,'Events':r.events.length,'Delivered':r.arcs.length});
  $('first').innerHTML=$('second').innerHTML=r.events.map(e=>'<option value="'+e.i+'">'+label(e)+'</option>').join('');
  $('second').value=r.events.length-1;
  compareEvents(r);
  return r;
});
$('first').onchange=$('second').onchange=()=>{if(report) compareEvents(report);};
$('data').oninput=pending;
$('reset').onclick=()=>{
  $('data').value=example;
  $('go').click();
};
$('reset').click();
