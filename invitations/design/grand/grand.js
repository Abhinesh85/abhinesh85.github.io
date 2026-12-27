/* The grand Hindu wedding invitation: film, names in gold light, then the celebrations. Notes: ../README.md */
{
/* TO SWAP THE FILM: replace the files, then set the second when clear sky appears for the names. art/first.jpg and art/last.jpg must be the film's own first and last frames. */
const FILM={main:'film/film.mp4',light:'film/film-light.mp4',sky:24.7,names:26.1},SMALL=3628163;
/* what this invitation says. The design page (window.parent) can replace any of it; see "message" at the end */
let I={bride:'Ananya',groom:'Rohan',bp:'Daughter of Meera and Sanjay Sharma',gp:'Son of Kavita and Arun Mehta',guest:'the Rao family',date:'Saturday 20 November 2027',look:'own',font:'"Great Vibes",cursive',size:1,sound:true,
 msg:'With the blessings of our elders, our families invite you to the wedding of our children. Come for the music, the seven steps and the feast.',close:'With folded hands, the Sharma and Mehta families',events:null};
/* a couple's real invitation: the website puts window.INVITE in the page, and live.js (built from nikkah-sample/v2/src/live.js) sends the replies */
const INV=window.INVITE||null,guest=INV&&(INV.guest||INV.open);
if(INV)I={...I,...INV.film,guest:INV.guest?.name||'our family and friends',events:(INV.film?.events||[]).filter(e=>!guest.events?.length||guest.events.includes(e.key)).map(e=>({...e,photo:INV.photos?.events?.[e.key]}))};
/* colour choices: page colour, the three tones of the lettering, its glow. The film keeps its own colours. */
const LOOKS={own:['22 3 10','#fff4cf','#f3cd7c','#cf963f','#ff9c33'],emerald:['3 22 17','#fff4cf','#f3cd7c','#cf963f','#ff9c33'],midnight:['7 12 32','#ffffff','#dde5f5','#9fadcc','#7c9cff'],plum:['30 7 34','#fff1ea','#ffcbb5','#d98a74','#ff7d86']};
/* drop: which flowers fall, by number in art/flowers.webp: 0 marigold, 1 rose, 2 tulip, 3 jasmine, 4 red petal, 5 pink petal, 6 dark rose, 7 dahlia */
let EVENTS=[],secs=[],rooms=[];const ALL=[
 {pic:'haldi',name:'Haldi',when:'Friday 19 November, 10 am',where:'The Sharma home, 8 Jasmine Court',what:'Turmeric, marigolds and a lot of laughter',wear:'Sunny yellow you don’t mind staining',c:['#f3b61f','#f7d774'],drop:[0,0,0,3,4]},
 {pic:'mehndi',name:'Mehndi and sangeet',when:'Friday 19 November, 5 pm',where:'The Sharma home, 8 Jasmine Court',what:'Henna, chaat, family dances and singing',wear:'Bright yellow, pink or green',c:['#f0b21f','#d6277c','#2f8a4a'],drop:[3,3,4,4,6,1]},
 {pic:'ceremony',name:'The wedding',when:'Saturday 20 November, 10 am',where:'Lotus Gardens, the mandap lawn',what:'Baraat, varmala, kanyadaan and the seven steps, then lunch',wear:'Festive Indian or formal wear',c:['#a3142b','#e9a21f'],drop:[0,4,4,1,6]},
 {pic:'reception',name:'Reception',when:'Saturday 20 November, 7 pm',where:'The Lotus Ballroom',what:'Dinner, speeches and dancing',wear:'Evening wear in jewel colours',c:['#6b1246','#0c5560'],drop:[2,2,1,5,5,7]}];
const $=i=>document.getElementById(i),B=document.body.classList,v=$('film'),cv=$('gold'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,rnd=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function fill(){const l=LOOKS[I.look]||LOOKS.own,s=document.documentElement.style;s.setProperty('--rb',l[0]);s.setProperty('--gold',`linear-gradient(176deg,${l[1]} 8%,${l[2]} 34%,${l[3]} 56%,${l[1]} 72%,${l[3]})`);s.setProperty('--acc',l[2]);s.setProperty('--glow',l[4]);s.setProperty('--hand',I.font);s.setProperty('--hs',I.size);
 $('guest').textContent='For '+I.guest;$('msg').textContent=I.msg;$('bp').textContent=I.bp;$('gp').textContent=I.gp;$('close').textContent=I.close;
 EVENTS=I.events?I.events.map(e=>({...ALL.find(a=>a.pic===e.key),...e})):ALL;
 const key=EVENTS.map(e=>e.pic).join();if($('rooms').dataset.k!==key){$('rooms').dataset.k=key;$('rooms').innerHTML=EVENTS.map((e,i)=>`<div class="room${i%2?' r':''}"><img alt=""></div>`).join('');$('events').innerHTML=EVENTS.map((e,i)=>`<section class="ev${i%2?' r':''}"><div></div></section>`).join('');rooms=[...document.querySelectorAll('.room')];secs=[...document.querySelectorAll('.ev')]}
 EVENTS.forEach((e,i)=>{const m=rooms[i].firstChild,src=e.photo?.src||`art/${e.pic}.jpg`;if(m.getAttribute('src')!==src)m.src=src;m.style.objectPosition=e.photo?`${e.photo.x}% ${e.photo.y}%`:'';secs[i].firstChild.innerHTML=`<h2>${esc(e.name)}</h2><p class="when">${esc(e.when)}</p><p>${esc(e.where)}</p><p>${esc(e.what)}</p><p class="wear">${e.c.map(c=>`<s style="background:${esc(c)}"></s>`).join('')}<span>${esc(e.wear)}</span></p>${INV?`<p class="row go"><a class="b" target="_blank" rel="noopener" href="${esc(LIVE.mapUrl(e.where))}">Directions</a><a class="b" target="_blank" rel="noopener" href="${esc('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(I.bride+' and '+I.groom+': '+e.name)+'&dates='+e.cal+'&location='+encodeURIComponent(e.where))}">Calendar</a></p>`:''}`;secs[i].querySelector('.wear').hidden=!e.wear})}
fill();

/* ---- light and flowers, drawn over the pictures and under the words ---- */
const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});let W=1,H=1,D=1,wide=false,now=0,write=-1,letters=null,sparks=[],flowers=[],P={},TX={},quad,buf;
const NV='attribute vec2 a;uniform vec4 box;uniform vec2 res;varying vec2 u;void main(){u=a;gl_Position=vec4((box.xy+box.zw*a)/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}',
NF='precision highp float;uniform sampler2D A;uniform float line,t,al;varying vec2 u;void main(){vec4 c=texture2D(A,u);float on=smoothstep(line+.004,line-.05,u.x+(u.y-.5)*.05+(1.-c.a)*.05);float hot=exp(-pow((u.x-line)*13.,2.))*step(line,1.02);c.rgb*=1.+hot*1.3+.10*sin(t*1.3+u.x*9.);gl_FragColor=vec4(c.rgb*on,c.a*on*.7)*al;}',
SV='attribute vec4 a;attribute float b;uniform vec2 res;varying float v;void main(){v=b;gl_Position=vec4(a.xy/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=a.z;}',
SF='precision mediump float;uniform vec3 glow;varying float v;void main(){float d=length(gl_PointCoord-.5)*2.,g=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(mix(glow,vec3(1.,.96,.86),g)*g*v,0.);}',
FV='attribute vec4 a;attribute vec3 b;uniform vec2 res;varying vec2 u;varying vec3 w;void main(){u=a.zw;w=b;gl_Position=vec4(a.xy/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}',
FF='precision mediump float;uniform sampler2D A;varying vec2 u;varying vec3 w;void main(){vec4 c=texture2D(A,u,w.y);float r=length(fract(u*vec2(4.,2.))-.5);gl_FragColor=vec4(c.rgb*w.z,c.a)*w.x*smoothstep(.49,.49-.09*w.y-.01,r);}';
if(gl){for(const[k,vs,fs]of[['name',NV,NF],['spark',SV,SF],['flower',FV,FF]]){const p=gl.createProgram();for(const[ty,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(k,gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.bindAttribLocation(p,0,'a');gl.bindAttribLocation(p,1,'b');gl.linkProgram(p);const u={};for(const n of['box','res','line','t','al','glow'])u[n]=gl.getUniformLocation(p,n);P[k]={p,u}}
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);buf=gl.createBuffer();gl.enable(gl.BLEND);gl.enableVertexAttribArray(0);
 const i=new Image;i.onload=()=>{tex('flowers',i,true);if(calm)draw()};i.src='art/flowers.webp'}
function tex(k,src,mip){const t=TX[k]||(TX[k]=gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(mip)gl.generateMipmap(gl.TEXTURE_2D)}
/* the names: one sheet a line, so each is written on its own */
function lettering(){const couple=[I.bride,I.groom],date=I.date,tone=LOOKS[I.look]||LOOKS.own;document.querySelector('.n1').textContent=couple[0];document.querySelector('.n2').textContent=couple[1];$('said').textContent=`${couple[0]} and ${couple[1]}, ${date}`;if(!window.INVITE)document.title=`${couple[0]} and ${couple[1]}, a grand Hindu wedding`;if(!gl)return;
 const box=wide?[W*.01,H*.14,W*.48,H*.62]:[0,H*.012,W,H*.30],GW=Math.round(box[2]),GH=Math.round(box[3]),sheet=()=>{const g=document.createElement('canvas');g.width=GW;g.height=GH;const c=g.getContext('2d',{willReadFrequently:true});c.textAlign='center';return c},F=(c,z,f=I.font)=>c.font=`${z}px ${f}`,probe=sheet(),fit=(t,z)=>{F(probe,z);return z*Math.min(1,GW*.82/probe.measureText(t).width)};
 const T=[couple[0],'&  '+couple[1]],dz=Math.max(18*D,Math.min(GH*.075,GW*.048)),z=Math.min(fit(T[0],(GH-dz*1.9)/2.12),fit(T[1],(GH-dz*1.9)/2.12)),top=(GH-(z*2.12+dz*1.5))/2,st=4;
 const lines=T.map((t,n)=>{const c=sheet(),x=GW/2,y=top+z*(.80+n*.98);F(c,z);const m=c.createLinearGradient(0,y-z*.75,0,y+z*.25);m.addColorStop(0,tone[1]);m.addColorStop(.5,tone[2]);m.addColorStop(1,tone[3]);c.fillStyle=m;c.shadowColor=tone[4];for(const b of[.24,.07,0]){c.shadowBlur=z*b;c.fillText(t,x,y)}tex('line'+n,c.canvas);
  const d=c.getImageData(0,0,GW,GH).data,cols=[];for(let x=0;x<GW;x+=st){const a=[];for(let y=0;y<GH;y+=st)if(d[(y*GW+x)*4+3]>235)a.push(y);cols.push(a)}const i=cols.findIndex(a=>a.length);let j=cols.length-1;while(j>0&&!cols[j].length)j--;return{cols,ends:[Math.max(0,i)*st/GW,j*st/GW]}});
 const c=sheet();F(c,dz,'Marcellus,serif');c.fillStyle='#ffeccb';c.shadowColor='#000';c.shadowBlur=6*D;c.fillText(date,GW/2,Math.min(GH-dz*.4,top+z*2.12+dz*1.1));tex('date',c.canvas);
 letters={box,ends:lines.map(l=>l.ends),pen(n,k){const{cols,ends}=lines[n],u=mix(ends[0],ends[1],k),a=cols[Math.min(cols.length-1,Math.round(u*GW/st))]||[];return a.length?[box[0]+u*GW,box[1]+any(a)]:null}}}
const spark=(x,y,vx,vy,z,life,g=0)=>sparks.length<1200&&sparks.push({x,y,vx:vx*D,vy:vy*D,z:z*D,life,g:g*D,age:0});
const STILL=[[4,4,5,0]];function kinds(){let k=STILL[0];const m=innerHeight*.55;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<m)k=EVENTS[i].drop});if($('end').getBoundingClientRect().top<m)k=[0,1,2,3,4,5,6];return k}
function flower(y){const near=Math.pow(Math.random(),2.2),k=any(kinds()),petal=k===4||k===5;flowers.push({k,petal,near,x:rnd(-.05,1.05)*W,y:y??-90*D,s:mix(petal?13:20,petal?34:58,near)*D,v:mix(38,125,near)*D*rnd(.8,1.2),w:rnd(.4,1.1),p:rnd(0,6.3),r:rnd(0,6.3),vr:rnd(-.9,.9),q:rnd(0,6.3),vq:rnd(.8,2.4),blur:near>.72?1.3+near*1.2:near<.12?.6:0,age:0})}
let last=0,raf=0,push=0,oldY=0;
function tick(ts){raf=requestAnimationFrame(tick);ts/=1000;const dt=Math.min(.05,ts-last||.016);last=ts;now+=dt;step(dt);draw()}
function step(dt){const go=n=>Math.floor(n*dt+Math.random());
 if(B.contains('wait')&&Math.random()<dt*9)spark(W/2+rnd(-.2,.2)*Math.min(W,H*.6),H*rnd(.42,.68),rnd(-8,8),-rnd(8,30),rnd(4,10),rnd(1.5,3.5));
 if(write>=0&&letters){write+=dt;const n=write<2.1?0:1,k=n?(write-2.1)/2.1:write/2.1;if(k<1){for(let i=go(260);i--;){const q=letters.pen(n,cl(k+rnd(-.012,.004)));if(q)spark(q[0],q[1],rnd(-24,16),rnd(-16,26),rnd(4,10),rnd(.5,1.8),14)}const q=letters.pen(n,k);if(q)spark(q[0],q[1],0,0,44,.1)}else if(scrollY<innerHeight*.6&&Math.random()<dt*5){const q=letters.pen(any([0,1]),Math.random());if(q)spark(q[0],q[1],0,0,rnd(14,28),.7)}}
 for(const p of sparks){p.age+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}sparks=sparks.filter(p=>p.age<p.life);
 /* flowers drift down, tumble, and are carried a little by the guest's scroll */
 const y=scrollY,d=(y-oldY)*D;oldY=y;push+=d;const g=push*Math.min(1,dt*9);push-=g;
 if(B.contains('shown')){const full=Math.min(wide?58:34,8+y/innerHeight*22);if(flowers.length<full&&Math.random()<dt*7)flower()}
 for(const p of flowers){p.age+=dt;p.y+=p.v*dt-g*(.12+.5*p.near);p.x+=Math.sin(now*p.w+p.p)*18*D*dt*(1+p.near);p.r+=p.vr*dt;p.q+=p.vq*dt;if(p.y<-120*D&&g>0){p.y=H+80*D;p.x=rnd(0,W)}}flowers=flowers.filter(p=>p.y<H+100*D)}
