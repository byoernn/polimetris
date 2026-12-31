// Oberfläche von Polimetris: Partie, Zeichnen, Ton, Eingabe, Ansichten, Erfolge, Labor. Aufbau: docs/architektur.md, Kapitel 5.
(async()=>{
const $=id=>document.getElementById(id);

/* ---------- Sprachen ---------- */
// Version nach Semantic Versioning. tests/betrieb.js prüft, dass version.txt, sw.js, index.html und CHANGELOG.md dieselbe nennen.
const APP_VERSION='1.24.3';
// Der Zusatz ?v= umgeht alte Dateien im Cache, wenn sich nur ein Teil des Spiels schon aktualisiert hat.
// Texte für Spielende stehen in den Sprachkatalogen i18n/de.json und i18n/en.json.
const LANGS=['de','en'],I18N={};
try{await Promise.all(LANGS.map(l=>fetch('i18n/'+l+'.json?v='+APP_VERSION,{signal:AbortSignal.timeout?.(15000)}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{I18N[l]=j})))}
catch(e){$('ovt').textContent='Polimetris';$('ovs').textContent=$('hs').textContent='i18n/*.json: '+e.message;$('hplay').textContent='↻';$('hplay').onclick=()=>location.reload();return}
const store={get(k,d){try{const v=localStorage.getItem('polimetris.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('polimetris.'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('polimetris.'+k)}catch(e){}}};
const nav=(navigator.language||'').slice(0,2).toLowerCase();
let lang=store.get('lang',null);if(!LANGS.includes(lang))lang=I18N[nav]?nav:'de';
const t=(k,p={})=>String(I18N[lang][k]??I18N.de[k]??k).replace(/\{(\w+)\}/g,(_,x)=>p[x]??'');
const fmt=v=>Number(v).toLocaleString(t('locale'));
const nm=(n,plural)=>{const s=I18N[lang].names[n]||n+'-omino';return plural?s+I18N[lang].pl:s};
// Name des gewählten Steinsatzes. Eine Mischung nennt alle Größen.
const setNm=pl=>cfg.lo<cfg.n?Array.from({length:cfg.n-cfg.lo+1},(_,i)=>nm(cfg.lo+i,true)).join(' '+t('and')+' '):nm(cfg.n,pl);
function applyStatic(){document.documentElement.lang=lang;$('lang').value=lang;
 for(const e of document.querySelectorAll('[data-i]'))e.textContent=t(e.dataset.i);
 for(const e of document.querySelectorAll('[data-ih]'))e.innerHTML=t(e.dataset.ih);
 for(const e of document.querySelectorAll('[data-ia]'))e.setAttribute('aria-label',t(e.dataset.ia));
 for(const b of document.querySelectorAll('.ed button')){const i=+b.dataset.cell;b.setAttribute('aria-label',t('cell',{x:i%6+1,y:((i/6)|0)+1}))}}

/* ---------- Bausteine aus truegames-core ---------- */
// Fehlt ein Modul, läuft das Spiel ohne diesen Teil.
const core=f=>import('./vendor/truegames-core/src/client/'+f).catch(()=>({}));
const[{createNavigation},{saveFile,openFile},{createDiag}]=await Promise.all(['navigation.js','files.js','diag.js'].map(core));

/* ---------- Diagnose (truegames-core, docs/architektur.md Kapitel 8) ----------
   Standardmäßig aus. Auf dem eigenen Worker sendet das Spiel alle 10 s an /api/v1/diag. Sonst gibt es nur den Datei-Export und, in der TrueGames-App, window.TrueGames. */
// Nur der eigene Cloudflare Worker hat die Route /api/v1/diag. Auf GitHub Pages gibt es nur Datei und App.
const DIAG_URL=/\.workers\.dev$/.test(location.hostname)?'/api/v1/diag':null;
let diag=null;
try{diag=createDiag({service:'polimetris',version:APP_VERSION,endpoint:DIAG_URL,lang})}catch(e){diag=null}
const dlog=(lv,ev,body)=>{diag&&diag.active&&diag.log(lv,ev,body)};
const dmetric=(name,v,unit)=>{diag&&diag.active&&diag.metric(name,Math.round(v*10)/10,unit)};
function diagUi(){const on=!!(diag&&diag.active);$('diagbar').hidden=!on;document.body.classList.toggle('diag',on);
 // Die Lauf-ID wird nie abgeschnitten, nur der Text davor.
 if(on){const[a,b]=t('diagOn',{run:'\u0000'}).split('\u0000'),e=$('diagt');e.textContent='';const l=document.createElement('span'),r=document.createElement('b');l.textContent=a;r.textContent=diag.run+(b||'');e.append(l,r)}const c=$('diagc');if(c){c.checked=on;c.disabled=!diag}}
function diagStart(){if(!diag)return;diag.start();dlog('INFO','game.config',`n=${sid()} ${cfg.mode} ${cfg.W}x${cfg.H}`);diagUi()}
function diagStop(){if(!diag)return;diag.stop();diagUi()}

/* ---------- Engine (engine.js) ---------- */
const EN=window.PolyEngine;
const{D4,norm,dims,rot,refl,rots,all8,hash,canon,mtx,gen,blank,fits,turn,grounded,cellsOf,search,plan,analyze,defW,defH}=EN;
let P=[],stat={};
function build(n,mode,lo){const r=EN.build(n,mode,lo);P=r.P;stat=r.stat}

/* ---------- Spiel ---------- */
// Der Steinsatz enthält alle Größen von lo bis n. lo < n ist eine Mischung. MIX nennt die Mischungen der Startseite.
const MIX=[[4,5]],cfg={n:4,lo:4,mode:'einseitig',W:10,H:20,auto:true,narrow:false},opt={hint:true,hintBy:false,pilot:false,fair:true,snd:true,style:'glas'};
const sid=()=>EN.setId(cfg.n,cfg.lo);
let G=null,ok=false;
// Automatische Feldgröße, für jede Größe n nach derselben Formel. Schmal heißt Breite n + 1.
const autoField=()=>{cfg.W=cfg.narrow?cfg.n+1:defW(cfg.n);cfg.H=defH(cfg.n)};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rand()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function pull(){if(!G.bag.length)G.bag=shuffle([...P.keys()]);return G.bag.shift()}
/* ---------- Tagespartie ----------
   Jeden Tag DAYN Steine in einer festen Folge, für alle gleich. DAYS nennt je Wochentag (ab Sonntag) lo, n und schmal.
   Die Regeln sind dieselben wie sonst. day ist das Datum der offenen Tagespartie, base merkt sich so lange die eigene Auswahl. */
const DAYN=50,DAYS=[[8,8,1],[4,4,0],[5,5,0],[6,6,1],[4,5,0],[7,7,1],[4,4,1]];
let day=null,base=null;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,today=()=>iso(new Date());
const dayDate=(d,add=0)=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x+add)};
const dayCfg=d=>{const[lo,n,nar]=DAYS[dayDate(d).getDay()];return{lo,n,narrow:!!nar}};
const daySeed=d=>{let h=2166136261;for(const c of 'polimetris '+d)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// Zufall der Partie: fest je Datum (mulberry32, Stand in G.rs), sonst Math.random
function rand(){if(!G.day)return Math.random();G.rs=(G.rs+0x6D2B79F5)>>>0;let t=G.rs;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function enterDay(){if(view!=='home'||day)return;day=today();base={...cfg};Object.assign(cfg,dayCfg(day),{mode:'einseitig',auto:true});autoField();opt.pilot=false;setup(null,go)}
function leaveDay(){day=null;Object.assign(cfg,base);base=null;setup()}
// Ohne eigene Wahl ist der Hinweis nur in den ersten HINTN Partien an.
const HINTN=3;
function autoHint(){if(!opt.hintBy)opt.hint=PG.st.games<HINTN;$('hint').checked=opt.hint}
function newGame(){autoHint();fx.parts=[];fx.pops=[];fx.dust=[];fx.pend=0;fx.trail=null;G={n:cfg.n,lo:cfg.lo,mode:cfg.mode,day,rs:day?daySeed(day):0,combo:-1,W:cfg.W,H:cfg.H,top:-(cfg.n+2),B:blank(cfg.W,cfg.H),I:blank(cfg.W,cfg.H),bag:[],q:[],hold:null,canHold:true,score:0,lines:0,level:1,pieces:0,swaps:0,acc:0,lock:0,resets:0,over:false,paused:true,plan:null,pi:1,pacc:0};
 for(let i=0;i<3;i++)G.q.push(pull());spawn();ui();fit()}
/* Partie sichern (docs/architektur.md Kapitel 8, „Partie sichern“). Es gibt einen Platz für die eigene Partie (polimetris.game)
   und einen für die Tagespartie (polimetris.daily).
   Nur eine gestartete Partie überschreibt ihn. sig erkennt, ob die Steinnummern noch zum Steinsatz passen. */
const slot=d=>d?'daily':'game',SAVED=['rs','combo','W','H','B','I','bag','q','hold','canHold','score','lines','level','pieces','swaps','lock','resets','low','cur'];
const setSig=()=>{let h=0;for(const c of P.map(p=>p.key).join())h=(h*31+c.charCodeAt(0))|0;return P.length+':'+h};
// Zwei Fenster teilen sich einen Speicher (Muster aus Letzter Befehl). SEEN: Text der Partie, den dieses Fenster zuletzt gelesen oder geschrieben hat.
// Hat ein anderes Fenster weitergespielt, gilt dessen Stand: Das Spiel lädt neu und bietet ihn an, samt seinem Steinsatz. Gelöscht heißt: hier weiterspielen.
const SEEN={},rawGame=d=>{try{return localStorage.getItem('polimetris.'+slot(d))}catch(e){return null}};let gone=false;
function foreign(){if(!G)return false;const r=rawGame(G.day),s=slot(G.day);if(r===null)SEEN[s]=null;return r!==SEEN[s]}
function other(){if(gone||document.hidden)return;gone=true;G.paused=true;try{sessionStorage.setItem('polimetris.other','1')}catch(e){}location.reload()}
const follow=()=>{if(!gone&&G&&!G.over&&foreign())other()};
function saveGame(){if(!G||G.over||gone)return;if(foreign())return other();const g={v:1,day:G.day,n:G.n,lo:G.lo,mode:G.mode,sig:setSig(),hintUsed:!!G.hintUsed,pilotUsed:!!G.pilotUsed,clr:G.clr?{rows:G.clr.rows,over:G.clr.over}:null};
 for(const k of SAVED)g[k]=G[k];store.set(slot(G.day),g);SEEN[slot(G.day)]=rawGame(G.day)}
// Liefert die gesicherte Partie, wenn sie zu Größe, Steinsatz und Feld passt und in sich stimmt. Sonst null.
function savedGame(){SEEN[slot(day)]=rawGame(day);const g=store.get(slot(day),null),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,N=P.length,pc=v=>int(v,0,N-1),big=1e12;
 try{if(!g||g.v!==1||g.n!==cfg.n||(g.lo??g.n)!==cfg.lo||g.mode!==cfg.mode||g.W!==cfg.W||g.H!==cfg.H||g.sig!==setSig()||(g.day??null)!==day||(day&&!int(g.rs,0,2**32-1)))return null;
  if(g.B.length!==g.H||!g.B.every(r=>r.length===g.W&&r.every(v=>int(v,0,N))))return null;
  if(g.q.length!==3||!g.q.every(pc)||!g.bag.every(pc)||!(g.hold===null||pc(g.hold)))return null;
  if(!['score','lines','pieces','swaps','lock','resets'].every(k=>Number.isFinite(g[k])&&g[k]>=0&&g[k]<big)||!int(g.level,1,big)||!int(g.combo,-1,big))return null;
  if(g.clr)return g.clr.rows.length&&g.clr.rows.every(y=>int(y,0,g.H-1)&&g.B[y].every(v=>v))?g:null;
  const c=g.cur;return pc(c.p)&&P[c.p].o[c.o]&&int(c.x,-g.W,g.W)&&int(c.y,-g.H,g.H)&&fits({W:g.W,H:g.H,top:-(g.n+2),B:g.B},c)?g:null}catch(e){return null}}
// Ersetzt die neue, noch nicht gestartete Partie durch die gesicherte. Eine laufende Abräum-Phase beginnt von vorn.
function loadGame(g){for(const k of SAVED)G[k]=g[k];if(!(Array.isArray(g.I)&&g.I.length===g.H&&g.I.every(r=>Array.isArray(r)&&r.length===g.W&&r.every(Number.isInteger))))G.I=label(G.B);G.hintUsed=!!g.hintUsed;G.pilotUsed=!!g.pilotUsed;
 if(g.clr){G.cur=null;G.plan=null;G.clr={rows:g.clr.rows,t:0,over:!!g.clr.over}}else{if(!Number.isInteger(G.low))G.low=bottom(G.cur);replan()}fit();ui()}
const spawnAt=p=>EN.spawnAt(G,p),bottom=s=>Math.max(...cellsOf(s).map(c=>c[1]));
const viable=p=>{const s=spawnAt(p);return fits(G,s)&&search(G,s).locks.some(l=>cellsOf(l).every(c=>c[1]>=0))};
function spawn(p){
 if(p==null){p=G.q.shift();G.q.push(pull())}
 if((opt.fair||G.day)&&!viable(p)){const pool=[...G.q,...G.bag.slice(0,20)],i=pool.findIndex(viable);
  if(i>=0){const alt=pool[i];if(i<G.q.length)G.q[i]=p;else G.bag[i-G.q.length]=p;p=alt;G.swaps++}}
 const s=spawnAt(p);G.cur=s;G.canHold=true;G.lock=0;G.resets=0;G.low=bottom(s);
 if(!fits(G,s))return end();
 replan();if(!G.paused)saveGame()}
function replan(){if(!G.cur){G.plan=null;return}if(opt.hint&&!G.paused)G.hintUsed=true;const t0=performance.now();G.plan=(opt.hint||opt.pilot)&&!G.over?plan(G,G.cur):null;
 if(G.plan){const d=performance.now()-t0;G.thinkN=(G.thinkN|0)+1;G.thinkSum=(G.thinkSum||0)+d;G.thinkMax=Math.max(G.thinkMax||0,d)}G.pi=1;info()}
// Volle Reihen zählen sofort. Danach bleiben sie CLR ms sichtbar (Blitz, Funken, Nachrutschen), bevor sie das Feld verlassen.
/* ---------- Ton ----------
   Alle Klänge entstehen per Web Audio API: keine Audiodateien, offline nutzbar. Pentatonische Töne, damit alles zusammenpasst. */
const snd=(()=>{let ac=null,out=null,lastTink=0;const on=()=>opt.snd&&ac&&ac.state==='running',busy=()=>!on()||opt.pilot;
 const PENTA=[0,2,4,7,9],note=i=>440*2**((PENTA[((i%5)+5)%5]+12*Math.floor(i/5)-9)/12);
 function init(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  ac=new A();out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.55;out.connect(g);g.connect(ac.destination)}
 function tone(f,d,{type='sine',v=.2,to=0,at=0,a=.004}={}){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.02)}
 function noise(d,{v=.15,f=1200,q=.8,to=0,at=0}={}){const t=ac.currentTime+at,n=Math.ceil(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);
  for(let i=0;i<n;i++)c[i]=Math.random()*2-1;const src=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();src.buffer=b;bp.type='bandpass';bp.frequency.setValueAtTime(f,t);
  if(to)bp.frequency.exponentialRampToValueAtTime(to,t+d);bp.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(bp);bp.connect(g);g.connect(out);src.start(t)}
 ['pointerdown','keydown','touchend'].forEach(e=>addEventListener(e,()=>opt.snd&&init(),{passive:true}));
 return{init,
  move(){!busy()&&tone(1500,.025,{type:'triangle',v:.05})},
  rot(){if(busy())return;tone(620,.05,{type:'triangle',v:.08,to:930})},
  hold(){if(!on())return;tone(520,.08,{type:'triangle',v:.09,to:390});tone(780,.08,{type:'sine',v:.05,at:.05,to:585})},
  land(){if(busy())return;tone(150,.09,{v:.22,to:70});noise(.04,{v:.06,f:900})},
  drop(d){if(!on())return;noise(.11,{v:.1,f:2400,to:500,q:1.2});tone(130,.13,{v:.3,to:55,at:.05});noise(.05,{v:.08,f:700,at:.05})},
  // Aufsteigende Tonfolge: eine Note pro gelöschter Reihe plus eine. Jede Kombo-Stufe setzt alles einen Ton höher.
  clear(k,combo){if(!on())return;const base=5+Math.max(0,combo);for(let i=0;i<=k;i++){const f=note(base+i*1);
    tone(f,.22,{type:'triangle',v:.13,at:i*.045});tone(f*2,.16,{v:.05,at:i*.045+.01})}
   if(k>=4){const f=note(base+k+1);[1,1.25,1.5].forEach((m,j)=>tone(f*m,.5,{type:'sine',v:.07,at:(k+1)*.045+j*.01}))}
   // Bruchklang je Material, gleichzeitig mit dem Zerspringen
   if(opt.style==='glas'){noise(.18,{v:.11,f:5200,q:.7,at:.12});for(let i=0;i<5+3*k;i++)tone(2400+Math.random()*4200,.06+Math.random()*.14,{v:.03,at:.12+Math.random()*.32})}
   else if(opt.style==='holz'){noise(.09,{v:.2,f:1100,q:1.4,at:.12});for(let i=0;i<3+2*k;i++){const at=.12+Math.random()*.2;tone(260+Math.random()*260,.05,{type:'triangle',v:.09,to:120,at});noise(.03,{v:.07,f:1800,at})}}
   else noise(.25,{v:.04,f:6000,q:.5,at:.12})},
  tink(){if(!on())return;const n=performance.now();if(n-lastTink<45)return;lastTink=n;tone(note(15+Math.floor(Math.random()*5)),.09,{v:.035})},
  level(){if(!on())return;[0,2,4,5].forEach((s,i)=>tone(note(10+s),.18,{type:'square',v:.035,at:i*.08}));tone(note(15),.4,{type:'triangle',v:.1,at:.32})},
  over(){if(!on())return;[4,3,2,0].forEach((s,i)=>tone(note(5+s),.3,{type:'triangle',v:.1,at:i*.16}));tone(note(0)/2,.8,{v:.12,at:.64})}}})();
function sndLabel(){const b=$('snd');b.textContent=opt.snd?'🔊':'🔇';b.setAttribute('aria-label',t(opt.snd?'sndOff':'sndOn'));b.setAttribute('aria-pressed',opt.snd?'true':'false')}
// HOLD: Die vollen Reihen bleiben erst unverändert sichtbar, damit man sie voll sieht. Danach lösen sie sich auf.
const calm=matchMedia('(prefers-reduced-motion: reduce)'),HOLD=()=>calm.matches?100:120,CLR=()=>HOLD()+(calm.matches?140:340);
function lock(){const s=G.cur;let over=false;for(const[x,y]of cellsOf(s)){if(y<0)over=true;else{G.B[y][x]=s.p+1;G.I[y][x]=G.pieces+1}}
 const rows=[];G.B.forEach((r,y)=>{if(r.every(v=>v))rows.push(y)});const k=rows.length;
 G.pieces++;const cap=!!G.day&&G.pieces>=DAYN;
 // Kombo nach Tetris-Richtlinie: Jeder weitere Stein in Folge, der Reihen löscht, bringt 50 × Kombo × Level.
 if(k){const lv=G.level;G.combo++;const cb=50*G.combo*lv,pts=100*k*k*lv+cb;G.lines+=k;G.score+=pts;G.level=1+Math.floor(G.lines/10);
  G.cur=null;G.plan=null;G.clr={rows,t:0,over:over||cap};fx.burst(rows,G.B);fx.pop(k,pts,G.level>lv?G.level:0,rows,G.combo);
  snd.clear(k,G.combo);if(G.level>lv)setTimeout(()=>snd.level(),HOLD()+260);
  navigator.vibrate?.(k>=4?[25,40,45]:k>1?[20,30,25]:20);progLock(k);saveGame();ui();return}
 G.combo=-1;if(!G.dropped)snd.land();G.dropped=false;progLock(0);if(over||cap)return end();spawn();ui()}
function clearDone(){const c=G.clr;G.clr=null;const rm=new Set(c.rows),cut=A=>{const k=A.filter((r,y)=>!rm.has(y));while(k.length<G.H)k.unshift(Array(G.W).fill(0));return k};
 G.B=cut(G.B);G.I=cut(G.I);if(c.over)return end();spawn();ui()}
/* Effekte: Funken und Schriftzug in Feldzellen, über das Feld gezeichnet. */
const fxc=$('fxc'),fg=fxc.getContext('2d');
// Ziel des Staubs: die sichtbare Punktzahl (oben im Vollbild und auf dem Handy, sonst in der Seitenleiste).
const scoreEl=()=>[$('msc'),$('sc')].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight})||$('sc');
// Bruchstücke mit gleicher Farbe und ähnlicher Deckkraft kommen in einen Pfad. Das spart die meiste Zeichenzeit.
function drawShards(g,parts,s){const M=new Map();for(const p of parts){if(!p.pts)continue;const crack=p.l<0,a=crack?Math.min(1,1+p.l/HOLD())*.9:Math.max(0,1-(p.l/p.L)**2),q=Math.round(a*8);if(!q)continue;
  const k=(crack?'':p.c)+q;let e=M.get(k);if(!e)M.set(k,e={d:new Path2D(),a:q/8,c:crack?null:p.c});const u=Math.cos(p.a)*s,v=Math.sin(p.a)*s,x=p.x*s,y=p.y*s;
  p.pts.forEach(([a,b],i)=>e.d[i?'lineTo':'moveTo'](x+a*u-b*v,y+a*v+b*u));e.d.closePath()}
 g.strokeStyle=STY.edge;g.lineWidth=Math.max(.6,s*.045);for(const{d,a,c}of M.values()){g.globalAlpha=a;if(c){g.fillStyle=c;g.fill(d)}g.stroke(d)}g.globalAlpha=1}
const fx={parts:[],pops:[],dust:[],pend:0,trail:null,shake:0,avg:16,
 // Sofort-Fall: helle Spur über jeder Spalte des Steins, kurzer Stoß, kurze Vibration
 fall(s,d){navigator.vibrate?.(10);if(calm.matches||!d)return;const m=new Map();for(const[x,y]of cellsOf(s))m.set(x,Math.min(y,m.get(x)??1e9));this.trail={m,d,t:0};this.shake=110},
 trailDraw(g){const q=this.trail;if(!q)return;const a=1-q.t/200;for(const[x,y]of q.m){const y0=(y-q.d)*cs,y1=y*cs,l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,'#fff0');l.addColorStop(1,'#ffffff');g.globalAlpha=.32*a;g.fillStyle=l;g.fillRect(x*cs+cs*.12,y0,cs*.76,y1-y0)}g.globalAlpha=1},
 party(W,H){if(calm.matches)return;for(let i=0;i<70;i++){const c=STY.color(i,P[i%P.length]);this.parts.push({x:W/2,y:H*.4,vx:(Math.random()-.5)*W*1.4,vy:-Math.random()*13-2,l:-Math.random()*200,L:900+Math.random()*500,c:c.b})}},
 burst(rows,B){if(calm.matches)return;const W=B[0].length,few=rows.length*W>60||this.avg>26;for(const y of rows)for(let x=0;x<W;x++){const p=B[y][x]-1,c=STY.color(p,P[p]);
  // Bruchstücke liegen zuerst genau auf der Zelle und zeigen die Risse. Danach fliegen sie vom Bruchpunkt weg.
  if(STY.shards){for(const q of STY.shards(Math.random,few)){const mx=q.reduce((a,v)=>a+v[0],0)/q.length,my=q.reduce((a,v)=>a+v[1],0)/q.length;
    this.parts.push({x:x+mx,y:y+my,pts:q.map(v=>[v[0]-mx,v[1]-my]),a:0,va:(Math.random()-.5)*14,vx:(mx-.5)*9+(Math.random()-.5)*3+(x-W/2)/W*4,vy:(my-.5)*7-Math.random()*4-1,l:-HOLD(),L:480+Math.random()*320,c:c.b})}continue}
  for(let i=0;i<3;i++)this.parts.push({x:x+.5,y:y+.5,vx:(Math.random()-.5)*7+(x-W/2)/W*4,vy:-Math.random()*6-1.5,l:-HOLD(),L:380+Math.random()*320,c:i?c.l:'#fff'})}},
 pop(k,pts,lvUp,rows,combo){const y=rows.reduce((a,b)=>a+b,0)/rows.length+.5;
  this.pops.push({t:-HOLD(),y:Math.min(y,G.H-3),big:t('clr'+Math.min(k,8)),small:'+'+fmt(pts),k,lv:[combo>0?t('combo',{n:combo}):'',lvUp?t('lvUp',{n:lvUp}):''].filter(Boolean).join(' · ')});
  this.collect(rows,pts)},
 // XP-Staub: Je gelöschter Zelle fliegt ein Staubkorn zur Punktzahl. Die Anzeige steigt, wenn es ankommt.
 collect(rows,pts){if(calm.matches)return;const r=cv.getBoundingClientRect(),W=G.W,cells=[];
  for(const y of rows)for(let x=0;x<W;x++)cells.push([x,y,STY.color(G.B[y][x]-1,P[G.B[y][x]-1])]);
  const step=Math.max(1,Math.ceil(cells.length/(this.avg>26?30:70))),use=cells.filter((_,i)=>i%step===0);let left=pts;
  use.forEach(([x,y,c],i)=>{const v=i===use.length-1?left:Math.floor(pts/use.length);left-=v;
   const sx=r.left+(x+.5)*cs,sy=r.top+(y+.5)*cs,a=Math.random()*Math.PI*2,sp=30+Math.random()*50;
   this.dust.push({sx,sy,bx:sx+Math.cos(a)*sp,by:sy+Math.sin(a)*sp-30,t:-(HOLD()+80+Math.random()*80),T:380+Math.random()*180+i*4,v,c:c.l})});
  this.pend+=pts;ui()},
 dustStep(dt){if(!this.dust.length)return this.dust.length;const tg=scoreEl().getBoundingClientRect(),tx=tg.left+tg.width/2,ty=tg.top+tg.height/2;let hit=0;
  this.dust=this.dust.filter(d=>{d.t+=dt;d.tx=tx;d.ty=ty;if(d.t>=d.T){this.pend-=d.v;hit++;return false}return true});
  if(hit){ui();snd.tink();const e=scoreEl();e.classList.remove('gain');void e.offsetWidth;e.classList.add('gain')}},
 dustDraw(){const dpr=devicePixelRatio||1,w=innerWidth,h=innerHeight;
  if(fxc.width!==Math.round(w*dpr)||fxc.height!==Math.round(h*dpr)){fxc.width=Math.round(w*dpr);fxc.height=Math.round(h*dpr)}
  fg.setTransform(dpr,0,0,dpr,0,0);fg.clearRect(0,0,w,h);if(!this.dust.length)return;
  fg.globalCompositeOperation='lighter';
  for(const d of this.dust){let x,y,s;
   if(d.t<0){const u=1+d.t/260,e=1-(1-Math.max(0,u))**2;x=d.sx+(d.bx-d.sx)*e;y=d.sy+(d.by-d.sy)*e;s=1}
   else{const u=d.t/d.T,e=u*u*u;x=d.bx+(d.tx-d.bx)*e;y=d.by+(d.ty-d.by)*e-Math.sin(u*Math.PI)*60;s=1-u*.5}
   const r=Math.max(2.5,cs*.16)*s,gr=fg.createRadialGradient(x,y,0,x,y,r*3);gr.addColorStop(0,'#fff');gr.addColorStop(.3,d.c);gr.addColorStop(1,'#0000');
   fg.fillStyle=gr;fg.beginPath();fg.arc(x,y,r*3,0,7);fg.fill()}
  fg.globalCompositeOperation='source-over'},
 step(dt){if(this.trail&&(this.trail.t+=dt)>200)this.trail=null;if(this.shake>0){this.shake-=dt;cv.style.transform=this.shake>0?`translateY(${(this.shake/40).toFixed(1)}px)`:''}
  this.parts=this.parts.filter(p=>(p.l+=dt)<p.L);for(const p of this.parts){if(p.l<0)continue;const s=dt/1000;p.vy+=14*s;p.x+=p.vx*s;p.y+=p.vy*s;if(p.pts)p.a+=p.va*s}
  this.pops=this.pops.filter(p=>(p.t+=dt)<900)},
 draw(g,W){drawShards(g,this.parts,cs);for(const p of this.parts){if(p.pts||p.l<0)continue;g.globalAlpha=Math.max(0,1-p.l/p.L);g.fillStyle=p.c;const r=Math.max(2,cs*.14)*(1-p.l/p.L*.6);g.fillRect(p.x*cs-r/2,p.y*cs-r/2,r,r)}g.globalAlpha=1;
  // Dezenter Schriftzug: klein, halb durchsichtig, eine Zeile. Absicht des Inhabers: Er soll das Spiel nicht überlagern. Größere Abräumer werden etwas kräftiger.
  for(const p of this.pops){if(p.t<0)continue;const D=900,peak=Math.min(.85,.5+.09*(p.k-1)),a=peak*(p.t<100?p.t/100:p.t>600?Math.max(0,(D-p.t)/300):1),
   Y=(p.y-.3-p.t/D*.9)*cs,X=W*cs/2,f=Math.max(11,Math.min(W*cs/10,cs*(.5+.07*p.k)))*(.92+.08*Math.min(1,p.t/200));
   g.save();g.globalAlpha=a;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(2,f*.12);g.strokeStyle='#0e0b09';
   g.font=`700 ${f}px "Chakra Petch",sans-serif`;const w1=g.measureText(p.big+' ').width;g.font=`600 ${f*.8}px "Chakra Petch",sans-serif`;const w2=g.measureText(p.small).width;
   let x=X-(w1+w2)/2;g.textAlign='left';
   g.font=`700 ${f}px "Chakra Petch",sans-serif`;g.strokeText(p.big,x,Y);g.fillStyle=p.k>=4?'#ffd23a':'#f3e6d6';g.fillText(p.big,x,Y);
   g.font=`600 ${f*.8}px "Chakra Petch",sans-serif`;g.strokeText(p.small,x+w1,Y);g.fillStyle='#ff8a5cd0';g.fillText(p.small,x+w1,Y);
   if(p.lv){g.textAlign='center';g.font=`600 ${f*.75}px "Chakra Petch",sans-serif`;g.strokeText(p.lv,X,Y+f*1.05);g.fillStyle='#7fe0ff';g.fillText(p.lv,X,Y+f*1.05)}
   g.restore()}}};
const OVER=700,bests=()=>{const b=store.get('best',null);return b&&typeof b==='object'?b:{}},bestKey=()=>`${sid()}-${cfg.mode}-${cfg.W}x${cfg.H}`;
function end(){G.over=true;releaseAll();if(!gone&&!foreign()){store.del(slot(G.day));SEEN[slot(G.day)]=null}G.plan=null;snd.over();
 if(G.thinkN){dmetric('ai.think',G.thinkSum/G.thinkN,'ms');dmetric('ai.think.max',G.thinkMax,'ms')}dlog('INFO','game.over',`n=${sid()} ${cfg.mode}`);
 const best=bests(),k=bestKey(),old=G.day?dayBest(G.day):best[k]|0,nb=G.score>old&&!G.pilotUsed;if(nb&&!G.day){best[k]=G.score;store.set('best',best)}
 progEnd();G.endInfo={s:G.score,l:G.lines,p:G.pieces,v:G.level,sw:G.swaps,b:Math.max(old,nb?G.score:0),nb,done:!!G.day&&G.pieces>=DAYN};
 // Erst wird das Feld dunkel, dann erscheint das Ergebnis.
 G.endT=0;if(nb||G.endInfo.done){fx.party(G.W,G.H);snd.level()}const g=G,show=()=>{if(G===g&&ov!=='over')showOv('over')};calm.matches?show():setTimeout(show,OVER+100);ui()}
function act(m){if(!G||G.over)return;if(m==='p'){G.paused?go():pause();return}if(G.paused||G.clr)return;
 const s=G.cur;let n=null;
 if(m==='drop'){let d=0;while(fits(G,{...G.cur,y:G.cur.y+1})){G.cur={...G.cur,y:G.cur.y+1};d++}G.score+=2*d;snd.drop(d);fx.fall(G.cur,d);G.dropped=true;return lock()}
 if(m==='hold'){if(!G.canHold)return;const h=G.hold;G.hold=s.p;spawn(h);G.canHold=false;saveGame();snd.hold();return ui()}
 if(m==='l')n={...s,x:s.x-1};else if(m==='r')n={...s,x:s.x+1};else if(m==='d')n={...s,y:s.y+1};else n=turn(G,s,m==='cw'?1:m==='ccw'?-1:0);
 if(!n||!fits(G,n))return;G.cur=n;if(m==='l'||m==='r')snd.move();else if(m!=='d')snd.rot();if(m==='d'){G.score++;G.acc=0;ui()}settle(s);replan()}
// Landeverzögerung: Eine neue tiefste Zeile setzt Wartezeit und Zähler zurück. Sonst zählt nur ein Zug mit Bodenkontakt, höchstens 15 Mal.
function settle(prev){const y=bottom(G.cur);if(y>G.low){G.low=y;G.lock=0;G.resets=0}else if(G.resets<15&&(grounded(G,prev)||grounded(G,G.cur))){G.lock=0;G.resets++}}

/* ---------- Zeichnen ---------- */
const cv=$('cv'),cx=cv.getContext('2d');let cs=24;
const coarse=matchMedia('(pointer:coarse)');
/* Design (styles.js): STY zeichnet Steine, Schacht und Hintergrund. Beides ändert sich mit dem Level (mood 0 bis 1). */
const {STYLES,shape}=PolyStyles;let STY=STYLES.glas;
const mood=()=>G?Math.min(1,(G.level-1)/9):0,mkc=(w,h,k)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d');g.scale(k,k);return[c,g]};
let worldK='';
function world(){const w=innerWidth,h=innerHeight,k=[opt.style,w,h,STY.world?mood():0].join();if(k===worldK)return;worldK=k;
 let u='none';if(STY.world){const[c,g]=mkc(w,h,1);STY.world(g,w,h,mood());u=`url(${c.toDataURL('image/jpeg',.85)})`}
 document.documentElement.style.setProperty('--world',u)}
function setStyle(id){opt.style=Object.hasOwn(STYLES,id)?id:'glas';STY=STYLES[opt.style];document.body.dataset.style=opt.style;document.querySelector('meta[name=theme-color]').content=STY.theme;
 for(const b of $('styles').children)b.setAttribute('aria-pressed',b.dataset.s===opt.style);world();if(G)ui();if(PR)renderPre();if(P.length)catalog()}
// Vorschau in den Einstellungen: 2 Beispielsteine je Design
$('styles').innerHTML=Object.keys(STYLES).map(k=>`<button data-s="${k}"><canvas width="192" height="112"></canvas><span data-i="style_${k}"></span></button>`).join('');
for(const b of $('styles').children){const s=STYLES[b.dataset.s],g=b.firstChild.getContext('2d'),c=h=>({c:{b:`hsl(${h} 68% 56%)`,l:`hsl(${h} 85% 75%)`,d:`hsl(${h} 58% 34%)`}});g.scale(2,2);
 s.well(g,8,5,12,0);g.translate(12,4);s.piece(g,[[0,0],[0,1],[0,2],[1,2],[1,3],[0,3]],1,12,c(210));s.piece(g,[[2,3],[3,3],[4,3],[3,2],[3,1]],2,12,c(20));s.piece(g,[[4,0],[5,0],[5,1],[5,2]],3,12,c(130))}
$('styles').onclick=e=>{const b=e.target.closest('button');if(b){setStyle(b.dataset.s);save()}};
// Steine im Feld: G.I trägt je Zelle die Nummer des abgelegten Steins. Zellen mit gleicher Nummer sind eine Form.
// Ältere gesicherte Partien haben kein I. Dann bilden gleiche Nachbarzellen eine Form.
function label(B){const I=B.map(r=>r.map(()=>0));let id=0;B.forEach((r,y)=>r.forEach((v,x)=>{if(!v||I[y][x])return;const st=[[x,y]];I[y][x]=--id;while(st.length){const[a,b]=st.pop();for(const[dx,dy]of D4){const X=a+dx,Y=b+dy;if(B[Y]?.[X]===v&&!I[Y][X]){I[Y][X]=id;st.push([X,Y])}}}}));return I}
// Schacht und Stapel ändern sich selten. Darum liegen beide fertig gezeichnet bereit, ebenso jeder Stein je Lage.
const LAY={k:'',B:null,n:-1},SPR=new Map();let sprK='';
// Zeichnet eine Form aus dem Vorrat, genau auf Gerätepixel gesetzt. cells beginnt bei 0,0; ox und oy verschieben in CSS-Pixeln.
function sprAt(g,p,cells,x,y,s,ox=0,oy=0){const dpr=devicePixelRatio||1,K=[opt.style,sid(),cfg.mode,dpr].join(),pad=Math.ceil(s*.3);if(K!==sprK||SPR.size>400){SPR.clear();sprK=K}
 const k=s+'|'+p+'|'+cells.join(';');let c=SPR.get(k);
 if(!c){const[w,h]=dims(cells),[n,q]=mkc(w*s+2*pad,h*s+2*pad,dpr);q.translate(pad,pad);STY.piece(q,cells,p,s,P[p]);SPR.set(k,c=n)}
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,Math.round((ox+x*s-pad)*dpr),Math.round((oy+y*s-pad)*dpr));g.restore()}
// Alle abgelegten Steine eines Felds, oder nur der mit der Nummer only
function pileDraw(g,B,I,s,only,ox,oy){const M=new Map();B.forEach((r,y)=>r.forEach((v,x)=>{if(!v||(only&&I[y][x]!==only))return;const q=I[y][x]+':'+v;(M.get(q)||M.set(q,{p:v-1,c:[]}).get(q)).c.push([x,y])}));
 for(const{p,c}of M.values()){const x=Math.min(...c.map(q=>q[0])),y=Math.min(...c.map(q=>q[1]));sprAt(g,p,c.map(q=>[q[0]-x,q[1]-y]),x,y,s,ox,oy)}}
function layers(){const dpr=devicePixelRatio||1,k=[opt.style,cs,dpr,G.W,G.H,G.n,G.lo,G.mode,STY===STYLES.glas?mood():0].join(),w=G.W*cs,h=G.H*cs;
 if(k!==LAY.k){LAY.k=k;LAY.B=null;const[c,g]=mkc(w,h,dpr);STY.well(g,G.W,G.H,cs,mood());LAY.back=c;[LAY.pile,LAY.g]=mkc(w,h,dpr)}
 if(LAY.B!==G.B||LAY.n!==G.pieces){const add=LAY.B===G.B&&LAY.n===G.pieces-1;LAY.B=G.B;LAY.n=G.pieces;if(!add)LAY.g.clearRect(0,0,w,h);pileDraw(LAY.g,G.B,G.I,cs,add?G.pieces:0)}}
function fit(){if(!G)return;const wl=$('well'),aw=wl.clientWidth-16,ah=inPlay()?Math.max(120,wl.clientHeight-16):coarse.matches?Math.max(260,innerHeight-230):Math.max(300,innerHeight*.76);
 const cell=(w,h)=>Math.max(8,Math.min(34,Math.floor(Math.min(w/G.W,h/G.H)))),side=cell(aw-104,ah),top=cell(aw,ah-48),sides=side>=top;
 const c=inPlay()?Math.max(side,top):cell(aw,ah);
 wl.classList.toggle('sides',inPlay()&&sides);wl.classList.toggle('rowtop',inPlay()&&!sides);if(sides)wl.style.setProperty('--tw',Math.min(96,Math.floor((wl.clientWidth-G.W*c)/2-8))+'px');
 const dpr=devicePixelRatio||1;
 if(c===cs&&cv.width===Math.round(G.W*c*dpr)&&cv.height===Math.round(G.H*c*dpr))return;
 cs=c;cv.width=Math.round(G.W*cs*dpr);cv.height=Math.round(G.H*cs*dpr);cv.style.width=G.W*cs+'px';cv.style.height=G.H*cs+'px';cx.setTransform(dpr,0,0,dpr,0,0)}
function draw(){if(!G||ov==='calc')return;const g=cx,W=G.W,H=G.H,w=W*cs,h=H*cs,dpr=devicePixelRatio||1;layers();
 g.drawImage(LAY.back,0,0,w,h);
 if(G.clr){const c=G.clr,D=CLR()-HOLD(),u=Math.max(0,Math.min(1,(c.t-HOLD())/D)),hold=c.t<HOLD()?c.t/HOLD():0,rm=new Set(c.rows),px=cs*dpr,
   fall=Math.max(0,(u-.6)/.4),ease=1-(1-fall)**3,flash=u<.25?u/.25:Math.max(0,1-(u-.25)/.35),shrink=Math.max(0,(u-.18)/.45);
  for(let y=0;y<H;y++){const cl=rm.has(y);
   if(!cl){let below=0;for(const r of c.rows)if(r>y)below++;g.drawImage(LAY.pile,0,y*px,W*px,px,0,(y+below*ease)*cs,w,cs);continue}
   if(STY.shards&&!calm.matches){if(u<=0)g.drawImage(LAY.pile,0,y*px,W*px,px,0,y*cs,w,cs)}
   else if(shrink<1)for(let x=0;x<W;x++){const z=cs*(1-shrink),wave=Math.min(1,Math.max(0,shrink*1.6-Math.abs(x-(W-1)/2)/W)),zz=z*(1-wave*.5);
    g.drawImage(LAY.pile,x*px,y*px,px,px,x*cs+(cs-zz)/2,y*cs+(cs-zz)/2,zz,zz)}
   if(hold>0){g.globalAlpha=.28*hold;g.fillStyle='#fff';g.fillRect(0,y*cs,w,cs);g.globalAlpha=1}
   if(flash>0){g.globalAlpha=flash*.85;g.fillStyle='#fff';g.fillRect(0,y*cs+cs*(1-Math.max(.15,1-shrink))/2,w,cs*Math.max(.15,1-shrink));g.globalAlpha=1}}
  const gl=g.createLinearGradient(0,0,w,0);gl.addColorStop(0,'#ffd23a00');gl.addColorStop(.5,'#ffd23a');gl.addColorStop(1,'#ffd23a00');
  if(u<.6){g.globalAlpha=1-u/.6;g.fillStyle=gl;for(const y of c.rows)g.fillRect(0,y*cs+cs/2-1.5,w,3);g.globalAlpha=1}}
 else g.drawImage(LAY.pile,0,0,w,h);
 // Spielende: Dunkelheit steigt von unten auf
 if(G.over){const u=calm.matches?1:Math.min(1,(G.endT||0)/OVER),y=h*(1-u);g.fillStyle='#05060cb0';g.fillRect(0,y,w,h-y);if(u<1){g.fillStyle=STY.ghost||'#ffd23a';g.fillRect(0,y-1,w,2)}return fx.draw(g,W)}
 if(!G.cur)return fx.draw(g,W);
 const pc=P[G.cur.p];let gh=G.cur;while(fits(G,{...gh,y:gh.y+1}))gh={...gh,y:gh.y+1};
 const at=(s,f)=>{g.save();g.translate(s.x*cs,s.y*cs);f(P[s.p].o[s.o]);g.restore()},gc=STY.ghost||pc.c.l,lw=Math.max(1,cs*.08);
 at(gh,o=>{const q=shape(o,cs,cs*.1,cs*.12);g.fillStyle=gc;g.globalAlpha=.13;g.fill(q);g.globalAlpha=.75;g.strokeStyle=gc;g.lineWidth=lw;g.stroke(q)});g.globalAlpha=1;
 if(G.plan&&opt.hint){const{t:tg,path}=G.plan;g.strokeStyle=g.fillStyle=STY.hint;
  at(tg,o=>{g.setLineDash([cs*.3,cs*.2]);g.lineWidth=lw*1.2;g.stroke(shape(o,cs,cs*.24,cs*.08));g.setLineDash([])});
  const pts=path.map(s=>{const[a,b]=P[s.p].d[s.o];return[(s.x+a/2)*cs,(s.y+b/2)*cs]}),R=Math.min(5,cs*.24);
  g.globalAlpha=.8;g.beginPath();pts.forEach(([X,Y],i)=>i?g.lineTo(X,Y):g.moveTo(X,Y));g.lineWidth=Math.min(3,cs*.14);g.lineJoin=g.lineCap='round';g.stroke();g.globalAlpha=1;
  path.forEach((s,i)=>{if(i&&s.o!==path[i-1].o){const[X,Y]=pts[i];g.beginPath();g.arc(X,Y,R,0,7);g.fill()}});
  const[X,Y]=pts[pts.length-1];g.beginPath();g.arc(X,Y,R*1.4,0,7);g.fill()}
 fx.trailDraw(g);sprAt(g,G.cur.p,pc.o[G.cur.o],G.cur.x,G.cur.y,cs);
 fx.draw(g,W)}
// across: Steine nebeneinander statt untereinander
function mini(c,ps,dim,across){const r=c.getBoundingClientRect(),dpr=devicePixelRatio||1,w=r.width||120,h=r.height||150;
 c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const N=ps.length,sw=across?w/N:w,slot=across?h:h/N;g.globalAlpha=dim?.35:1;
 ps.forEach((p,i)=>{if(p==null)return;const pc=P[p],[pw,ph]=pc.d[pc.sp],s=Math.min(16,(sw-8)/pw,(slot-8)/ph),ox=(across?i*sw:0)+(sw-pw*s)/2,oy=(across?0:i*slot)+(slot-ph*s)/2;
  g.save();g.translate(ox,oy);STY.piece(g,pc.o[pc.sp],p,s,pc);g.restore()});g.globalAlpha=1}
function ui(){if(!G)return;for(const[a,b,v]of[['sc','msc',G.score-fx.pend],['ln','mln',G.lines],['lv','mlv',G.day?Math.max(0,DAYN-G.pieces):G.level]]){$(a).textContent=fmt(v);$(b).textContent=fmt(v)}for(const e of ['lvL','mlvL'])$(e).textContent=t(G.day?'left':'level');world();
 mini($('hold'),[G.hold],!G.canHold);mini($('nx'),G.q.slice(0,3));mini($('nx1'),[G.q[0]]);
 if(inPlay()){mini($('hold1'),[G.hold],!G.canHold);mini($('nx3'),G.q.slice(0,3),false,$('well').classList.contains('rowtop'))}info()}
function info(){const e=$('pinfo');if(!G||G.over){e.textContent='';return}
 const sw=G.swaps?t('swaps',{n:G.swaps}):'';
 if(G.plan){const{R,path}=G.plan,n=new Set(R.locks.map(l=>cellsOf(l).map(c=>c+'').sort().join(';'))).size;
  e.textContent=t('pinfoSearch',{s:fmt(R.size),n,m:path.length-1})+sw}
 else e.textContent=t('pinfoBag',{n:P.length})+sw}

/* ---------- Overlay und Schleife ---------- */
let ov='calc',view='home';
function showOv(k){ov=k;renderOv()}
const bestNow=()=>bests()[bestKey()]|0;
function pzLabel(){$('pz2').textContent=G&&!G.paused&&!G.over?t('pauseBtn'):ov==='ready'?t('play'):t('resume');$('pz2').disabled=!ok||!!(G&&G.over);$('pz').textContent=G&&G.paused?'▶':'❚❚'}
function renderOv(){const e=$('ov');if(!ov){e.hidden=true;pzLabel();return}e.hidden=false;let s='',s2='',b='';
 if(k('calc')){s=t('calcS')}
 else if(k('ready')){s=t('readyS',{n:P.length,name:setNm(P.length!==1),w:cfg.W,h:cfg.H});b=t('play')}
 else if(k('saved')){s=t('savedS',{s:fmt(G.score),l:fmt(G.lines),v:G.level});b=t('goOn')}
 else if(k('pause')){s=view==='game'?coarse.matches?'':t('pauseS'):t('savedS',{s:fmt(G.score),l:fmt(G.lines),v:G.level});b=t(view==='game'?'resume':'goOn')}
 else if(k('unplay')){s=t('unplayS')}
 else if(k('over')){const i=G.endInfo;s2=(i.sw?t('overSwaps',{n:i.sw}):'')+(i.nb?t(G.day?'newBestDay':'newBest'):i.b?t(G.day?'bestDay':'best',{b:fmt(i.b)}):'');s=t('overS',{s:fmt(i.s),l:i.l,p:i.p})+s2;s2=t('overC',{l:i.l,p:i.p})+s2;b=t(G.day?'again':'newGame')}
 const b2=ov==='pause'||ov==='over'?t('menu'):'';
 $('hs').textContent=s;$('hplay').textContent=b||t('play');$('hplay').disabled=!b;$('hnew').hidden=ov!=='saved'&&ov!=='pause';
 $('hbest').textContent=t('bestH',{b:fmt(bestNow())});$('gest').hidden=!coarse.matches||PG.st.games>2;
 const over=ov==='over',tl=t(over&&G.endInfo.done?'dayDone':ov),b3=ov==='pause'?t(opt.hint?'hintOff':'hintOn'):over&&tryNarrow()?t('tryN'):'';
 $('ov').classList.toggle('end',over);$('ovt').textContent=tl;$('ovs').textContent=over?s2:s;$('ovn').hidden=!over;if(over){scoreArt($('ovn'),G.endInfo.s);$('ovg').textContent=G.day?t('streak',{n:streak()}):starTxt(sid())+' '+goalTxt()}$('ovg').hidden=!over;
 $('ovb3').hidden=!b3;$('ovb3').textContent=b3;$('say').textContent=view==='game'?tl+'. '+s:'';renderDay();$('ovb').hidden=!b;$('ovb').textContent=b;$('ovb2').hidden=!b2;$('ovb2').textContent=b2;pzLabel();
 function k(x){return ov===x}}
// Eine Partie, die noch nicht läuft, darf die gesicherte nicht überschreiben.
function pause(){if(!G||G.over||G.paused)return;G.paused=true;releaseAll();saveGame();showOv('pause')}
function go(){if(!ok||gone)return;if(foreign())return other();if(!G||G.over)newGame();G.paused=false;if(opt.hint)G.hintUsed=true;
 if(!opt.hintBy&&!opt.hint&&!PG.hintMsg){PG.hintMsg=1;saveProg();toast(t('hintMsg'))}saveGame();showOv(null);last=0;
 enterPlay()}
// Nach einer Partie mit großen Steinen und wenigen Reihen schlägt das Spiel das schmale Feld vor.
const tryNarrow=()=>!G.day&&cfg.n>5&&cfg.auto&&!cfg.narrow&&G.lines<GOALS[1];
$('ovb3').onclick=()=>{if(ov==='pause'){$('hint').click();renderOv()}else if(ov==='over'&&tryNarrow()){cfg.narrow=true;autoField();setup(null,go)}};
// Punkte aus Steinen: Jede Ziffer ist ein Polyomino im gewählten Design.
const DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function scoreArt(c,v){const d=String(v),dpr=devicePixelRatio||1,w=c.parentElement.clientWidth||260,W=d.length*4-1,s=Math.max(5,Math.min(15,Math.floor(w/W)));c.width=W*s*dpr;c.height=5*s*dpr;c.style.width=W*s+'px';c.style.height=5*s+'px';const g=c.getContext('2d');g.scale(dpr,dpr);
 [...d].forEach((q,i)=>{const cells=[...DIG[q]].map((b,j)=>b==='1'&&[j%3,j/3|0]).filter(Boolean),k=(i*3+1)%8;g.save();g.translate(i*4*s,0);STY.piece(g,cells,k,s,P[k%P.length]);g.restore()})}
function renderDay(){const d=today(),c=dayCfg(d),g=store.get('daily',null),b=dayBest(d),n=streak(),open=g&&g.v===1&&g.day===d;
 $('dayS').textContent=t('dayS',{d:new Intl.DateTimeFormat(t('dateLocale'),{weekday:'long'}).format(dayDate(d)),n:EN.setId(c.n,c.lo),f:t(c.narrow?'dayN':'dayW'),k:DAYN});
 $('dayB').textContent=(b?t('dayB',{b:fmt(b)}):t('dayNew'))+(n?' '+t('streak',{n}):'');$('dayP').textContent=t(open?'goOn':b?'again':'dayPlay')}
$('dayP').onclick=enterDay;
$('ovb').onclick=go;$('ovb2').onclick=()=>exitPlay();$('hplay').onclick=go;$('hnew').onclick=()=>{if(!ok)return;newGame();go()};$('tomenu').onclick=()=>{pause();exitPlay()};
$('pz').onclick=()=>act('p');$('pz2').onclick=()=>{if(G&&G.paused)go();else act('p')};
const inPlay=()=>document.body.classList.contains('play');
/* Ansichten: home (Start), game (Partie), lab (#labor), ach (#erfolge). Auf Touch-Geräten ist game zusätzlich Vollbild (body.play). */
function setView(v){view=v;document.body.dataset.view=v;renderOv();if(v==='lab'&&P.length)catalog();if(v!=='game')scrollTo(0,0)}
const route=()=>{const v={'#labor':'lab','#erfolge':'ach'}[location.hash]||'home';if(v!==view)setView(v)};
addEventListener('hashchange',()=>{if(view!=='game')route()});
/* Navigation aus truegames-core: Der Verlauf des Browsers ist immer der Stapel Startseite → Ansicht oder Partie.
   Auf der Startseite ist er leer. Nur dann verlässt „Zurück“ das Spiel oder zeigt die Frage der TrueGames-App.
   Ohne das Modul oder ohne Zugriff auf den Verlauf (Vorschau) wechseln die Links die Ansicht über die Adresse. */
let navi=null,closePlay=null;
function startNav(){try{history.replaceState(history.state,'',location.href);navi=createNavigation?.({home:'',links:'#nav a'})}catch(e){navi=null}}
for(const a of document.querySelectorAll('a.back'))a.addEventListener('click',e=>{if(navi){e.preventDefault();navi.up()}});
// Die Ansicht entscheidet, was „Zurück“ hier bedeutet: Eine laufende Partie pausiert und bleibt offen. Sonst geht es zur Startseite.
function holdBack(){closePlay=navi?.open(()=>{closePlay=null;if(G&&!G.over&&!G.paused){pause();holdBack()}else exitPlay()})}
function enterPlay(){if(view==='game')return;setView('game');if(coarse.matches)document.body.classList.add('play');
 if(coarse.matches)try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}
 holdBack();
 requestAnimationFrame(()=>{fit();ui()})}
