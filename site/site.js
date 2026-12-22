{
const $=i=>document.getElementById(i);
// Light switches on the services page
for(let n=1;n<6;n++){const b=$('s'+n),r=$('r'+n);if(b)b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);r.classList.toggle('off',!on)})}
// Switch in the home picture
const flip=$('flip');
if(flip)flip.addEventListener('click',()=>{const on=flip.getAttribute('aria-pressed')!=='true',c=$('scene').classList;flip.setAttribute('aria-pressed',on);c.add('again');c.toggle('off',!on)});
// Dots in the services house jump to that service
document.querySelectorAll('[data-go]').forEach(d=>{const go=()=>{const t=$(d.dataset.go);t.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});t.focus({preventScroll:true});t.classList.remove('hit');void t.offsetWidth;t.classList.add('hit')};
d.addEventListener('click',go);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})});
// Work strip
const s=$('strip');
if(s){const move=d=>{const w=s.firstElementChild.offsetWidth+18,end=s.scrollWidth-s.clientWidth;let x=s.scrollLeft+d*w;if(d>0&&s.scrollLeft>end-8)x=0;if(d<0&&s.scrollLeft<8)x=end;s.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
$('prev').addEventListener('click',()=>move(-1));$('next').addEventListener('click',()=>move(1));
s.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}})}
// Gallery
const g=$('grid');
if(g){const tiles=[...g.children],box=$('box');let at=0;
const shown=()=>tiles.filter(t=>!t.hidden);
const show=i=>{const a=shown();at=(i+a.length)%a.length;$('big').replaceChildren(a[at].firstElementChild.cloneNode(true));$('cap').textContent=a[at].dataset.n};
$('filt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const x of $('filt').children)x.setAttribute('aria-pressed',x===b);const c=b.dataset.c;for(const t of tiles)t.hidden=c!=='All'&&t.dataset.c!==c;g.classList.toggle('all',c==='All')});
g.addEventListener('click',e=>{const t=e.target.closest('button');if(t){show(shown().indexOf(t));box.showModal()}});
$('bp').addEventListener('click',()=>show(at-1));$('bn').addEventListener('click',()=>show(at+1));$('bx').addEventListener('click',()=>box.close());
box.addEventListener('click',e=>{if(e.target===box)box.close()});
box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)})}
// Contact form: not connected yet
const f=$('f');
if(f)f.addEventListener('submit',e=>{e.preventDefault();f.reset();$('sent').textContent="This is a draft, so nothing was sent. On the live site this will go to 3 B's Services."});
}
