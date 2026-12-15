// Orbit is a scripted, seekable portfolio reveal. All content is local.
const select=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const motion=matchMedia('(prefers-reduced-motion: reduce)'), overlay=select('#swarm'),button=select('#run'),pause=select('#pause');
const key='orbit.v12.seen',duration=5400,canvas=select('canvas'),ctx=canvas.getContext('2d');
let active=false,paused=false,workers=[],frameId,startTime,elapsed=0,phase=0,tilt=0,orient=0,rotationId;
const {sin,cos,PI}=Math, tau=2*PI;
// Sample a three-lobed knot. Each cross section is perpendicular to its tangent.
function path(t){const r=1.48+.58*cos(3*t);return [r*cos(2*t),r*sin(2*t),.88*sin(3*t)]}
function unit(a){const m=Math.hypot(...a);return a.map(x=>x/m)}
function cross([a,b,c],[x,y,z]){return [b*z-c*y,c*x-a*z,a*y-b*x]}
const rings=Array.from({length:226},(_,n)=>{
 const t=n*tau/226,p=path(t),u=unit(path(t+.001).map((x,i)=>x-p[i])),v=unit(cross(u,[0,0,1])),w=cross(u,v);
 return Array.from({length:38},(_,m)=>{const b=tau*m/38;return p.map((x,i)=>x+.44*(cos(b)*v[i]+sin(b)*w[i]))})
});
function frameScene(){
 const box=select('.plot').getBoundingClientRect(),scene=select('.scenery'),width=document.documentElement.clientWidth;
 const start=matchMedia('(max-width:619px)').matches?0:Math.round(width*.403);
 scene.style.left=(start-box.left)+'px';scene.style.width=(width-start)+'px';
}
new ResizeObserver(frameScene).observe(document.documentElement);
function size(){frameScene();const ratio=Math.min(2,devicePixelRatio); canvas.width=Math.round(canvas.clientWidth*ratio);canvas.height=Math.round(canvas.clientHeight*ratio);paint(1)}
function paint(progress){
 const W=canvas.width,H=canvas.height,s=Math.min(W,H)/5.31,a=.28+phase+(1-progress)*.6,b=.34+tilt;
 ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.3);
 ctx.strokeStyle='#89bfe760';ctx.lineWidth=W/1300;
 for(const sign of [-1,1]){ctx.beginPath();ctx.ellipse(0,0,W*.493,H*.235,sign*.16,0,tau*progress);ctx.stroke()}
 ctx.restore();
 const rows=rings.slice(0,Math.ceil(rings.length*progress)).map((ring,n)=>{
 const points=ring.map(([x,y,z])=>{let X=x*cos(a)-y*sin(a),Y=x*sin(a)+y*cos(a),Z=z*cos(b)+Y*sin(b);return [W*.5+s*X,H*.5+s*(Y*cos(b)-z*sin(b)),Z]});return {points,n,depth:points[0][2]}}).sort((a,b)=>a.depth-b.depth);
 for(const {points,n,depth} of rows){
 const k=(1+sin(n*tau/226+.35))*.5;
 ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle='#081726';ctx.fill();ctx.strokeStyle=`rgba(${80+45*k},${155+99*k},${255-43*k},${.71+.14*depth})`;ctx.lineWidth=Math.max(1,W/600);ctx.stroke();
 }
 if(rows.length){const [x,y]=rows.find(r=>r.n===rows.length-1).points[0];return [x/W,y/H]}return [.5,.5]
}
let goal=0, pitchGoal=0, lastTick=0;
function turn(to,pitch){
 goal=to;pitchGoal=pitch;
 if(motion.matches){phase=goal;tilt=pitch;paint(1);return}
 if(rotationId)return;
 lastTick=performance.now();
 function glide(now){const factor=1-Math.exp(-Math.max(0,now-lastTick)/90);lastTick=now;
 phase=mix(phase,goal,factor);tilt=mix(tilt,pitchGoal,factor);
 const settled=Math.abs(goal-phase)+Math.abs(pitchGoal-tilt)<.0006;
 if(settled){phase=goal;tilt=pitchGoal}paint(1);rotationId=settled?0:requestAnimationFrame(glide)}
 rotationId=requestAnimationFrame(glide)
}
select('#turn').onclick=()=>{finish();orient+=PI/3;turn(orient,0)};
canvas.onpointermove=e=>{if(active||motion.matches||e.pointerType!=='mouse')return;turn(orient+.9*(e.offsetX/canvas.clientWidth-.5),.82*(e.offsetY/canvas.clientHeight-.5))};
canvas.onpointerleave=()=>{if(!active&&!motion.matches)turn(orient,0)};
const tasks=[
 ['Writer','#87cbff',[['h1',70,1580,'type'],['.copy p',1960,5060,'type']]],
 ['Design','#76ffca',[['.scenery',80,2130,'backdrop'],['.ellipse',2470,3940,'ring']]],
 ['UI','#ffb3d1',[['.brand',0,480,'wipe'],['nav',860,1750,'wipe'],['.cv',1980,2460],['.legend',3070,4130,'wipe']]],
 ['Developer','#cab1ff',[['.available',30,930,'wipe'],['.copy h2',1330,2470,'type'],['.primary',2780,3370],['.actions a:last-child',3530,3920,'wipe'],['.meta',4270,5280,'wipe']]],
 ['Media','#ffcb79',[['.portrait',490,4810,'brush']]]
];
function measure([selector, begin, end, kind]) {
  if(selector==='.portrait' && select('.art').classList.contains('orbit')){selector='canvas';kind='draw'}
  const element = select(selector),
    rect = element.getBoundingClientRect(),
    letters = [];
  if (kind === "type") {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT),
      range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (let index = 0; index < node.length; index++) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const glyph = range.getBoundingClientRect();
        if (glyph.width > 0) letters.push(glyph);
      }
    }
  }
  return { element, rect, letters, begin, end, kind };
}
function createWorker([name, color, steps]) {
  const cursor = document.createElement("div"),
    frame = document.createElement("div");
  cursor.className = "pointer";
  frame.className = "frame";
  cursor.innerHTML = `<svg viewBox="0 0 22 26"><path d="M1 1L21 15L12 16L6 25Z"/></svg><label>${name}</label>`;
  for (const item of [frame, cursor]) {
    item.style.setProperty("--ink", color);
    overlay.append(item);
  }
  return { cursor, frame, steps: steps.map(measure) };
}