function exitPlay(){if(view!=='game')return;if(G&&G.over)ov='over';document.body.classList.remove('play');setView('home');
 try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}
 closePlay?.();closePlay=null;
 if(day)leaveDay()}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&inPlay()&&G&&!G.paused&&!G.over)pause()});
let last=0;
// Ein Fehler in einem Bild darf das Spiel nicht anhalten. Nach 30 Fehlern in Folge pausiert die Partie.
let bad=0,badN=0;
function loop(ts){try{frame(ts);bad=0}catch(e){if(badN++<5)dlog('ERROR','loop.error',String(e&&e.message).slice(0,200));if(++bad===30)try{pause()}catch(_){}}
 requestAnimationFrame(loop)}
function frame(ts){const dt=last?Math.min(100,ts-last):0;last=ts;if(dt)fx.avg+=(dt-fx.avg)*.05;
 if(view!=='game')return demo(dt);
 if(G&&!G.paused)fx.step(dt);if(G&&G.over)G.endT+=dt;
 fx.dustStep(dt);fx.dustDraw();
 if(G&&G.clr&&!G.paused){G.clr.t+=dt;if(G.clr.t>=CLR())clearDone()}
 else if(G&&!G.over&&!G.paused){
  if(opt.pilot){G.pilotUsed=true;G.pacc+=dt;while(G.pacc>=40&&!G.over&&!G.clr){G.pacc-=40;if(!G.plan)replan();const p=G.plan&&G.plan.path;if(p&&G.pi<p.length)G.cur=p[G.pi++];else lock()}}
  else{const iv=Math.max(60,800*.85**(G.level-1));G.acc+=dt;while(G.acc>=iv){G.acc-=iv;const d={...G.cur,y:G.cur.y+1};if(fits(G,d)){const s=G.cur;G.cur=d;if(bottom(d)>G.low)settle(s);if(opt.hint)replan()}}
   if(grounded(G,G.cur)){G.lock+=dt;if(G.lock>=500)lock()}}}
 draw()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{renderDay();follow()}});addEventListener('focus',follow);