const fv=new Float32Array(60*6*7),sv=new Float32Array(1200*5);
function draw(){if(!gl)return;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const use=k=>{gl.useProgram(P[k].p);gl.uniform2f(P[k].u.res,W,H);return P[k].u};
 if(TX.flowers&&flowers.length){use('flower');gl.bindTexture(gl.TEXTURE_2D,TX.flowers);let n=0;flowers.sort((a,b)=>a.near-b.near);for(const p of flowers.slice(0,60)){const c=Math.cos(p.r),s=Math.sin(p.r),t=p.petal?.3+.7*Math.abs(Math.cos(p.q)):.8+.2*Math.cos(p.q),u0=p.k%4/4,v0=(p.k>>2)/2,al=(p.near>.72?.82:1)*sm(0,.4,p.age),li=.62+.38*p.near+.12*Math.cos(p.q);
   for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){const X=x*p.s/2,Y=y*p.s/2*t;fv.set([p.x+X*c-Y*s,p.y+X*s+Y*c,u0+(x*.496+.5)/4,v0+(y*.496+.5)/2,al,p.blur,li],n++*7)}}
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,fv.subarray(0,n*7),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,n);gl.disableVertexAttribArray(1)}
 const off=scrollY*D,seen=1-sm(.15,.6,scrollY/innerHeight);
 if(write>=0&&letters&&seen>0){const u=use('name');gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const[x,y,w,h]=letters.box;gl.uniform4f(u.box,x,y-off,w,h);gl.uniform1f(u.t,now);const sheet=(k,line,al)=>{gl.bindTexture(gl.TEXTURE_2D,TX[k]);gl.uniform1f(u.line,line);gl.uniform1f(u.al,al*seen);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  [0,1].forEach(n=>{const k=write/2.1-n,[a,b]=letters.ends[n];if(k>0)sheet('line'+n,k>=1?1.3:mix(a-.02,b+.05,k),1)});const a=sm(4.1,5.2,write);if(a>0)sheet('date',9,a)}
 if(sparks.length){let n=0;for(const p of sparks){const k=p.age/p.life;sv.set([p.x,p.y-(write>=0?off:0),Math.max(2,p.z),0,Math.sin(Math.PI*cl(.12+k*.88))],n++*5)}{const u=use('spark'),h=(LOOKS[I.look]||LOOKS.own)[4];gl.uniform3f(u.glow,...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255))}gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,sv.subarray(0,n*5),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,n);gl.disableVertexAttribArray(1)}}