const limit=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
// Type along continuous baselines. Reserve a short curved return for each new line.
function linesFor(letters,rect,element){
 const lines=[];
 for(const g of letters){
   let line=lines.at(-1);
   if(!line||Math.abs(line.y-g.top)>4){line={x:g.left,end:g.right,y:g.top,h:g.height};lines.push(line)}
   line.end=Math.max(line.end,g.right);
 }
 const extra=element.tagName==='H1'?(lines[0].h-rect.height/2)/2:0;
 let distance=0;
 for(const line of lines){line.start=distance;line.top=line.y+extra;line.bottom=line.y+line.h-extra;line.stop=distance+line.end-line.x;distance=line.stop+Math.min(96,rect.width*.22)}
 return lines;
}
function locationAt(step,t,draw){
 const {rect:r,element,kind,letters}=step;
 // Clipping is for artwork only. Controls keep their full hit boxes.
 const u=smooth(t);
 if(kind==='wipe'||!kind){
   if(draw){element.style.maskImage=t===1?'none':'linear-gradient(#000 0 0)';
     element.style.maskRepeat='no-repeat';element.style.maskSize=`${u*100}% ${kind?100:u*100}%`}
   return [r.left+r.width*u,r.top+r.height*(kind?.63:u)];
 }
 if(kind==='backdrop'){
   if(draw){element.style.clipPath=t===1?'none':`inset(0 0 0 ${(1-u)*100}%)`;element.style.setProperty('--arrive',Math.min(1,u*2.5))}
   return [r.right-r.width*u,r.top+r.height*(.48+.2*sin(t*8))];
 }
 if(kind==='ring'){
   const theta=tau*u-PI/2,A=element.offsetWidth/2,B=element.offsetHeight/2;
   const a=-24*PI/180,x=cos(theta)*A,y=sin(theta)*B;
   if(draw)element.style.maskImage=t===1?'none':`conic-gradient(#000 ${u*360}deg,transparent 0)`;
   return [r.left+r.width/2+x*cos(a)-y*sin(a),r.top+r.height/2+x*sin(a)+y*cos(a)];
 }
 if(kind==='brush'){
   // A round brush travels down the cutout, alternating direction each pass.
   // The union of all previous strokes makes replay and seeking deterministic.
   const count=7,phase=t*count;
   const xAt=s=>.39+.105*s/count-(.204+.203*s/count)*cos(PI*s);
   const yAt=s=>s/count;
   const tipX=xAt(phase),tipY=yAt(phase);
   if(draw){
     if(t===0)element.style.clipPath='inset(100%)';else if(t===1)element.style.clipPath='none';else{
       const points=['0 0','100% 0'];
       for(let n=64;n>=0;n--){const x=n/64;let y=Math.max(0,phase/count-.155);
         for(let sample=0;sample<=48;sample++){
           const s=Math.max(0,phase-sample/24),dx=x-xAt(s);
           const h=yAt(s)+.085*Math.min(1,s*4)-dx*dx*1.85;y=Math.max(y,h)
         }
         y=mix(y,1,smooth(limit((t-.935)/.065)));
         points.push(`${x*100}% ${y*100}%`)
       }
       element.style.clipPath=`polygon(${points.join(',')})`;
     }
   }
   return [r.left+r.width*tipX,r.top+r.height*tipY];
 }
 if(kind==='draw'){
   const k=t*t*(3-2*t),n=k*(rings.length-1),j=Math.floor(n),p=rings[j][0],q=rings[Math.min(j+1,rings.length-1)][0];
   const x=mix(p[0],q[0],n-j),y=mix(p[1],q[1],n-j),z=mix(p[2],q[2],n-j),a=.28+phase+(1-k)*.6,b=.34+tilt,s=Math.min(r.width,r.height)/5.31;
   if(draw)paint(k);
   return [r.left+r.width/2+s*(x*cos(a)-y*sin(a)),r.top+r.height/2+s*((x*sin(a)+y*cos(a))*cos(b)-z*sin(b))];
 }
 if(!letters.length)return [r.left+r.width*smooth(t),r.top+r.height*smooth(t)];
 const lines=step.lines??=linesFor(letters,r,element),dist=lines.at(-1).stop*t;
 const j=lines.findLastIndex(l=>l.start<=dist),l=lines[j],next=lines[j+1];
 let x=Math.min(l.end,l.x+dist-l.start),y=l.bottom;
 if(draw){const w=x-r.left,top=l.top-r.top,bottom=y-r.top;
 element.style.clipPath=t===1?'none':!t?'inset(100%)':`polygon(-5% -20%,105% -20%,105% ${top}px,${w}px ${top}px,${w}px ${bottom}px,-5% ${bottom}px)`}
 if(next&&dist>l.stop){const u=smooth((dist-l.stop)/(next.start-l.stop));x=mix(x,next.x,u);y=mix(y,next.bottom,u)-sin(PI*u)*12}
 return [x,y];
}
function renderBuild(ms){
 elapsed=ms;select('.progress').style.transform=`scaleX(${ms/duration})`;
 select('output').textContent=ms<1600?'01 / Layout':ms<3300?'02 / Profile':'03 / Details';
 for(const {cursor,frame,steps} of workers){
 let pt=null,alpha=1;frame.hidden=true;
 steps.forEach((step,i)=>{
 const {rect,begin,end,kind}=step,next=steps[i+1];
 const t=limit((ms-begin)/(end-begin));
 const pos=locationAt(step,t,true);
 if(ms>=begin&&ms<end){pt=pos;
 if(!kind){frame.hidden=false;Object.assign(frame.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',transformOrigin:'0 0',transform:`scale(${smooth(t)})`})}
 }else if(next&&ms>=end&&ms<next.begin){
 const u=smooth((ms-end)/(next.begin-end)),target=locationAt(next,0,false);
 pt=[mix(pos[0],target[0],u),mix(pos[1],target[1],u)-sin(PI*u)*28]}
 });
 cursor.hidden=!pt;if(!pt)continue;
 const [x,y]=pt;alpha=limit(Math.min(ms-steps[0].begin,steps.at(-1).end-ms)/100);
 cursor.style.opacity=alpha;cursor.classList.toggle('up',y>innerHeight-50);cursor.classList.toggle('flip',x>innerWidth-110);cursor.style.transform=`translate3d(${x}px,${y}px,0)`;
 }}
function progress(){if(!active)select('.progress').style.transform=`scaleX(${scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`}
function finish(){cancelAnimationFrame(frameId);select(".panorama").style.removeProperty("opacity");select(".scenery").style.removeProperty("--arrive");document.body.classList.remove("hold");active=paused=false;overlay.replaceChildren();for(const worker of workers)for(const step of worker.steps)for(const prop of ['clip-path','mask-image','mask-repeat','mask-size'])step.element.style.removeProperty(prop);document.documentElement.classList.remove('assembling','prebuild');workers=[];button.hidden=motion.matches;button.textContent='↻ Replay build';pause.hidden=true;select('output').textContent='[ok] Ready';paint(1);progress()}
function tick(now){if(!active||paused)return;const t=Math.max(0,now-startTime);if(t>=duration)return finish();renderBuild(t);frameId=requestAnimationFrame(tick)}
function begin(){if(motion.matches||active)return;frameScene();cancelAnimationFrame(rotationId);rotationId=0;window.scrollTo({top:0,behavior:'instant'});document.documentElement.classList.add('assembling');document.documentElement.classList.remove('prebuild');active=true;pause.hidden=false;pause.textContent='Pause';button.textContent='Skip';workers=tasks.map(createWorker);startTime=performance.now();tick(startTime);try{localStorage.setItem(key,'1')}catch{}}
button.onclick=()=>active?finish():begin();pause.onclick=()=>{paused=!paused;document.body.classList.toggle("hold",paused);pause.textContent=paused?'Resume':'Pause';if(paused)cancelAnimationFrame(frameId);else{startTime=performance.now()-elapsed;tick(performance.now())}};
function refresh(){size();if(active){workers.forEach((w,i)=>w.steps=tasks[i][2].map(measure));renderBuild(elapsed)}}
addEventListener('resize',refresh);addEventListener('scroll',()=>{if(active&&scrollY>2)finish();progress()},{passive:true});
addEventListener('keydown',e=>{if(active&&e.key==='Escape')finish()});addEventListener('pointerdown',e=>{if(active&&!e.target.closest('.play'))finish()});
motion.addEventListener('change',()=>{cancelAnimationFrame(rotationId);rotationId=0;finish()});
size();let seen=false;try{seen=localStorage.getItem(key)==='1'}catch{}
if(!seen&&!location.hash&&!scrollY&&!motion.matches)begin();else finish();document.fonts.ready.then(refresh);select(".portrait").addEventListener("load",refresh);
addEventListener('focusin',e=>{if(active&&!e.target.closest('.play'))finish()});
const freeze=select('#freeze'),swap=select('#switch'),art=select('.art');
function syncScene(){freeze.hidden=motion.matches;freeze.textContent=document.body.classList.contains('still')?'Resume motion':'Pause motion'}
freeze.onclick=()=>{document.body.classList.toggle('still');syncScene()};
swap.onclick=()=>{const on=art.classList.toggle('orbit');select('#turn').hidden=!on;swap.textContent=on?'Show portrait':'View orbit ↗';select('.panorama').setAttribute('aria-hidden',String(on));size()};
motion.addEventListener('change',syncScene);syncScene();
const flows=[[
 'Buyers select jersey sizes and quantities in Telegram.',
 'Collection is free. For postage, the bot counts one group for every three jerseys or part of a group.',
 'The buyer uploads a receipt. The order still needs approval.',
 'The seller checks the payment and approves or rejects the order.'
],[
 'The QR code identifies the table before the customer opens the menu.',
 'The customer sends an order. The kitchen board shows the items and table.',
 'Kitchen staff update the order as they prepare it.',
 'The customer checks the latest status without leaving the table.'
]];
// Native page scroll is the timeline. No wheel listeners or scroll locking.
// The artwork gallery has its own index, independent of either order demo.
const artBox=select('.atlas'), viewer=select('#artview'), images=all('.tile img'),tiles=all('.tile'),stage=select('.ring12'),caption=select('.cap12'),stopRing=select('#stop12');
let slide=0,phase12=0,hover12=-1,running=!motion.matches,inView=false,raf12=0,stamp12=0;
const num12=n=>String(n+1).padStart(2,'0');
function present(n){
 slide=(n+images.length)%images.length;
 const pic=images[slide],large=viewer.querySelector('img');large.src=pic.src;large.alt=pic.alt;
 viewer.querySelector('.slideinfo').textContent=`${num12(slide)} / ${images.length} · ${pic.dataset.title}`;
 if(!motion.matches)large.animate([{opacity:.35,scale:'.975'},{opacity:1,scale:'1'}],{duration:260});
}
function layout12(){const w=stage.clientWidth,h=stage.clientHeight,small=w<600;
 tiles.forEach((el,i)=>{const t=phase12+i*Math.PI*2/tiles.length-1.34;
 const x=w*(small?.302:.337)*Math.cos(t),y=h*(small?.33:.303)*Math.sin(t)-x*(small?.13:.19);
 el.style.translate=`calc(${x}px - 50%) calc(${y}px - 50%)`;el.style.zIndex=i===hover12?30:Math.round(10+7*Math.sin(t+.3));});}
function spin12(now){raf12=0;if(!running||!inView||hover12>=0||viewer.open||document.hidden){stamp12=0;return}
 if(stamp12)phase12+=Math.min(now-stamp12,50)*.000143;stamp12=now;layout12();raf12=requestAnimationFrame(spin12)}
function sync12(){stopRing.textContent=running?'Ⅱ Pause':'▷ Play';if(!raf12){stamp12=0;raf12=requestAnimationFrame(spin12)}}
function highlight12(i){hover12=i;stage.classList.toggle('inspect',i>=0);tiles.forEach((el,n)=>el.classList.toggle('chosen',n===i));caption.textContent=i<0?'IM Jersey':num12(i)+' / '+images[i].dataset.title;layout12();sync12()}
function open12(i){present(i);viewer.showModal()}
tiles.forEach((el,i)=>{el.setAttribute('aria-label','Enlarge '+images[i].dataset.title);el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!viewer.open)highlight12(i)};el.onpointerleave=e=>{if(e.pointerType==='mouse'&&hover12===i)highlight12(-1)};el.onfocus=()=>{if(el.matches(':focus-visible'))highlight12(i)};el.onblur=()=>{if(hover12===i)highlight12(-1)};el.onclick=()=>open12(i);el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();tiles[(i+(e.key==='ArrowRight'?1:-1)+tiles.length)%tiles.length].focus({preventScroll:true})}}});
stopRing.onclick=()=>{running=!running;sync12()};select('#all12').onclick=()=>open12(0);viewer.onclose=()=>highlight12(-1);
select('.storePreview').style.backgroundImage=`url("${images[0].src}"),radial-gradient(#59758d,#173449)`;new ResizeObserver(layout12).observe(stage);new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync12()}).observe(stage);
document.addEventListener('visibilitychange',sync12);motion.addEventListener('change',()=>{running=!motion.matches;sync12()});layout12();sync12();
all('[data-step]').forEach(b=>b.onclick=()=>present(slide+Number(b.dataset.step)));
select('.exit').onclick=()=>viewer.close();viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
for(const target of [viewer]){

 target.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();present(slide+(e.key==='ArrowRight'?1:-1))}});
 const surface=target.querySelector('.shot');let start;
 surface.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 surface.addEventListener('touchend',e=>{if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy)){if(e.cancelable)e.preventDefault();present(slide+(dx<0?1:-1))}},{passive:false});
}