addEventListener('pagehide',()=>pause());

/* ---------- Lebende Startseite ----------
   Im Kopf der Startseite fallen Steine der gewählten Größe und räumen Reihen ab. Nur Schmuck, ohne Ton und ohne Einfluss auf das Spiel. */
const demo=(()=>{const c=$('demo'),g=c.getContext('2d'),s=14;let key='',F=null,I=null,cur=null,parts=[],id=0,pile=null,pg=null,oy=0,w=0,h=0,still=false;
 // Bester gerader Fallweg unter höchstens 40 Spalten je Drehlage
 function next(){const p=Math.random()*P.length|0,W=F.W,st=Math.max(1,W/40);let best=null,v=-1e18;P[p].o.slice(0,4).forEach((_,o)=>{for(let a=Math.random()*st;a<W;a+=st){let q={p,o,x:a|0,y:-1};if(!fits(F,q))continue;while(fits(F,{...q,y:q.y+1}))q.y++;const e=EN.rate(F,q)+q.y*1.5+Math.random();if(e>v&&cellsOf(q).every(z=>z[1]>=3)){v=e;best=q}}});return best}
 const put=q=>{id++;for(const[x,y]of cellsOf(q)){F.B[y][x]=q.p+1;I[y][x]=id}};
 function cut(rows){if(!rows.length)return;for(const y of rows)for(let x=0;x<F.W;x++){const v=F.B[y][x];if(v&&STY.shards)for(const q of STY.shards(Math.random,true)){const mx=q.reduce((a,z)=>a+z[0],0)/q.length,my=q.reduce((a,z)=>a+z[1],0)/q.length;
    parts.push({x:x+mx,y:y+my,pts:q.map(z=>[z[0]-mx,z[1]-my]),a:0,va:(Math.random()-.5)*12,vx:(Math.random()-.5)*7,vy:-Math.random()*6-1,l:0,L:500+Math.random()*400,c:STY.color(v-1,P[v-1]).b})}}
  const f=A=>{const k=A.filter((_,y)=>!rows.includes(y));while(k.length<F.H)k.unshift(Array(F.W).fill(0));return k};F.B=f(F.B);I=f(I)}
 const full=()=>F.B.map((r,y)=>r.every(Boolean)?y:-1).filter(y=>y>=0),paint=()=>{pg.clearRect(0,0,w,h);pileDraw(pg,F.B,I,s,0,0,oy)};
 function reset(){const r=c.getBoundingClientRect(),dpr=devicePixelRatio||1;w=r.width;h=r.height;c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0);[pile,pg]=mkc(w,h,dpr);
  F=EN.field(Math.ceil(w/s),Math.max(6,Math.floor(h/s)),cfg.n);oy=h-F.H*s;I=blank(F.W,F.H);cur=null;parts=[];still=false;
  for(let i=0;i<F.W*2/cfg.n;i++){const q=next();if(!q)break;put(q);const f=full();if(f.length){cut(f);parts=[]}}paint()}
 return dt=>{if(view!=='home'||ov==='calc'||!P.length||!c.clientWidth)return;const k=[opt.style,sid(),cfg.mode,c.clientWidth,c.clientHeight,devicePixelRatio].join();if(k!==key){key=k;reset()}
  if(calm.matches){if(still)return;still=true}
  else{if(!cur){const q=next();if(q)cur={q,y:-3};else{cut([F.H-1,F.H-2]);paint()}}
   else{cur.y+=dt*.011;if(cur.y>=cur.q.y){put(cur.q);cur=null;cut(full());paint()}}
   for(const p of parts){const z=dt/1000;p.l+=dt;p.vy+=14*z;p.x+=p.vx*z;p.y+=p.vy*z;p.a+=p.va*z}parts=parts.filter(p=>p.l<p.L)}
  g.clearRect(0,0,w,h);g.drawImage(pile,0,0,w,h);if(cur)sprAt(g,cur.q.p,P[cur.q.p].o[cur.q.o],cur.q.x,cur.y,s,0,oy);if(parts.length){g.save();g.translate(0,oy);drawShards(g,parts,s);g.restore()}}})();