function size(){D=Math.min(devicePixelRatio||1,2);W=cv.width=Math.round(cv.clientWidth*D);H=cv.height=Math.round(cv.clientHeight*D);wide=innerWidth>=innerHeight;lettering();scroll();if(calm)draw()}

/* ---- the pictures behind the page follow the scroll ---- */
function scroll(){const h=innerHeight,top=e=>e.getBoundingClientRect().top;const bless=1-cl(top($('blessing'))/h),end=1-cl(top($('end'))/h);$('dusk').style.opacity=bless*.66*(1-end*.12);
 rooms.forEach((r,i)=>{const t=top(secs[i]),o=sm(.05,.8,1-t/h)*(i===rooms.length-1?1-sm(.05,.8,end):1);r.style.opacity=o;r.style.visibility=o>0&&!(i<rooms.length-1&&top(secs[i+1])<-1)?'visible':'hidden';if(!calm)r.firstChild.style.transform=`scale(${1.02+.09*cl((h-t)/(2.4*h))})`});if(calm)draw()}
addEventListener('scroll',scroll,{passive:true});

/* ---- light that spills from the film on wide screens ---- */
const amb=$('amb'),ac=amb.getContext('2d');amb.width=48;amb.height=27;function spill(){if(!wide)return;const s=B.contains('nofilm')?$('last'):v.readyState>1&&!B.contains('wait')?v:$('first'),w=s.videoWidth||s.naturalWidth,h=s.videoHeight||s.naturalHeight;if(!w)return;for(const d of[1,-1]){ac.save();ac.translate(24,0);ac.scale(d,1);ac.drawImage(s,d>0?w*.76:0,h*.14,w*.24,h*.74,0,0,24,27);ac.restore()}}
setInterval(()=>{if(!document.hidden&&(B.contains('play')||B.contains('wait')))spill()},90);