const walkthroughs=all('article').map((article,k)=>{
 const fig=article.querySelector('figure'),buttons=Array.from(fig.querySelectorAll('.steps button'));
 const track=document.createElement('div');track.className='runway';fig.before(track);track.append(fig);
 const caption=fig.querySelector('figcaption');caption.innerHTML='<span>Order flow</span><code></code>';
 const meter=document.createElement('div');meter.className='meter';meter.innerHTML='<i></i>';caption.after(meter);
 const status=document.createElement('strong');status.className='state';if(!k)fig.querySelector('.storePreview').after(status);
 let current=-1,enabled=false,manual=false,lastY=0;
 function change(i){
 if(i===current)return;const dir=i>current?1:-1;current=i;
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 const detail=fig.querySelector('.explain');detail.textContent=flows[k][i];
 caption.querySelector('code').textContent=(enabled?'Scroll ↕  ·  ':'')+(i+1)+' / 4';
 meter.firstChild.style.transform=`scaleX(${(i+1)/4})`;
 if(k){select('.receipt code').textContent=['TABLE QR','KITCHEN BOARD','STAFF VIEW','CUSTOMER VIEW'][i];select('.receipt b').textContent=['Scan the code','Order received','Preparing order','Check progress'][i];all('.route i').forEach((e,j)=>e.classList.toggle('on',j<=i))}
 else status.textContent=['Choose size and quantity','Check delivery costs','Receipt uploaded','Seller review'][i];
 if(!motion.matches)for(const el of [detail,k?select('.receipt'):status]){el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:.3,transform:`translateY(${dir*12}px)`},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'cubic-bezier(.16,.8,.2,1)'})}
 }
 function measure(){const top=select('.bar').offsetHeight+14;
 enabled=k===1&&!motion.matches&&fig.offsetHeight+top+8<=innerHeight;
 track.style.setProperty('--pin',top+'px');track.classList.toggle('pinned',enabled);current=-1;manual=false;update()}
 function update(){if(!enabled){if(current<0)change(0);return}
 if(manual&&Math.abs(scrollY-lastY)<4)return;manual=false;
 const r=track.getBoundingClientRect(),distance=r.height-fig.offsetHeight;
 const f=limit((parseFloat(getComputedStyle(fig).top)-r.top)/Math.max(1,distance));
 change(Math.min(3,Math.floor(f*4)))}
 buttons.forEach((b,i)=>{b.onclick=()=>{
 if(enabled){const r=track.getBoundingClientRect();const y=r.top+scrollY-parseFloat(getComputedStyle(fig).top)+(r.height-fig.offsetHeight)*(i+.5)/4;
 window.scrollTo({top:y,behavior:'instant'})}
 manual=true;lastY=scrollY;change(i)};
 b.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();const n=(i+(e.key==='ArrowRight'?1:3))%4;buttons[n].focus({preventScroll:true});buttons[n].click()}}});
 change(0);return {measure,update};
});
function measureFlow(){walkthroughs.forEach(x=>x.measure())}
let scheduled=false;addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;walkthroughs.forEach(x=>x.update())})}},{passive:true});
addEventListener('resize',measureFlow);motion.addEventListener('change',measureFlow);document.fonts.ready.then(measureFlow);measureFlow();
// Link each branch to a documented example, not a rating.
const skills=[["Web development", "HTML · CSS · JavaScript · React", "Foodle", "Our team built a café ordering app. I led the team and used AI tools to help fix bugs, including the missing option to delete table QR codes.", "foodle"], ["Order automation", "Telegram · Supabase · PostgreSQL", "Stellar Store Bot", "I built a preorder flow that checks quantities and postage. A receipt upload sends the order for review instead of marking it as paid.", "stellar"], ["Data management", "Excel · Google Sheets · Google Forms", "UNIMAS ITRi", "I moved paper stock records into Excel. Staff used the shared sheet to record incoming and outgoing supplies.", "experience"], ["Interface design", "Figma · Google Stitch", "UNIMAS ITRi", "A teammate and I simplified the navigation in a clickable Figma prototype. We revised the screens after staff feedback.", "experience"], ["Team delivery", "Trello · Bug testing", "Foodle", "I planned weekly tasks in Trello and taught the team to turn references into interface ideas with Google Stitch. We retested the QR deletion fix.", "foodle"]];
const nodes=all('.branches button'),example=select('#example');
function branch(i){
 const [name,tools,project,description,link]=skills[i];
 nodes.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 example.querySelector('h3').textContent=project;example.querySelector('code').textContent=tools;example.querySelector('p').textContent=description;
 const a=example.querySelector('a');a.href='#'+link;a.textContent=link==='experience'?'View placement ↓':'View project ↑';
 if(!motion.matches){example.getAnimations().forEach(a=>a.cancel());example.animate([{opacity:.55,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})}
}
nodes.forEach((b,i)=>{b.onclick=()=>branch(i);b.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const j=(i+(e.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length;nodes[j].focus();branch(j)}}});branch(0);
const copy=select('#copy');copy.onclick=async()=>{const addr=select('.address').href.slice(7);try{await navigator.clipboard.writeText(addr);copy.textContent='Copied ✓'}catch{const range=document.createRange();range.setStart(select('.address').firstChild,0);range.setEnd(select('.address').firstChild,addr.length);getSelection().removeAllRanges();getSelection().addRange(range);copy.textContent='Email selected'}setTimeout(()=>copy.textContent='Copy email',2300)};
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);if(!motion.matches)e.target.animate([{opacity:.5,translate:'0 20px'},{opacity:1,translate:'none'}],{duration:480,easing:'ease-out'})}});all('.sectionTitle,.story,.split section,footer h2').forEach(e=>observer.observe(e));