/* ---------- Fortschritt (auch für TrueGames) ---------- */
const TIERS=[0,20,100,300,1000];
const ACH=['first_line','quad','penta','lines_100','lines_1000','score_10k','level_5_solo','free_line','octo_line','all_sizes','mirror_pair','daily','streak_7','stars_18'];
const STATS=['games','lines','pieces','best','multi','sizes','days'];
// Ziele: Reihen in einer Partie, für jeden Steinsatz gleich. Jedes Ziel ist ein Stern.
const GOALS=[1,4,10],SETS=[4,5,6,7,8].map(String).concat(MIX.map(([lo,n])=>EN.setId(n,lo)));
// Falsche Typen aus beschädigten Daten fallen auf 0 zurück.
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},num=v=>Number.isFinite(v)&&v>0?Math.floor(v):0;
function readProg(){const p=obj(store.get('progress',null)),d=obj(p.day),st=obj(p.st);return{...p,st:Object.fromEntries(['games','lines','pieces','best','multi'].map(k=>[k,num(st[k])])),ach:Object.fromEntries(Object.entries(obj(p.ach)).filter(([k,v])=>ACH.includes(k)&&typeof v==='string'&&!isNaN(Date.parse(v)))),
 sizes:Array.isArray(p.sizes)?p.sizes.filter(Number.isInteger):[],goal:Object.fromEntries(Object.entries(obj(p.goal)).map(([k,v])=>[k,num(v)])),
 day:{last:/^\d{4}-\d\d-\d\d$/.test(d.last)?d.last:'',streak:num(d.streak),max:num(d.max),best:num(d.best)}}}