/* ---- the film ---- */
let url='',got=0,ctl=null,stage='wait',watch=0;const con=navigator.connection||{},slow=con.saveData||/2g|3g/.test(con.effectiveType||'')||con.downlink<2.5;
async function fetchFilm(src){ctl?.abort();const c=ctl=new AbortController;got=0;try{const r=await fetch(src,{signal:c.signal});if(!r.ok)throw 0;const all=+r.headers.get('content-length')||SMALL,rd=r.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;got=n/all;if(stage==='ready')$('hint').textContent=`The lotus is waking, ${Math.min(99,Math.round(got*100))}%`}
  url=URL.createObjectURL(new Blob(ch,{type:'video/mp4'}));got=1;v.src=url;v.load();if(stage==='ready')play();return}catch(e){if(c!==ctl)return;if(src!==FILM.light)return fetchFilm(FILM.light);got=-1;if(stage==='ready')finish(true)}}
/* a touch lets the browser play sound; when the film is still on its way, it starts as soon as it arrives */
function begin(){if(stage!=='wait')return;if(!calm)for(let i=0;i<70;i++){const a=rnd(0,6.3),r=rnd(20,150);spark(W/2+Math.cos(a)*30*D,H*.55+Math.sin(a)*30*D,Math.cos(a)*r,Math.sin(a)*r-40,rnd(5,14),rnd(.8,2.2))}
 if(calm||got<0)return finish(true);stage='ready';if(url)return play();$('hint').textContent='The lotus is waking';const was=got,t=setTimeout(()=>{if(stage!=='ready'||url)return;const left=(1-got)/Math.max(.001,(got-was)/4);if(left>7&&!slow)fetchFilm(FILM.light);setTimeout(()=>{if(stage==='ready')finish(true)},24000)},4000)}
