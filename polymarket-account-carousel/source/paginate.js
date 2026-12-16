document.fonts.ready.then(()=>{
const HEAD='How to create a Polymarket account';
const HAND='@fort1kkk';
const out=document.getElementById('out'), src=document.getElementById('src');
let pages=[],cols=[],ci=0;
function newPage(first){
  const pg=document.createElement('div');pg.className='page'+(first?' first':'');
  if(first){pg.innerHTML=`<div class="title"><div class="l1">How to Create</div><div class="l1">a Polymarket Account</div><div class="l2">Using Advanced Mathematics</div><div class="sub">19 sections · 48 formulas · one sign up button</div></div>`}
  else pg.innerHTML=`<div class="rh"><span>${HEAD}</span><span class="hand">${HAND}</span></div>`;
  pg.innerHTML+=`<div class="cols"><div class="col"></div><div class="sep"></div><div class="col"></div></div><div class="rf"><span></span><span>${pages.length+1}</span></div>`;
  if(first) pg.querySelector('.rf span').textContent=HAND;
  out.appendChild(pg);pages.push(pg);
  pg.querySelectorAll('.col').forEach(c=>cols.push(c));
}
const over=c=>c.scrollHeight>c.clientHeight+1;
function nextCol(){ci++;if(ci>=cols.length)newPage(false);
  const prev=cols[ci-1],cur=cols[ci];
  const last=prev.lastElementChild;
  if(last&&last.tagName==='H2'){cur.appendChild(last)}
}
newPage(true);
const blocks=[...src.children];
for(const b of blocks){
  if(b.classList.contains('pb')){newPage(false);ci=cols.length-2;continue}
  if(b.classList.contains('cb')){nextCol();continue}
  let col=cols[ci];col.appendChild(b);
  if(!over(col))continue;
  if(b.tagName==='P'){
    const html=b.innerHTML;
    // split on spaces outside tags
    const toks=html.split(/(\s+)(?![^<]*>)/).filter(s=>s.length);
    const words=[];for(const t of toks){if(/^\s+$/.test(t))continue;words.push(t)}
    let lo=0,hi=words.length;
    while(lo<hi){const m=Math.ceil((lo+hi)/2);b.innerHTML=words.slice(0,m).join(' ');b.classList.add('cut');if(over(col))hi=m-1;else lo=m}
    if(lo>=words.length){b.innerHTML=html;b.classList.remove('cut');b.style.marginBottom='0';continue}
    if(lo>=7){b.innerHTML=words.slice(0,lo).join(' ');b.classList.add('cut');
      nextCol();const r=document.createElement('p');r.innerHTML=words.slice(lo).join(' ');cols[ci].appendChild(r);continue}
    b.innerHTML=html;b.classList.remove('cut');
  }
  col.removeChild(b);nextCol();cols[ci].appendChild(b);
}
// fix page numbers
pages.forEach((p,i)=>{if(i>0)p.querySelector('.rf span:last-child').textContent=(i+1)+' / '+pages.length;else p.querySelector('.rf span:last-child').textContent='1 / '+pages.length});
src.remove();
document.querySelectorAll('.final').forEach(f=>{const c=f.parentElement;c.style.display='flex';c.style.flexDirection='column';f.style.marginTop='auto'});
window.__done=true;

});