const PG=readProg();
// Ein zweiter Tab hat gespielt: seinen Stand übernehmen, statt ihn zu überschreiben
addEventListener('storage',e=>{if(e.key==='polimetris.progress'){Object.assign(PG,readProg());renderProg()}});
const stars=id=>GOALS.filter(x=>(PG.goal[id]|0)>=x).length,starTxt=id=>'★'.repeat(stars(id))+'☆'.repeat(3-stars(id));
const goalTxt=()=>{const n=GOALS[stars(sid())];return n?t('goal',{n:t(n>1?'goalN':'goal1',{n})}):t('goalAll')};
// Serie: Tage in Folge mit beendeter Tagespartie. Sie gilt bis zum Ende des nächsten Tages.
const streak=()=>{const d=PG.day.last,n=today();return d===n||d===iso(dayDate(n,-1))?PG.day.streak:0},dayBest=d=>PG.day.last===d?PG.day.best:0;
function dayEnd(){const D=PG.day,d=G.day;if(D.last===d)D.best=Math.max(D.best,G.score);else if(d>D.last){D.streak=D.last===iso(dayDate(d,-1))?D.streak+1:1;D.last=d;D.best=G.score}
 D.max=Math.max(D.max,D.streak);unlock('daily');if(D.streak>=7)unlock('streak_7')}