function play(){stage='play';v.muted=!I.sound;const run=()=>v.play().then(()=>{B.remove('wait');B.add('play');sound();let at=-1,still=0;watch=setInterval(()=>{if(stage!=='play')return;if(v.currentTime===at&&!document.hidden){if(++still>16)finish(true)}else still=0;at=v.currentTime;clock()},250)});run().catch(()=>{v.muted=true;run().catch(()=>finish(true))})}
function clock(){if(v.currentTime>=FILM.sky)B.add('sky');if(v.currentTime>=FILM.names&&write<0){write=0;reveal()}}
v.ontimeupdate=()=>{if(stage==='play')clock()};v.onended=()=>finish(false);v.onerror=()=>{if(stage==='play')finish(true)};
document.addEventListener('visibilitychange',()=>{if(stage==='play')document.hidden?v.pause():v.play().catch(()=>{})});
function reveal(){setTimeout(()=>{if(write>=0){B.remove('play');B.add('shown')}},calm?0:3600)}
function finish(still){if(stage==='done')return;stage='done';clearInterval(watch);ctl&&got<1&&ctl.abort();B.remove('wait');B.add('sky');if(still){B.add('nofilm');v.pause();spill()}if(write<0){write=calm?9:0;reveal()}if(calm)draw()}
const sound=()=>{$('snd').textContent=v.muted?'Sound on':'Sound off'};$('snd').onclick=()=>{v.muted=!v.muted;sound()};
$('ask').onclick=begin;$('skip').onclick=()=>finish(true);
const again=$('again').onclick=()=>{scrollTo({top:0,behavior:'instant'});B.remove('shown','sky','nofilm','play');B.add('wait');write=-1;sparks=[];flowers=[];stage='wait';$('hint').textContent='Touch the lotus';clearInterval(watch);v.pause();if(url)v.currentTime=0;else if(got<=0||ctl?.signal.aborted)fetchFilm(slow?FILM.light:FILM.main);spill();if(calm)draw();if(!B.contains('embed'))$('ask').focus({preventScroll:true})};
$('try').onclick=()=>{$('f').hidden=false;$('try').hidden=true;$('a').value=I.bride;$('b').value=I.groom;$('a').focus();$('a').select()};
$('f').onsubmit=e=>{e.preventDefault();I.bride=$('a').value.trim()||'Ananya';I.groom=$('b').value.trim()||'Rohan';document.activeElement.blur();$('f').hidden=true;$('try').hidden=false;lettering();scrollTo({top:0,behavior:calm?'instant':'smooth'});const t=setInterval(()=>{if(scrollY<30){clearInterval(t);write=calm?9:0;if(calm)draw()}},80)};
let rz=0,rw=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==rw||wide!==(innerWidth>=innerHeight)||Math.abs(cv.clientHeight*D-H)>2){rw=innerWidth;size();spill()}},200)});
history.scrollRestoration='manual';scrollTo(0,0);rw=innerWidth;size();$('first').decode?.().then(spill,()=>{});
Promise.all([document.fonts.load('60px "Great Vibes"'),document.fonts.load('20px Marcellus')]).then(lettering,()=>{});
if(!calm){raf=requestAnimationFrame(tick);fetchFilm(slow?FILM.light:FILM.main)}
/* inside the design page: it sends the words and choices ({grand:…}) and which part to show (go) */
if(parent!==window&&!INV){B.add('embed');const now_=()=>{B.add('fast');if(stage!=='done')finish(true);B.remove('play');B.add('shown','nofilm');write=9;spill()};
 addEventListener('message',e=>{if(e.source!==parent||!e.data||typeof e.data!=='object')return;const{grand,go}=e.data;if(grand){const f=grand.font!==I.font;I={...I,...grand};fill();lettering();if(f)document.fonts.load('60px '+I.font).then(()=>{lettering();if(calm)draw()},()=>{});scroll();if(!I.sound){v.muted=true;sound()}if(calm)draw()}
  if(go==='start'||go==='guest'){B.remove('fast');if(go==='guest'||stage!=='wait')again()}else if(go){now_();requestAnimationFrame(()=>{const i=EVENTS.findIndex(x=>x.pic===go),el=i>=0?secs[i]:go==='event'?secs[0]:go==='blessing'?$('blessing'):null;let y=el?el.getBoundingClientRect().top+scrollY:0;if(el&&i+1||go==='event')y+=wide?0:el.offsetHeight-innerHeight;scrollTo({top:y,behavior:'instant'});scroll()})}});
 parent.postMessage({grandReady:1},'*')}