const tier=()=>{let i=0;TIERS.forEach((x,j)=>{if(PG.st.lines>=x)i=j});return i};
// Titel in allen Sprachen, für die TrueGames-Fortschrittsdatei.
const allLang=k=>Object.fromEntries(LANGS.map(l=>[l,I18N[l][k]]));
const stv=k=>k==='sizes'?PG.sizes.length:k==='days'?PG.day.max:PG.st[k]|0;
function saveProg(){store.set('progress',PG);const l=tier();
 const tg={v:1,updatedAt:new Date().toISOString(),xp:PG.st.lines,level:l+1,levelTitle:allLang('tier_'+l),
  achievements:ACH.map(id=>({id,title:allLang('ach_'+id),unlockedAt:PG.ach[id]||null})),
  stats:Object.fromEntries(STATS.map(k=>[k,{label:allLang('stat_'+k),value:stv(k)}]))};
 try{localStorage.setItem('truegames.progress',JSON.stringify(tg))}catch(e){}
 renderProg()}
let toastT=0,toastE=0;
// Erfolgsmeldungen warten, bis Abräumen und Staub fertig sind. So verdecken sie die Animation nicht.
function toast(m){if(Date.now()<toastE||view==='game'&&G&&(G.clr||fx.dust.length))return setTimeout(()=>toast(m),150);const e=$('toast');e.textContent=m;e.classList.add('on');toastE=Date.now()+1800;clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600)}
function unlock(id){if(PG.ach[id])return false;PG.ach[id]=new Date().toISOString();toast(t('achGot',{t:t('ach_'+id)}));
 try{window.TrueGames?.event?.({type:'achievement',id})}catch(e){}return true}
function progLock(k){if(G.pilotUsed)return;const st=PG.st;st.pieces++;
 if(k){st.lines+=k;st.multi=Math.max(st.multi,k);unlock('first_line');if(k>=4)unlock('quad');if(k>=5)unlock('penta');if(cfg.mode==='frei')unlock('free_line');if(cfg.n===8)unlock('octo_line');
  const id=sid(),n=stars(id);PG.goal[id]=Math.max(PG.goal[id]|0,G.lines);if(stars(id)>n)toast(t('starGot',{s:starTxt(id),n:id}));if(SETS.every(x=>stars(x)===3))unlock('stars_18')}
 if(st.lines>=100)unlock('lines_100');if(st.lines>=1000)unlock('lines_1000');
 if(G.score>=10000)unlock('score_10k');if(G.level>=5&&!G.hintUsed)unlock('level_5_solo');
 st.best=Math.max(st.best,G.score);
 if(G.pieces>=10&&cfg.lo===cfg.n&&!PG.sizes.includes(cfg.n)){PG.sizes.push(cfg.n);PG.sizes.sort();if([4,5,6,7,8].every(x=>PG.sizes.includes(x)))unlock('all_sizes')}
 saveProg()}
function progEnd(){if(G.pilotUsed)return;if(G.day)dayEnd();PG.st.games++;PG.st.best=Math.max(PG.st.best,G.score);saveProg()}
function renderProg(){renderDay();if(P.length)syncIn();const l=tier(),T=TIERS[l],N=TIERS[l+1];
 $('rankT').textContent=t('rank',{l:l+1,t:t('tier_'+l)});
 $('rankM').style.width=(N!=null?Math.min(100,(PG.st.lines-T)/(N-T)*100):100)+'%';
 $('rankN').textContent=N!=null?t('rankNext',{n:fmt(N-PG.st.lines),t:t('tier_'+(l+1))}):t('rankMax');
 $('pstats').innerHTML=STATS.map(k=>`<div><b>${fmt(stv(k))}</b><span>${t('stat_'+k)}</span></div>`).join('');
 const df=new Intl.DateTimeFormat(t('dateLocale'),{day:'numeric',month:'short',year:'numeric'});
 $('achl').innerHTML=ACH.map(id=>{const at=PG.ach[id],d=at?new Date(at):null;return`<li class="${at?'y':''}"><span class="mk">${at?'★':'☆'}</span><div>${t('ach_'+id)}<small>${d&&!isNaN(d)?t('since',{d:df.format(d)}):t('locked')}</small></div></li>`}).join('')}

/* ---------- Spielstand als Datei ----------
   Die Datei enthält die Einträge SAVE aus dem Speicher des Browsers, nicht die Diagnose. Laden ersetzt sie alle.
   Beim Start prüft das Spiel jeden Wert, darum reicht hier die grobe Form. */
const SAVE=['progress','best','settings','lang','game','daily'],SAVE_V=1,SAVE_MAX=2e6;
async function saveOut(){if(!saveFile)return toast(t('saveErr'));const data={};for(const k of SAVE){const v=store.get(k,null);if(v!=null)data[k]=v}
 const r=await saveFile({name:`polimetris-${t('saveName')}-${today()}.json`,mime:'application/json',data:JSON.stringify({app:'polimetris',v:SAVE_V,version:APP_VERSION,date:new Date().toISOString(),data})}).catch(()=>'error');
 if(r!=='cancelled')toast(t(['saved','download','sent','shared'].includes(r)?'saveOk':'saveErr'))}
async function saveIn(){if(!openFile)return toast(t('saveErr'));const f=await openFile({accept:'.json,application/json',as:'text'}).catch(()=>null);if(!f)return;
 let s=null;try{s=f.size<=SAVE_MAX?obj(JSON.parse(f.data)):null}catch(e){}
 if(s?.app!=='polimetris'||!Number.isInteger(s.v)||s.data!==obj(s.data))return toast(t('saveBad'));if(s.v>SAVE_V)return toast(t('saveNew'));
 const at=new Date(s.date),d=isNaN(at)?'?':new Intl.DateTimeFormat(t('dateLocale'),{dateStyle:'medium',timeStyle:'short'}).format(at);
 if(!confirm(t('saveAsk',{d})))return;
 for(const k of SAVE){const v=s.data[k];if(k==='lang'?LANGS.includes(v):v===obj(v))store.set(k,v);else store.del(k)}
 // schreibt auch die Fortschrittsdatei für TrueGames neu
 Object.assign(PG,readProg());saveProg();try{sessionStorage.setItem('polimetris.loaded','1')}catch(e){}location.reload()}
$('saveOut').onclick=saveOut;$('saveIn').onclick=saveIn;

/* ---------- Vorberechnung ---------- */
let PR=null;
const svgShape=(p,s=7)=>{const pc=P[p],[w,h]=pc.d[0];return`<svg width="${w*s}" height="${h*s}" viewBox="0 0 ${w*s} ${h*s}" aria-hidden="true">${pc.o[0].map(([x,y])=>`<rect x="${x*s+.5}" y="${y*s+.5}" width="${s-1}" height="${s-1}" fill="${STY.color(p,pc).b}"/>`).join('')}</svg>`};
// Standardfelder kommen aus data.js (tools/precompute.js). Andere Felder prüft worker.js, als Rückfall die Seite selbst.
let wk=null,wkId=0;
function precheck(done){const id=++wkId,n=cfg.n,lo=cfg.lo,mode=cfg.mode,W=cfg.W,H=cfg.H,fin=r=>{PR=r;ok=r.ok;renderPre();done&&done()};
 const c=EN.cachedAnalysis(n,mode,W,H,lo);if(c)return fin(c);
 // Das letzte eigene Feld bleibt gespeichert, damit ein Neuladen nicht neu rechnet.
 const key=[APP_VERSION,sid(),mode,W,H].join(),old=store.get('check',null);if(old&&old.k===key&&Array.isArray(old.r?.C)&&Array.isArray(old.r.per))return fin(old.r);
 if(!wk&&window.Worker&&location.protocol!=='file:')try{wk=new Worker('worker.js')}catch(e){wk=null}
 if(!wk)return fin(analyze(n,W,H));
 wk.onmessage=({data:d})=>{if(d.id!==wkId)return;if(d.progress!=null){$('ovs').textContent=$('hs').textContent=t('calcP',{p:Math.round(d.progress*100)});return}store.set('check',{k:key,r:d.result});fin(d.result)};
 wk.onerror=()=>{wk=null;if(id===wkId)fin(analyze(n,W,H))};
 wk.postMessage({id,n,lo,mode,W,H})}
function renderPre(){if(!PR){$('verdict').textContent=t('running');$('presum').textContent='';return}
 const{W,H,n,C,states,ms,per}=PR;
 $('verdict').textContent=ok?t(P.length>1?'vOk':'vOk1',{w:W,h:H,n:P.length}):t('vBad',{w:W,h:H});
 $('presum').textContent=t(PR.cached?'presumC':'presum',{s:fmt(states),ms})+(ok?'':t('fix'));
 $('checks').innerHTML=C.map(([y,k,p])=>{const q={...p,name:nm(n),rows:t(n>1?'rowN':'row1')};return`<li><span class="mk ${y?'y':'n'}">${y?'✓':'✗'}</span><div><strong>${t(k,q)}</strong><small>${t(k==='c6'&&cfg.lo<cfg.n?'c6m':k+'d',q)}</small></div></li>`}).join('');
 const top=per.slice(0,18),mx=Math.max(1,...per.map(p=>p.pl));
 $('barsh').textContent=per.length>18?t('barsTop',{n:per.length}):t('barsAll');
 $('bars').innerHTML=top.map((p,k)=>`<div class="bar${k<Math.min(3,per.length-1)&&per.length>3?' low':''}">${svgShape(p.i)}<i style="width:${Math.max(2,p.pl/mx*100)}%"></i><span>${p.pl}</span></div>`).join('')}

/* ---------- Katalog ---------- */
let sel=-1,catBox=0,catCols=1;
function catalog(){if(view!=='lab')return;const n=cfg.n,c=$('catcv'),s=n<=3?20:n<=5?14:n<=6?10:7;catBox=(n+2)*s;
 const w=$('catbox').clientWidth-16;catCols=Math.max(1,Math.floor(w/catBox));const rows=Math.ceil(P.length/catCols),dpr=devicePixelRatio||1,cw=catCols*catBox,ch=rows*catBox;
 c.width=cw*dpr;c.height=ch*dpr;c.style.width=cw+'px';c.style.height=ch+'px';const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 P.forEach((pc,i)=>{const bx=(i%catCols)*catBox,by=Math.floor(i/catCols)*catBox,[pw,ph]=pc.d[0];
  if(i===sel){g.fillStyle='#ffffff1a';g.fillRect(bx+2,by+2,catBox-4,catBox-4)}
  g.save();g.translate(bx+(catBox-pw*s)/2,by+(catBox-ph*s)/2);STY.piece(g,pc.o[0],i,s,pc);g.restore()});
 catText()}
function catText(){if(!P.length)return;
 $('cath').textContent=t('cath',{n:P.length,name:setNm(P.length!==1)});
 const f=[[stat.free,'fFree',cfg.mode==='frei'],[stat.one,'fOne',cfg.mode==='einseitig'],[stat.fixed,'fFixed']];
 $('figs').innerHTML=f.map(([v,k,on])=>`<div class="${on?'on':''}"><b class="num">${fmt(v)}</b><span>${t(k)}</span></div>`).join('');
 const e=$('catinfo');if(sel<0||!P[sel]){e.innerHTML=`<p class="lede" style="grid-column:1/-1;margin:0">${t('tap')}</p>`;return}
 const pc=P[sel],c=pc.o[0],r=new Set(rots(c).map(hash)).size,a=new Set(all8(c).map(hash)).size;
 e.innerHTML=`<pre>${mtx(c)}</pre><div><p style="margin-top:0">${t('key')} <code>${pc.key}</code></p><p>${r>1?t('rotN',{r}):t('rot1')}, ${a>r?t('chiral'):t('achiral')}.</p><button id="toA">${t('loadA')}</button></div>`;
 $('toA').onclick=()=>{setGrid(A,c);paintEd();comp();$('cmp').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}
$('catcv').onclick=e=>{const r=e.currentTarget.getBoundingClientRect(),i=Math.floor((e.clientY-r.top)/catBox)*catCols+Math.floor((e.clientX-r.left)/catBox);if(i>=0&&i<P.length&&(e.clientX-r.left)<catCols*catBox){sel=i;catalog()}};

/* ---------- Vergleich ---------- */
const A=new Set(),B=new Set(),S=6;
const cellsSet=set=>[...set].map(i=>[i%S,(i/S)|0]);
function setGrid(set,c){set.clear();if(!c.length)return;c=norm(c);const[w,h]=dims(c);if(w>S||h>S)return;const ox=Math.floor((S-w)/2),oy=Math.floor((S-h)/2);c.forEach(([x,y])=>set.add((y+oy)*S+x+ox))}
const edHTML=()=>Array.from({length:S*S},(_,i)=>`<button data-cell="${i}" aria-pressed="false"></button>`).join('');
$('edA').innerHTML=edHTML();$('edB').innerHTML=edHTML();
function paintEd(){for(const[id,set]of[['edA',A],['edB',B]])for(const b of $(id).children)b.setAttribute('aria-pressed',set.has(+b.dataset.cell))}
for(const[id,set]of[['edA',A],['edB',B]])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.cell;set.has(i)?set.delete(i):set.add(i);paintEd();comp()};
const conn=c=>{if(!c.length)return false;const s=new Set(c.map(p=>p+'')),seen=new Set([c[0]+'']),st=[c[0]];while(st.length){const[x,y]=st.pop();for(const[dx,dy]of D4){const q=[x+dx,y+dy],k=q+'';if(s.has(k)&&!seen.has(k)){seen.add(k);st.push(q)}}}return seen.size===c.length};
function comp(){const o=$('cmpout'),ca=cellsSet(A),cb=cellsSet(B),LBL=I18N[lang].lbl;
 if(!conn(ca)||!conn(cb)){o.innerHTML=`<p id="verd">${t('noCmp')}</p><p class="lede">${t('needConn')}</p>`;return}
 const a=norm(ca),b=norm(cb),ha=hash(a),hb=hash(b),fa=all8(a).map(hash),same=ha===hb,ri=fa.slice(0,4).indexOf(hb),fi=fa.indexOf(hb);
 const v=a.length!==b.length?t('diffSize',{a:a.length,b:b.length}):same?t('same'):ri>=0?t('rotEq',{a:LBL[ri]}):fi>=0?t('mirEq',{a:LBL[fi]}):t('diff');
 if(fi>=4&&ri<0&&a.length===b.length&&unlock('mirror_pair'))saveProg();
 const pill=(y,k)=>`<span class="pill ${y?'y':'n'}">${y?'✓':'✗'} ${t(k)}</span>`;
 o.innerHTML=`<p id="verd">${v}</p><div class="pills">${pill(same,'pSame')}${pill(ri>=0,'pRot')}${pill(fi>=0,'pCong')}</div>
 <div class="two" style="gap:12px"><div><span class="lab">Matrix A · <code>${ha}</code></span><pre>${mtx(a)}</pre></div><div><span class="lab">Matrix B · <code>${hb}</code></span><pre>${mtx(b)}</pre></div></div>
 <p style="font-size:14px;margin-top:12px" class="lede">${t('keyOne')}: <code>${canon(a,false)[0]}</code> / <code>${canon(b,false)[0]}</code><br>${t('keyFree')}: <code>${canon(a,true)[0]}</code> / <code>${canon(b,true)[0]}</code></p>
 <span class="lab">${t('allA')}</span><ul class="ol">${fa.map((h,i)=>`<li class="${i===fi?'hit':''}">${LBL[i]}: <code>${h}</code></li>`).join('')}</ul>`}
$('bRot').onclick=()=>{const c=cellsSet(B);if(c.length){setGrid(B,rot(norm(c)));paintEd();comp()}};
$('bFlip').onclick=()=>{const c=cellsSet(B);if(c.length){setGrid(B,refl(norm(c)));paintEd();comp()}};
$('bCopy').onclick=()=>{setGrid(B,cellsSet(A));paintEd();comp()};
$('aClr').onclick=()=>{A.clear();paintEd();comp()};
$('bClr').onclick=()=>{B.clear();paintEd();comp()};
$('aRnd').onclick=()=>{const L=gen(Math.min(6,Math.max(4,cfg.n))).filter(c=>Math.max(...dims(c))<=S),c=L[Math.random()*L.length|0];setGrid(A,rots(c)[Math.random()*4|0]);
 let d=rots(c)[Math.random()*4|0];if(Math.random()<.4)d=refl(d);setGrid(B,d);paintEd();comp()};

/* ---------- Einstellungen ---------- */
const save=()=>store.set('settings',{cfg:base||cfg,opt:{hint:opt.hint,hintBy:opt.hintBy,fair:opt.fair,snd:opt.snd,style:opt.style}});
function syncIn(){for(const b of $('sizes').children){const id=b.dataset.n;b.setAttribute('aria-pressed',id===sid());b.lastChild.textContent=starTxt(id);b.setAttribute('aria-label',t('sizeA',{n:id,s:stars(id)}))}$('goal').textContent=goalTxt();$('fw').setAttribute('aria-pressed',cfg.auto&&!cfg.narrow);$('fn').setAttribute('aria-pressed',cfg.auto&&cfg.narrow);
 $('nv').textContent=t('sizeVal',{n:sid(),name:setNm(cfg.n>1)})+(cfg.n>5?' · '+t('expert'):'');$('mode').value=cfg.mode;$('pad').classList.toggle('free',cfg.mode==='frei');$('w').value=cfg.W;$('h').value=cfg.H;$('auto').checked=cfg.auto;$('hint').checked=opt.hint;$('pilot').checked=opt.pilot;$('fair').checked=opt.fair;$('sndc').checked=opt.snd;sndLabel()}
let tm=0;
function setup(restore,then){clearTimeout(tm);if(G&&!G.over&&!G.paused){G.paused=true;saveGame()}ok=false;save();syncIn();PR=null;renderPre();showOv('calc');
 tm=setTimeout(()=>{const t0=performance.now();build(cfg.n,cfg.mode,cfg.lo);sel=-1;catalog();precheck(()=>{if(ok)newGame();else G=null;
  dmetric('game.setup',performance.now()-t0,'ms');if(!PR.cached)dmetric('game.precheck',PR.ms,'ms');dlog('INFO','game.setup',`n=${sid()} ${cfg.mode} ${cfg.W}x${cfg.H} ok=${ok}`);
  if(!ok)return showOv('unplay');
  const g=savedGame();if(g)loadGame(g);
  else if(restore&&restore.W===G.W&&restore.H===G.H&&restore.B?.length===G.H&&restore.B.flat().every(v=>v>=0&&v<=P.length)){G.B=restore.B;G.I=label(G.B);G.score=restore.score|0;G.lines=restore.lines|0;G.level=restore.level|0||1;replan();ui()}
  showOv(g?'saved':'ready');then?.()})},30)}