/* the reply card, between the last celebration and the goodbye */
if(INV&&INV.replies!==false){const say=LIVE.say('en'),old=LIVE.saved.reply,ans={};for(const e of EVENTS)if(old?.reply?.[e.pic]!==undefined)ans[e.pic]=Math.min(old.reply[e.pic],guest.seats);
 const s=document.createElement('section');s.id='reply';$('end').before(s);let sent=!!old&&EVENTS.every(e=>ans[e.pic]!==undefined),keep={name:old?.name||'',food:old?.food||'',wish:old?.wish||''};
 const grab=()=>{for(const k in keep){const i=s.querySelector(`[name=${k}]`);if(i)keep[k]=i.value}};
 const paint=focus=>{s.innerHTML=sent?`<div class="say card"><h2>Thank you</h2><p>${esc(say.got)}</p><ul>${EVENTS.map(e=>`<li><b>${esc(e.name)}</b> ${ans[e.pic]?ans[e.pic]+(ans[e.pic]>1?' guests':' guest'):'Unable to come'}</li>`).join('')}</ul><button class="b" type="button" data-edit>Change our reply</button></div>`
  :`<div class="say card"><h2>Will you join us?</h2><p>${esc(I.by||'')}</p><form id="rsvp" novalidate>${INV.guest?'':`<label>Your name<input name="name" maxlength="60" autocomplete="name" value="${esc(keep.name)}"></label>`}${EVENTS.map(e=>{const n=ans[e.pic];return `<fieldset><legend>${esc(e.name)}</legend><span class="yn"><button type="button" data-y="${esc(e.pic)}" aria-pressed="${n>0}">Yes</button><button type="button" data-n="${esc(e.pic)}" aria-pressed="${n===0}">No, sorry</button></span>${n>0&&guest.seats>1?`<label class="num">Guests coming<select data-c="${esc(e.pic)}">${Array.from({length:guest.seats},(_,i)=>`<option${i+1===n?' selected':''}>${i+1}</option>`).join('')}</select></label>`:''}</fieldset>`}).join('')}<label>Food needs or allergies (optional)<input name="food" maxlength="300" value="${esc(keep.food)}"></label><label>A blessing for the couple (optional)<textarea name="wish" rows="3" maxlength="1000">${esc(keep.wish)}</textarea></label><p role="alert" class="err"></p><button class="send">Send our reply</button>${say.demo?`<p>${esc(say.demo)}</p>`:''}</form></div>`;if(focus)s.querySelector(focus)?.focus({preventScroll:true})};
 paint();
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.y||d.n){grab();ans[d.y||d.n]=d.y?ans[d.y]||guest.seats:0;paint(d.y?`[data-y="${d.y}"]`:`[data-n="${d.n}"]`)}else if('edit' in d){sent=false;paint('[data-y]')}};
 s.onchange=e=>{if(e.target.dataset.c)ans[e.target.dataset.c]=+e.target.value};
 s.onsubmit=async e=>{e.preventDefault();grab();const err=s.querySelector('.err'),b=s.querySelector('.send');if(b.disabled)return;if(!INV.guest&&!keep.name.trim()){err.textContent=say.noName;s.querySelector('[name=name]').focus();return}if(EVENTS.some(x=>ans[x.pic]===undefined)){err.textContent='Please choose yes or no for each event.';return}
  b.disabled=true;b.textContent=say.busy;const r={reply:{...ans},...keep};try{await LIVE.call('reply',r);if(!INV.preview)LIVE.remember({reply:r});sent=true;paint();if(!calm)for(let i=0;i<60;i++)spark(rnd(0,W),H*rnd(.5,1),rnd(-20,20),rnd(-90,-30),rnd(5,14),rnd(1.4,3.4));s.scrollIntoView({behavior:calm?'instant':'smooth'})}catch(x){b.disabled=false;b.textContent='Send our reply';err.textContent=x.code==='closed'?say.closed:say.fail}}}
if(INV){$('try').hidden=true;if(INV.preview)document.body.insertAdjacentHTML('beforeend','<p id="pv">Preview. Only you can see this.</p>')}
window.__g={v,state:()=>[stage,got,write,v.currentTime,document.body.className]}
}