function setLang(l){if(!I18N[l])return;lang=l;store.set('lang',l);applyStatic();syncIn();renderPre();catText();comp();renderOv();info();renderProg()}
$('lang').onchange=()=>setLang($('lang').value);
$('sizes').innerHTML=[...[4,5,6,7,8].map(n=>[n,n]),...MIX].map(([lo,n])=>EN.setId(n,lo)).map(s=>`<button data-n="${s}">${s}<i></i></button>`).join('');
$('sizes').onclick=e=>{const s=e.target.closest('button')?.dataset.n;if(!s||s===sid())return;const q=s.split('+').map(Number);cfg.lo=q[0];cfg.n=q[q.length-1];if(cfg.auto)autoField();setup()};
for(const[id,v]of[['fw',false],['fn',true]])$(id).onclick=()=>{if(cfg.auto&&cfg.narrow===v)return;cfg.narrow=v;cfg.auto=true;autoField();setup()};
$('mode').onchange=()=>{cfg.mode=$('mode').value;setup()};
const clampIn=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):d;
$('w').onchange=()=>{cfg.W=clampIn(+$('w').value,1,30,cfg.W);cfg.auto=false;setup()};
$('h').onchange=()=>{cfg.H=clampIn(+$('h').value,2,60,cfg.H);cfg.auto=false;setup()};
$('auto').onchange=()=>{cfg.auto=$('auto').checked;if(cfg.auto)autoField();setup()};
$('hint').onchange=()=>{opt.hint=$('hint').checked;opt.hintBy=true;save();G&&replan()};
$('pilot').onchange=()=>{opt.pilot=$('pilot').checked;G&&replan()};
$('fair').onchange=()=>{opt.fair=$('fair').checked;save()};
const setSnd=v=>{opt.snd=v;save();syncIn();if(v){snd.init();snd.rot()}};
$('sndc').onchange=()=>setSnd($('sndc').checked);
$('diagc').onchange=()=>{$('diagc').checked?diagStart():diagStop()};
$('diagstop').onclick=diagStop;
$('diagsave').onclick=()=>{if(!diag)return;const r=diag.exportFile();if(r)toast(t(r==='app'?'diagApp':'diagFile'))};$('snd').onclick=()=>setSnd(!opt.snd);

/* ---------- Eingabe ---------- */
// Gehaltene Tasten: ein Timer je Finger oder Taste. Anlauf DAS ms, danach ein Schritt alle ARR ms. Bei links und rechts zugleich gilt die letzte.
const DAS={l:170,r:170,d:110},ARR={l:40,r:40,d:45},HELD=new Map();
function press(id,m){release(id);act(m);if(!DAS[m]||!G||G.paused||G.over)return;const h={m,t:0},side=m!=='d';HELD.set(id,h);
 const step=()=>{h.t=setTimeout(step,ARR[m]);if(side&&[...HELD.values()].filter(x=>x.m!=='d').pop()!==h)return;act(m)};h.t=setTimeout(step,DAS[m])}
function release(id){const h=HELD.get(id);if(h){clearTimeout(h.t);HELD.delete(id)}}
function releaseAll(){for(const id of[...HELD.keys()])release(id)}
const KEYS={ArrowLeft:'l',ArrowRight:'r',ArrowDown:'d',ArrowUp:'cw',x:'cw',X:'cw',z:'ccw',Z:'ccw',y:'ccw',Y:'ccw',f:'f',F:'f',' ':'drop',c:'hold',C:'hold',p:'p',P:'p',Escape:'p'};
addEventListener('keydown',e=>{const tg=e.target.tagName;if(/INPUT|SELECT|TEXTAREA/.test(tg)||e.ctrlKey||e.metaKey||e.altKey)return;
 // Die Wiederholung des Systems gilt nie. Nur Bewegungen wiederholt das Spiel selbst, siehe press().
 if(e.repeat){if(KEYS[e.key]&&!(tg==='BUTTON'&&e.key===' '))e.preventDefault();return}
 if(tg==='SUMMARY'||tg==='A')return;
 if(e.key==='h'||e.key==='H'){$('hint').click();return}
 if(e.key==='a'||e.key==='A'){$('pilot').click();return}
 const m=KEYS[e.key];if(!m||!G||view==='lab'||view==='ach'||(m==='p'&&view!=='game'))return;
 if(G.over&&ov!=='over'){e.preventDefault();return}
 const live=!G.over&&!G.paused;
 if(m==='drop'&&!live){if(tg==='BUTTON')return;e.preventDefault();go();return}
 if(!live&&m!=='p')return;
 e.preventDefault();press('k'+m,m)});
addEventListener('keyup',e=>release('k'+KEYS[e.key]));addEventListener('blur',()=>releaseAll());
for(const b of document.querySelectorAll('#pad button')){const m=b.dataset.m;
 b.addEventListener('pointerdown',e=>{e.preventDefault();press(e.pointerId,m)});
 // Enter und Hilfstechnik lösen nur click aus, mit detail 0
 b.addEventListener('click',e=>{if(!e.detail)act(m)});
 for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,e=>release(e.pointerId))}
// Gesten auf dem ganzen Feldbereich. Eine Spalte pro `step` Pixel: Die ganze Breite braucht etwa 150 px Daumenweg,
// egal wie breit das Feld ist, aber nie weniger als 9 px pro Spalte. So bleiben langsame Bewegungen genau.
let gs=null;const wl=$('well');
// Der Browser soll Wischen auf dem Feld nicht als Scrollen mit Schwung werten. Sonst hält Chromium den nächsten Tipp,
// zum Beispiel auf Pause, für das Anhalten des Schwungs und löst kein click aus.
wl.addEventListener('touchstart',e=>{if(inPlay()&&e.cancelable&&!e.target.closest('button'))e.preventDefault()},{passive:false});
// Wischen oder ziehen? Ein Wisch nach unten ist mindestens FALL.dist px lang und schnell (px pro ms): entweder im Mittel (avg)
// oder in den letzten FALL.win ms (end). So zählt er auch, wenn der Finger vorher ruht oder langsam zieht.
const FALL={dist:45,avg:.6,end:.8,win:100};
function isDrop(g,x,y,t){const dy=y-g.y;if(dy<=FALL.dist||dy<=Math.abs(x-g.x)*1.5)return false;if(dy/Math.max(1,t-g.t)>FALL.avg)return true;
 const p=g.way.find(q=>t-q[0]<=FALL.win);return !!p&&y-p[1]>=FALL.dist*.8&&(y-p[1])/Math.max(16,t-p[0])>FALL.end}
const stepPx=()=>Math.max(9,Math.min(cs*.6,150/Math.max(1,G.W-1)));
wl.addEventListener('pointerdown',e=>{if(!G||G.paused||G.over||e.target.closest('button'))return;e.preventDefault();gs={x:e.clientX,y:e.clientY,t:e.timeStamp,way:[[e.timeStamp,e.clientY]],mx:0,my:0,moved:false,id:e.pointerId,st:stepPx(),n:G.pieces};try{wl.setPointerCapture(e.pointerId)}catch(_){}});
wl.addEventListener('pointermove',e=>{if(!gs||e.pointerId!==gs.id||!G||G.paused||G.over)return;const dx=e.clientX-gs.x,dy=e.clientY-gs.y,st=gs.st;gs.way.push([e.timeStamp,e.clientY]);if(gs.way.length>40)gs.way.shift();
 if(Math.abs(dx)>Math.abs(dy)*.6||gs.mx){while(dx-gs.mx>=st){act('r');gs.mx+=st;gs.moved=true}while(dx-gs.mx<=-st){act('l');gs.mx-=st;gs.moved=true}}
 if(dy>0&&Math.abs(dy)>Math.abs(dx)&&gs.n===G.pieces){const sv=Math.max(st*1.6,cs*.8);while(dy-gs.my>=sv){act('d');gs.my+=sv;gs.moved=true}}});
wl.addEventListener('pointerup',e=>{if(!gs||e.pointerId!==gs.id)return;const dt=e.timeStamp-gs.t,dx=e.clientX-gs.x,dy=e.clientY-gs.y,g0=gs;gs=null;
 // Landet der Stein während der Geste, gilt sie nicht für den nächsten.
 if(G&&g0.n!==G.pieces)return;
 if(isDrop(g0,e.clientX,e.clientY,e.timeStamp))act('drop');
 else if(dy<-50&&-dy>Math.abs(dx)*1.5)act('hold');
 else if(!g0.moved&&Math.hypot(dx,dy)<14&&dt<400)act('cw')});
wl.addEventListener('pointercancel',()=>{gs=null});

const roBoard=new ResizeObserver(()=>{fit();G&&ui()});roBoard.observe($('boardcase'));
let cw0=0;const roCat=new ResizeObserver(()=>{const w=$('catbox').clientWidth;if(w!==cw0&&P.length){cw0=w;catalog()}});roCat.observe($('catbox'));
addEventListener('resize',()=>{fit();world()});

/* ---------- Offline (PWA) ---------- */
// Das Skript wartet auf die Sprachkataloge. Darum kann das Ereignis load schon vorbei sein.
// Eine neue Version wartet, bis die Person „Aktualisieren“ tippt oder das Spiel ganz schließt. So wechselt sie nie mitten in der Partie.
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){const sw=navigator.serviceWorker;let mine=false,last=Date.now();
 const reg=()=>sw.register('sw.js').then(R=>{
  const show=()=>{$('upd').hidden=!(R.waiting&&sw.controller)};show();
  R.addEventListener('updatefound',()=>{const w=R.installing;w&&w.addEventListener('statechange',show)});
  $('updb').onclick=()=>{if(!R.waiting)return;mine=true;R.waiting.postMessage('skipWaiting')};
  sw.addEventListener('controllerchange',()=>{if(mine)location.reload()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>36e5){last=Date.now();R.update().catch(()=>{})}})}).catch(()=>{});
 document.readyState==='complete'?reg():addEventListener('load',reg)}

/* ---------- Start ---------- */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({cfg:base||cfg,opt,lang,A:[...A],B:[...B],g:G&&!G.day&&{B:G.B,score:G.score,lines:G.lines,level:G.level,W:G.W,H:G.H}}));
function start(d){d=d||{};const saved=store.get('settings',null);
 if(saved?.cfg)Object.assign(cfg,saved.cfg);if(saved?.opt)Object.assign(opt,saved.opt,{hintBy:saved.opt.hintBy??saved.opt.hint===false});
 if(d.cfg)Object.assign(cfg,d.cfg);if(d.opt)Object.assign(opt,d.opt);if(I18N[d.lang])lang=d.lang;opt.pilot=false;
 cfg.n=clampIn(+cfg.n,4,8,4);if(!MIX.some(([lo,n])=>lo===cfg.lo&&n===cfg.n))cfg.lo=cfg.n;cfg.narrow=!!cfg.narrow;if(cfg.auto)autoField();if(cfg.mode!=='frei')cfg.mode='einseitig';cfg.W=clampIn(+cfg.W,1,30,10);cfg.H=clampIn(+cfg.H,2,60,20);
 if(Array.isArray(d.A)){d.A.forEach(i=>A.add(i));(d.B||[]).forEach(i=>B.add(i))}else{setGrid(A,[[0,0],[1,0],[2,0],[1,1]]);setGrid(B,[[0,0],[0,1],[0,2],[1,1]])}
 setStyle(opt.style);applyStatic();renderProg();paintEd();comp();setup(d.g);route();requestAnimationFrame(loop);
 diag?.on(diagUi);diagUi();
 // ?diag=1: einmal nachfragen, dann den Zusatz aus der Adresse entfernen.
 const q=new URLSearchParams(location.search);if(q.get('diag')==='1'){q.delete('diag');try{history.replaceState(history.state,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}catch(e){}
  if(diag&&!diag.active&&confirm(t('diagAsk')))diagStart()}
 startNav();
 try{if(sessionStorage.getItem('polimetris.loaded')){sessionStorage.removeItem('polimetris.loaded');toast(t('saveLoaded'))}if(sessionStorage.getItem('polimetris.other')){sessionStorage.removeItem('polimetris.other');toast(t('saveOther'))}}catch(e){}}
hot?.ready?hot.ready(start):start(hot?.data??{});
})();
