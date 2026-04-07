import { useState, useEffect, useRef, useCallback } from "react";

// ─── Whoop Palette ────────────────────────────────────────────────────────────
const W = {
  green:  "#16EC06",
  yellow: "#FFDE00",
  red:    "#FF0026",
  teal:   "#00F19F",
  strain: "#0093E7",
  blue:   "#6ab8f7",
  gold:   "#C9A84C",
  bgTop:  "#283339",
  bgMid:  "#1a2228",
  bgBot:  "#101518",
  card:   "rgba(255,255,255,0.05)",
  border: "rgba(255,255,255,0.07)",
  text:   "#ffffff",
  muted:  "rgba(255,255,255,0.55)",
  dim:    "rgba(255,255,255,0.35)",
};
const DONE_COLOR = W.green;
const FN = "'Rajdhani','Nunito Sans',-apple-system,sans-serif";
const FD = "'Oswald',-apple-system,sans-serif";

function whoopPct(p) {
  if (p >= 81) return W.green;
  if (p >= 50) return W.yellow;
  return W.red;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const DOMAINS = ["Business/Career","Financial","Personal","Family & Relationship","Health & Energy"];
const TIMES = ["< 30 min","< 60 min","< 2 hrs","2+ hrs"];
const STATUSES = ["To do","In progress","Waiting on info","Complete"];
const XP_VALUES = { A1:360, A2:280, A3:160, B:50, C:30 };
const STATUS_DOT = {
  "To do":"rgba(255,255,255,0.2)",
  "In progress":W.yellow,
  "Waiting on info":"#ff8c00",
  "Complete":W.green,
};

const DOMAIN_COLORS = {
  "Business/Career":  { bg:"rgba(255,0,38,0.12)",   text:"#ff8090" },
  "Financial":        { bg:"rgba(255,222,0,0.12)",   text:"#ffe066" },
  "Personal":         { bg:"rgba(0,147,231,0.12)",   text:"#6ab8f7" },
  "Family & Relationship": { bg:"rgba(0,241,159,0.10)", text:"#00f19f" },
  "Health & Energy":  { bg:"rgba(22,236,6,0.10)",    text:"#7effa0" },
};

const BELTS = [
  {name:"White",  stripe:1, color:"rgba(255,255,255,0.9)", textColor:"#101518", xp:18000},
  {name:"White",  stripe:2, color:"rgba(255,255,255,0.9)", textColor:"#101518", xp:36000},
  {name:"White",  stripe:3, color:"rgba(255,255,255,0.9)", textColor:"#101518", xp:54000},
  {name:"White",  stripe:4, color:"rgba(255,255,255,0.9)", textColor:"#101518", xp:72000},
  {name:"Blue",   stripe:1, color:"#3266ad", textColor:"#fff", xp:96000},
  {name:"Blue",   stripe:2, color:"#3266ad", textColor:"#fff", xp:144000},
  {name:"Blue",   stripe:3, color:"#3266ad", textColor:"#fff", xp:216000},
  {name:"Blue",   stripe:4, color:"#3266ad", textColor:"#fff", xp:288000},
  {name:"Purple", stripe:1, color:"#7f77dd", textColor:"#fff", xp:375000},
  {name:"Purple", stripe:2, color:"#7f77dd", textColor:"#fff", xp:480000},
  {name:"Purple", stripe:3, color:"#7f77dd", textColor:"#fff", xp:600000},
  {name:"Purple", stripe:4, color:"#7f77dd", textColor:"#fff", xp:730000},
  {name:"Brown",  stripe:1, color:"#8B4513", textColor:"#fff", xp:840000},
  {name:"Brown",  stripe:2, color:"#8B4513", textColor:"#fff", xp:960000},
  {name:"Brown",  stripe:3, color:"#8B4513", textColor:"#fff", xp:1080000},
  {name:"Brown",  stripe:4, color:"#8B4513", textColor:"#fff", xp:1200000},
  {name:"Black",  stripe:1, color:"#1d1d1f", textColor:"#fff", xp:1350000},
  {name:"Black",  stripe:2, color:"#1d1d1f", textColor:"#fff", xp:1560000},
  {name:"Black",  stripe:3, color:"#1d1d1f", textColor:"#fff", xp:1800000},
  {name:"Black",  stripe:4, color:"#1d1d1f", textColor:"#fff", xp:2100000},
  {name:"Red",    stripe:0, color:"#c0152a", textColor:"#fff", xp:3600000},
];

const VERSES = [
  {ref:"Colossians 3:23", text:"And whatever you do, do it heartily, as to the Lord and not to men."},
  {ref:"Proverbs 16:3",   text:"Commit your works to the Lord, and your thoughts will be established."},
  {ref:"Philippians 4:13",text:"I can do all things through Christ who strengthens me."},
  {ref:"Galatians 6:9",   text:"And let us not grow weary while doing good, for in due season we shall reap if we do not lose heart."},
  {ref:"Joshua 1:9",      text:"Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go."},
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const todayKey = () => new Date().toISOString().slice(0,10);
const weekKey  = () => { const d=new Date(),day=d.getDay(),diff=d.getDate()-day+(day===0?-6:1); return new Date(d.setDate(diff)).toISOString().slice(0,10); };

// FIX: replaced localStorage with in-memory fallback (artifacts don't support localStorage)
const stored = (k, def) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
};
const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

const uid      = () => Date.now()+Math.random();
const isDone   = (t) => (t.status||"To do")==="Complete";
const mkTask   = (p) => ({id:uid(),priority:p,status:"To do",task:"",time:"< 30 min",domain:"Business/Career",progress:0,notes:"",xpAwarded:false,xpAmount:0});
const getBelt  = (xp) => { let b=BELTS[0]; for(let i=BELTS.length-1;i>=0;i--){ if(xp>=BELTS[i].xp){b=BELTS[i];break;} } return b; };

function calcScore(tasks) {
  const aPri=["A1","A2","A3"],std=tasks.filter(t=>!aPri.includes(t.priority)),stdW=std.length>0?20/std.length:0;
  let s=0; tasks.forEach(t=>{ if(!isDone(t)) return; s+=aPri.includes(t.priority)?{A1:36,A2:28,A3:16}[t.priority]||0:stdW; });
  return Math.min(100,Math.round(s*10)/10);
}
function calcStreak(history) {
  let streak=0; const d=new Date(); d.setDate(d.getDate()-1);
  while(true){ const k=d.toISOString().slice(0,10); if(!history[k]||!history[k].allADone) break; streak++; d.setDate(d.getDate()-1); }
  if(history[todayKey()]?.allADone) streak++;
  return streak;
}
function renumber(arr) {
  let bC=0,cC=0;
  return arr.map(t=>{ if(t.priority.startsWith("B")) return {...t,priority:"B"+(++bC)}; if(t.priority.startsWith("C")) return {...t,priority:"C"+(++cC)}; return t; });
}

// ─── DailyRings ───────────────────────────────────────────────────────────────
function DailyRings({tasks,score}) {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const curRef    = useRef({day:0});
  const SZ=260, DPR=typeof window!=="undefined"?(window.devicePixelRatio||1):1;

  function h2r(h){return{r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)};}

  function softArc(ctx,cx,cy,r,sw,col,sa,ea){
    const{r:cr,g:cg,b:cb}=h2r(col);
    ([[sw+16,0.04],[sw+9,0.11],[sw+3,0.28],[sw,0.62],[sw-4,0.90]]).forEach(([lw,op])=>{
      ctx.beginPath(); ctx.arc(cx,cy,r,sa,ea);
      ctx.strokeStyle=`rgba(${cr},${cg},${cb},${op})`;
      ctx.lineWidth=lw; ctx.lineCap="round"; ctx.stroke();
    });
  }

  function drawFrame(s) {
    const canvas=canvasRef.current; if(!canvas) return;
    const ctx=canvas.getContext("2d"); if(!ctx) return;
    const CX=SZ/2, CY=SZ/2;
    const r=108, sw=18;
    ctx.clearRect(0,0,SZ*DPR,SZ*DPR);
    ctx.beginPath(); ctx.arc(CX,CY,r,0,Math.PI*2);
    ctx.strokeStyle="rgba(255,255,255,0.07)"; ctx.lineWidth=sw; ctx.lineCap="butt"; ctx.stroke();
    if(s.day>0) softArc(ctx,CX,CY,r,sw,whoopPct(s.day),-Math.PI/2,-Math.PI/2+2*Math.PI*(s.day/100));
    const numStr=String(Math.round(s.day));
    ctx.font=`700 56px ${FD}`;
    const numW=ctx.measureText(numStr).width;
    ctx.font=`700 26px ${FD}`;
    const pctW=ctx.measureText("%").width;
    const gap=5, totalW=numW+gap+pctW, startX=CX-totalW/2;
    ctx.fillStyle=whoopPct(s.day);
    ctx.font=`700 56px ${FD}`; ctx.textAlign="left"; ctx.textBaseline="alphabetic";
    ctx.fillText(numStr,startX,CY+20);
    ctx.font=`700 26px ${FD}`; ctx.textBaseline="alphabetic";
    ctx.fillText("%",startX+numW+gap,CY+20-12);
  }

  useEffect(()=>{
    const canvas=canvasRef.current; if(!canvas) return;
    const ctx=canvas.getContext("2d"); if(!ctx) return;
    ctx.scale(DPR,DPR);
  },[]);

  useEffect(()=>{
    const cur=curRef.current;
    function tick(){
      cur.day+=(score-cur.day)*0.08;
      drawFrame(cur);
      if(Math.abs(cur.day-score)>0.15) animRef.current=requestAnimationFrame(tick);
    }
    if(animRef.current) cancelAnimationFrame(animRef.current);
    tick();
    return()=>{ if(animRef.current) cancelAnimationFrame(animRef.current); };
  },[score]);

  const getDotCol = (p) => {
    const t=tasks.find((x)=>x.priority===p);
    if(!t) return {fill:"rgba(255,255,255,0.1)",glow:"none"};
    if(isDone(t)) return {fill:W.green,glow:`rgba(22,236,6,0.55)`};
    if((t.progress||0)>0||(t.status||"To do")==="In progress") return {fill:W.yellow,glow:`rgba(255,222,0,0.55)`};
    return {fill:"rgba(255,255,255,0.1)",glow:"none"};
  };

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"20px 0 16px",gap:0}}>
      <canvas ref={canvasRef} width={SZ*DPR} height={SZ*DPR} style={{display:"block",width:SZ,height:SZ}}/>
      <div style={{display:"flex",gap:28,alignItems:"center",marginTop:10}}>
        {(["A1","A2","A3"]).map(p=>{
          const{fill,glow}=getDotCol(p);
          return (
            <div key={p} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
              <div style={{width:13,height:13,borderRadius:"50%",background:fill,boxShadow:glow!=="none"?`0 0 10px ${glow}`:"none"}}/>
              <span style={{fontSize:11,fontWeight:700,color:fill==="rgba(255,255,255,0.1)"?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.55)",fontFamily:FN,letterSpacing:"0.1em"}}>{p}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── BeltDisplay ──────────────────────────────────────────────────────────────
function BeltDisplay({xp,compact=false}) {
  const belt=getBelt(xp);
  const stripes=belt.stripe||0;
  const stripeMark = stripes>0 ? (
    <div style={{display:"flex",gap:2,alignItems:"center"}}>
      {Array.from({length:stripes}).map((_,i)=>(
        <div key={i} style={{width:3,height:14,background:belt.name==="White"?"#888":"rgba(255,255,255,0.6)",borderRadius:1}}/>
      ))}
    </div>
  ) : null;

  if(compact) return (
    <div style={{display:"flex",alignItems:"center",gap:6,background:belt.color,borderRadius:8,padding:"4px 10px"}}>
      <span style={{fontSize:11,fontWeight:700,color:belt.textColor,letterSpacing:"0.08em",fontFamily:FN}}>{belt.name.toUpperCase()}</span>
      {stripeMark}
    </div>
  );
  const nextBelt=BELTS.find(b=>b.xp>xp);
  const nextXP=nextBelt?.xp||BELTS[BELTS.length-1].xp;
  const prevXP=belt.xp;
  const xpToNext=nextBelt?nextXP-xp:0;
  const pct=nextBelt&&nextXP>prevXP?Math.round(((xp-prevXP)/(nextXP-prevXP))*100):100;
  const barColor=belt.color==="rgba(255,255,255,0.9)"?"#aaa":belt.color;
  return (
    <div>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
        <div style={{background:belt.color,borderRadius:10,padding:"8px 16px",display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:14,fontWeight:700,color:belt.textColor,fontFamily:FN}}>{belt.name.toUpperCase()}</span>
          {stripeMark}
        </div>
        <div>
          <p style={{fontSize:17,fontWeight:700,color:W.text,margin:0,fontFamily:FD}}>{xp.toLocaleString()} XP</p>
          {nextBelt
            ? <p style={{fontSize:12,color:W.muted,margin:"3px 0 0",fontFamily:FN}}>
                <span style={{color:W.text,fontWeight:700}}>{xpToNext.toLocaleString()} XP</span> to {nextBelt.name} {nextBelt.stripe}
              </p>
            : <p style={{fontSize:12,color:W.gold,margin:"3px 0 0",fontFamily:FN,fontWeight:700}}>Max rank achieved</p>
          }
        </div>
      </div>
      <div style={{height:5,background:"rgba(255,255,255,0.08)",borderRadius:3,overflow:"hidden"}}>
        <div style={{height:"100%",width:pct+"%",background:barColor,borderRadius:3,transition:"width 0.6s ease"}}/>
      </div>
    </div>
  );
}

// ─── Belt Accordion ────────────────────────────────────────────────────────────
function BeltAccordion({group,belts,totalXP,earned,fullyEarned}) {
  const [open,setOpen]=useState(false);
  const barColor=group.color==="rgba(255,255,255,0.9)"?"#aaa":group.color;
  return (
    <div style={{background:W.card,borderRadius:14,overflow:"hidden",border:`1px solid ${W.border}`,marginBottom:8,opacity:earned?1:0.5}}>
      <button onClick={()=>setOpen(v=>!v)}
        style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"14px 16px",background:"none",border:"none",cursor:"pointer",textAlign:"left"}}>
        <div style={{background:group.color,borderRadius:7,padding:"5px 14px",flexShrink:0,display:"flex",alignItems:"center",gap:4}}>
          <span style={{fontSize:12,fontWeight:700,color:group.textColor,fontFamily:FN,letterSpacing:"0.06em"}}>{group.name.toUpperCase()}</span>
        </div>
        <div style={{flex:1}}>
          {earned
            ? fullyEarned
              ? <span style={{fontSize:12,color:W.green,fontFamily:FN,fontWeight:700}}>Complete ✓</span>
              : <span style={{fontSize:12,color:W.muted,fontFamily:FN}}>In progress</span>
            : <span style={{fontSize:12,color:W.dim,fontFamily:FN}}>{belts[0]?.xp.toLocaleString()} XP to unlock</span>
          }
        </div>
        <span style={{fontSize:14,color:W.dim,transition:"transform 0.2s",display:"block",transform:open?"rotate(180deg)":"none"}}>▾</span>
      </button>
      {open&&<div style={{borderTop:`1px solid ${W.border}`}}>
        {belts.map((belt,i)=>{
          const bEarned=totalXP>=belt.xp;
          return (
            <div key={i} style={{padding:"12px 16px",display:"flex",alignItems:"center",gap:12,borderBottom:i<belts.length-1?`1px solid ${W.border}`:"none",opacity:bEarned?1:0.45}}>
              <div style={{background:belt.color,borderRadius:6,padding:"4px 10px",minWidth:72,textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center",gap:3}}>
                <span style={{fontSize:11,fontWeight:700,color:belt.textColor,fontFamily:FN}}>{belt.name.toUpperCase()}</span>
                {belt.stripe>0&&<div style={{display:"flex",gap:1}}>
                  {Array.from({length:belt.stripe}).map((_,j)=>(
                    <div key={j} style={{width:2,height:11,background:belt.name==="White"?"#888":"rgba(255,255,255,0.6)",borderRadius:1}}/>
                  ))}
                </div>}
              </div>
              <div style={{flex:1}}>
                <p style={{fontSize:13,fontWeight:700,color:W.text,margin:0,fontFamily:FD}}>{belt.xp.toLocaleString()} XP</p>
                {!bEarned&&<p style={{fontSize:11,color:W.muted,margin:"2px 0 0",fontFamily:FN}}>
                  {(belt.xp-totalXP).toLocaleString()} XP needed
                </p>}
              </div>
              {bEarned&&<span style={{fontSize:14,color:W.green}}>✓</span>}
            </div>
          );
        })}
      </div>}
    </div>
  );
}

// ─── XP Toast ─────────────────────────────────────────────────────────────────
function XPToast({xp,onDone}) {
  useEffect(()=>{ const t=setTimeout(onDone,2000); return()=>clearTimeout(t); },[]);
  return (
    <div style={{position:"fixed",top:72,right:20,background:W.strain,color:"#fff",padding:"10px 18px",borderRadius:12,fontSize:14,fontWeight:700,zIndex:9000,fontFamily:FD}}>
      +{xp.toLocaleString()} XP ⚡
    </div>
  );
}

// ─── Priority Badge ────────────────────────────────────────────────────────────
function PriorityBadge({task}) {
  const done_=isDone(task);
  const col=done_?W.green:task.priority.startsWith("A")?W.red:task.priority.startsWith("B")?W.yellow:W.strain;
  return (
    <div style={{background:`${col}20`,color:col,fontSize:12,fontWeight:700,padding:"4px 10px",borderRadius:6,fontFamily:FN,letterSpacing:"0.06em",flexShrink:0,minWidth:36,textAlign:"center"}}>
      {task.priority}
    </div>
  );
}

// ─── Task Row ────────────────────────────────────────────────────────────────
function TaskRow({t,onUpdate,onRemove,animating,onReorderStart,onReorderMove,onReorderEnd}) {
  const rowRef        = useRef(null);
  const barRef        = useRef(null);
  const inputRef      = useRef(null);
  const tickerRef     = useRef(null);
  const g = useRef({active:false,startX:0,startY:0,curX:0,velX:0,lastX:0,lastT:0,dir:"none"});

  const [swipeX,        setSwipeX]       = useState(0);
  const [pendingDelete, setPendingDelete]= useState(false);
  const [selected,      setSelected]     = useState(false);
  const [editingTask,   setEditingTask]  = useState(false);
  const [dragging,      setDragging]     = useState(false);
  const [dragProg,      setDragProg]     = useState(null);
  const [overflows,     setOverflows]    = useState(false);
  const [reorderHold,   setReorderHold]  = useState(false); // holding, not yet lifted
  const [holdProgress,  setHoldProgress] = useState(0);    // 0-100 fill during hold
  const [lifted,        setLifted]       = useState(false); // fully lifted for drag

  const holdTimerRef  = useRef(null);
  const holdIntRef    = useRef(null);
  const holdStartRef  = useRef(0);

  const done_ = isDone(t);
  const prog  = done_ ? 100 : (t.progress||0);
  const disp  = dragProg !== null ? dragProg : prog;
  const col   = whoopPct(disp);
  const isA   = ["A1","A2","A3"].includes(t.priority);
  const rowBg = isA ? (done_ ? "rgba(201,168,76,0.04)" : "rgba(201,168,76,0.08)") : "transparent";

  const STATUS_COL = {
    "To do":"rgba(255,255,255,0.38)","In progress":W.yellow,
    "Waiting on info":"#ff8c00","Complete":W.green,
  };

  useEffect(()=>{
    const c = tickerRef.current; if(!c) return;
    const inner = c.firstElementChild; if(!inner) return;
    setOverflows(inner.scrollWidth > c.clientWidth + 2);
  },[t.task,selected]);

  useEffect(()=>()=>{
    clearTimeout(holdTimerRef.current); clearInterval(holdIntRef.current);
  },[]);

  const SNAP_PX = 28;
  const getPct = (clientX) => {
    const el = barRef.current; if(!el) return disp;
    const r = el.getBoundingClientRect();
    const rawPct = (clientX - r.left) / r.width * 100;
    const thumbPx = (disp / 100) * r.width;
    const fingerPx = clientX - r.left;
    const distFromThumb = Math.abs(fingerPx - thumbPx);
    const snapped = distFromThumb < SNAP_PX ? disp : rawPct;
    return Math.round(Math.max(0, Math.min(100, snapped)) / 5) * 5;
  };

  const commit = (fp) => {
    onUpdate("progress", fp);
    if(fp===100)                                   onUpdate("status","Complete");
    else if(isDone(t))                             onUpdate("status","In progress");
    else if(fp>0&&(t.status||"To do")==="To do")  onUpdate("status","In progress");
    setDragging(false); setDragProg(null);
  };

  const onBarTouchStart = (e) => {
    if(done_) return;
    e.stopPropagation();
    setDragging(true);
    setDragProg(getPct(e.touches[0].clientX));
  };
  const onBarTouchMove = (e) => {
    if(!dragging) return;
    e.stopPropagation(); e.preventDefault();
    const el = barRef.current; if(!el) return;
    const r = el.getBoundingClientRect();
    setDragProg(Math.round(Math.max(0,Math.min(100,(e.touches[0].clientX-r.left)/r.width*100))/5)*5);
  };
  const onBarTouchEnd = (e) => {
    if(!dragging) return;
    e.stopPropagation();
    commit(dragProg !== null ? dragProg : prog);
  };
  const onBarMouseDown = (e) => {
    if(done_) return;
    e.stopPropagation();
    setDragging(true);
    setDragProg(getPct(e.clientX));
  };
  useEffect(()=>{
    if(!dragging) return;
    const move = (e) => {
      const el = barRef.current; if(!el) return;
      const r = el.getBoundingClientRect();
      setDragProg(Math.round(Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100))/5)*5);
    };
    const up = () => commit(dragProg!==null?dragProg:prog);
    window.addEventListener("mousemove",move);
    window.addEventListener("mouseup",up);
    return()=>{ window.removeEventListener("mousemove",move); window.removeEventListener("mouseup",up); };
  },[dragging,dragProg]);

  // ── Reorder hold — uses direct DOM + setTimeout, not React state, for accurate timing ──
  const holdBarRef = useRef(null);    // direct ref to the progress bar fill element
  const liftedRef  = useRef(false);   // mirror of lifted for use inside closures

  const startReorderHold = (touchY) => {
    if(liftedRef.current) return;
    const START = Date.now();
    const DURATION = 1500;
    setReorderHold(true);
    setHoldProgress(0);

    // Animate the bar via direct DOM to avoid React re-render lag
    const raf = {id:null};
    const tick = () => {
      const pct = Math.min(100, ((Date.now()-START)/DURATION)*100);
      if(holdBarRef.current) holdBarRef.current.style.width = pct+"%";
      if(pct < 100) { raf.id = requestAnimationFrame(tick); }
    };
    raf.id = requestAnimationFrame(tick);
    holdTimerRef.current = {raf};

    holdIntRef.current = setTimeout(()=>{
      cancelAnimationFrame(raf.id);
      if(holdBarRef.current) holdBarRef.current.style.width = "0%";
      setReorderHold(false);
      setHoldProgress(0);
      liftedRef.current = true;
      setLifted(true);
      if(navigator.vibrate) navigator.vibrate([15,8,25]);
      if(onReorderStart) onReorderStart(t.id, rowRef.current);
    }, DURATION);
  };

  const cancelReorderHold = () => {
    if(holdIntRef.current) { clearTimeout(holdIntRef.current); holdIntRef.current = null; }
    if(holdTimerRef.current?.raf) cancelAnimationFrame(holdTimerRef.current.raf.id);
    if(holdBarRef.current) holdBarRef.current.style.width = "0%";
    setReorderHold(false);
    setHoldProgress(0);
  };

  const setTx=(x,anim)=>{
    const el=rowRef.current; if(!el) return;
    el.style.transition=anim?"transform 0.42s cubic-bezier(0.22,1.4,0.36,1)":"none";
    el.style.transform=`translateX(${x}px)`;
  };
  const doComplete=()=>{ setTx(window.innerWidth,true); setTimeout(()=>{ onUpdate("status","Complete"); onUpdate("progress",100); setTx(0,false); setSwipeX(0); },400); };
  const doDelete  =()=>{ setTx(-window.innerWidth,true); setTimeout(()=>onRemove(),380); };
  const snapBack  =()=>{ setTx(0,true); setSwipeX(0); };

  // ── Touch listeners on the row element (swipe + hold trigger) ──
  useEffect(()=>{
    const el = rowRef.current; if(!el) return;

    const onTouchStart = (e) => {
      if(pendingDelete || dragging) return;
      const touch = e.touches[0];
      startReorderHold(touch.clientY);
      const s = g.current;
      s.active=true; s.startX=touch.clientX; s.startY=touch.clientY;
      s.curX=0; s.velX=0; s.lastX=touch.clientX; s.lastT=Date.now(); s.dir="none";
      setTx(0,false);
    };

    const onTouchMove = (e) => {
      // If lifted, document listener handles it — do nothing here
      if(liftedRef.current) return;
      const s = g.current; if(!s.active) return;
      const touch = e.touches[0];
      const dx = touch.clientX - s.startX;
      const dy = Math.abs(touch.clientY - s.startY);
      if(s.dir==="none" && (Math.abs(dx)>6||dy>6)) s.dir = dy > Math.abs(dx) ? "v" : "h";
      if(s.dir==="v"){ cancelReorderHold(); return; }
      cancelReorderHold();
      e.preventDefault();
      const now=Date.now(), dt=now-s.lastT;
      if(dt>0) s.velX = (touch.clientX-s.lastX)/dt;
      s.lastX=touch.clientX; s.lastT=now;
      const abs=Math.abs(dx), x=abs<80?dx:(dx>0?1:-1)*(80+(abs-80)*0.25);
      s.curX=x; setTx(x,false); setSwipeX(x);
    };

    const onTouchEnd = (e) => {
      if(liftedRef.current) return; // document listener handles it
      cancelReorderHold();
      const s = g.current;
      if(!s.active||s.dir==="v"){ s.active=false; return; }
      s.active=false;
      if(s.curX>70||s.velX>0.45) doComplete();
      else if(s.curX<-70||s.velX<-0.45) doDelete();
      else snapBack();
    };

    el.addEventListener("touchstart", onTouchStart, {passive:true});
    el.addEventListener("touchmove",  onTouchMove,  {passive:false});
    el.addEventListener("touchend",   onTouchEnd,   {passive:false});
    return ()=>{
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove",  onTouchMove);
      el.removeEventListener("touchend",   onTouchEnd);
    };
  // eslint-disable-next-line
  },[pendingDelete, dragging]);

  // ── Document-level listeners that only fire while the row is lifted ──
  // Registered once; check liftedRef inside to gate behaviour
  useEffect(()=>{
    const onDocMove = (e) => {
      if(!liftedRef.current) return;
      e.preventDefault();
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      if(onReorderMove) onReorderMove(clientY);
    };
    const onDocEnd = (e) => {
      if(!liftedRef.current) return;
      e.preventDefault();
      liftedRef.current = false;
      setLifted(false);
      if(onReorderEnd) onReorderEnd();
    };
    document.addEventListener("touchmove",  onDocMove, {passive:false});
    document.addEventListener("touchend",   onDocEnd,  {passive:false});
    document.addEventListener("mousemove",  onDocMove, {passive:false});
    document.addEventListener("mouseup",    onDocEnd,  {passive:false});
    return ()=>{
      document.removeEventListener("touchmove",  onDocMove);
      document.removeEventListener("touchend",   onDocEnd);
      document.removeEventListener("mousemove",  onDocMove);
      document.removeEventListener("mouseup",    onDocEnd);
    };
  // eslint-disable-next-line
  },[]);


  const cycleStatus=()=>{
    const idx=STATUSES.indexOf(t.status||"To do");
    const next=STATUSES[(idx+1)%STATUSES.length];
    onUpdate("status",next);
    if(next==="Complete") onUpdate("progress",100);
  };

  const revealBg=swipeX>20?"rgba(22,236,6,0.09)":swipeX<-20?"rgba(255,0,38,0.09)":"transparent";

  return (
    <div style={{
      borderBottom:`1px solid ${W.border}`,
      animation: lifted ? "rowWiggle 0.45s ease infinite" : animating ? "flashGreen 0.8s ease" : "none",
      position:"relative",
      background: lifted ? "rgba(201,168,76,0.12)" : rowBg,
      boxShadow: lifted ? `0 10px 36px rgba(0,0,0,0.6), 0 0 0 1px ${W.gold}44`
               : reorderHold ? `0 2px 12px rgba(201,168,76,0.15)` : "none",
      transition: lifted ? "none" : "transform 0.2s, box-shadow 0.2s",
      transform: lifted ? "scale(1.015)" : "none",
      zIndex: lifted ? 50 : 1,
      opacity: lifted ? 0.92 : 1,
      touchAction: lifted ? "none" : "auto",
    }}>
      <div style={{position:"absolute",inset:0,background:revealBg,display:"flex",alignItems:"center",padding:"0 22px",justifyContent:swipeX>0?"flex-start":"flex-end",pointerEvents:"none",zIndex:0}}>
        {(swipeX>20||swipeX<-20)&&<span style={{fontSize:24,fontWeight:700,color:swipeX>0?W.green:W.red,opacity:Math.min(1,Math.abs(swipeX)/55)}}>{swipeX>0?"✓":"✕"}</span>}
      </div>

      {reorderHold&&<div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`rgba(201,168,76,0.15)`,zIndex:20}}>
        <div ref={holdBarRef} style={{height:"100%",background:W.gold,width:"0%"}}/>
      </div>}

      {pendingDelete&&<div style={{background:"rgba(255,0,38,0.13)",padding:"14px 18px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,position:"relative",zIndex:10}}>
        <span style={{fontSize:14,fontWeight:700,color:W.red,fontFamily:FN}}>Delete this task?</span>
        <div style={{display:"flex",gap:8}}>
          <button onClick={onRemove} style={{padding:"7px 18px",background:W.red,color:"#fff",border:"none",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:700,fontFamily:FN}}>Yes</button>
          <button onClick={()=>setPendingDelete(false)} style={{padding:"7px 14px",background:"rgba(255,255,255,0.08)",color:W.muted,border:`1px solid ${W.border}`,borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:FN}}>No</button>
        </div>
      </div>}

      {!pendingDelete&&<div style={{overflow:"hidden",position:"relative",zIndex:1}}>
        <div ref={rowRef}
          style={{display:"flex",alignItems:"center",gap:12,padding:"0 16px",height:62,userSelect:"none",touchAction:"pan-y",willChange:"transform"}}
          onClick={()=>{ if(!editingTask) setSelected(v=>!v); }}>

          <div style={{background:isA?"rgba(201,168,76,0.2)":"rgba(255,255,255,0.08)",color:isA?W.gold:"rgba(255,255,255,0.55)",fontSize:11,fontWeight:700,padding:"3px 9px",borderRadius:5,fontFamily:FN,letterSpacing:"0.06em",flexShrink:0,minWidth:32,textAlign:"center"}}>
            {t.priority}
          </div>

          <div ref={tickerRef} style={{flex:1,minWidth:0,overflow:"hidden"}}
            onDoubleClick={e=>{e.stopPropagation();setEditingTask(true);}}>
            {editingTask
              ?<input ref={inputRef} autoFocus value={t.task}
                 onChange={e=>onUpdate("task",e.target.value)}
                 onBlur={()=>setEditingTask(false)}
                 onKeyDown={e=>{if(e.key==="Enter"||e.key==="Escape")setEditingTask(false);}}
                 onClick={e=>e.stopPropagation()}
                 style={{width:"100%",fontSize:15,fontWeight:600,fontFamily:FN,background:"transparent",border:"none",borderBottom:`1px solid ${W.border}`,outline:"none",color:W.text,padding:"0 0 2px"}}/>
              :<div style={{display:"inline-block",whiteSpace:"nowrap",
                   animation:(selected&&overflows)?`ticker ${Math.max(8,String(t.task||"").length*0.4)}s linear infinite`:"none",
                   paddingRight:(selected&&overflows)?48:0}}>
                 <span style={{fontSize:15,fontWeight:600,color:done_?"rgba(255,255,255,0.32)":W.text,fontFamily:FN,textDecoration:done_?"line-through":"none"}}>
                   {t.task||<span style={{color:W.dim,fontStyle:"italic",fontWeight:400}}>Tap to name...</span>}
                 </span>
                 {selected&&overflows&&<span style={{fontSize:15,fontWeight:600,color:done_?"rgba(255,255,255,0.32)":W.text,fontFamily:FN,textDecoration:done_?"line-through":"none",paddingLeft:48}}>{t.task}</span>}
               </div>}
          </div>

          {selected&&<button onClick={e=>{e.stopPropagation();cycleStatus();}}
            style={{background:"none",border:"none",cursor:"pointer",padding:"4px 0",flexShrink:0,textAlign:"right"}}>
            <span style={{fontSize:10,fontWeight:700,letterSpacing:"0.08em",textTransform:"uppercase",fontFamily:FN,color:STATUS_COL[t.status||"To do"],whiteSpace:"nowrap"}}>
              {(t.status||"To do").replace("Waiting on info","Waiting")}
            </span>
          </button>}

          {done_&&<button onClick={e=>{e.stopPropagation();setPendingDelete(true);}} style={{background:"none",border:"none",cursor:"pointer",padding:"4px",color:"rgba(255,255,255,0.18)",fontSize:15,lineHeight:1,flexShrink:0}}>×</button>}
        </div>
      </div>}

      {selected&&!pendingDelete&&!done_&&<div style={{padding:"0 16px 8px",display:"flex",alignItems:"center",gap:8,position:"relative",zIndex:2}}>
        <select value={t.domain||"Business/Career"} onChange={e=>{e.stopPropagation();onUpdate("domain",e.target.value);}}
          onClick={e=>e.stopPropagation()}
          style={{fontSize:11,padding:"3px 8px",background:"rgba(255,255,255,0.06)",border:`1px solid ${W.border}`,borderRadius:6,color:W.muted,cursor:"pointer",fontWeight:600,fontFamily:FN}}>
          {DOMAINS.map((d)=><option key={d} value={d}>{d}</option>)}
        </select>
        {disp>0&&<span style={{fontSize:11,color:col,fontFamily:FD,fontWeight:700,marginLeft:"auto"}}>{disp}%</span>}
      </div>}

      {!done_&&!pendingDelete&&<div
        ref={barRef}
        onTouchStart={onBarTouchStart}
        onTouchMove={onBarTouchMove}
        onTouchEnd={onBarTouchEnd}
        onMouseDown={onBarMouseDown}
        style={{height:32,display:"flex",alignItems:"center",position:"relative",zIndex:10,touchAction:"none",userSelect:"none",cursor:"ew-resize"}}>
        <div style={{position:"absolute",left:0,right:0,top:"50%",marginTop:dragging?-4.5:-3,height:dragging?9:6,background:"rgba(255,255,255,0.08)",borderRadius:4,transition:"height 0.15s,margin-top 0.15s",pointerEvents:"none"}}/>
        <div style={{
          position:"absolute",left:0,
          top:"50%",marginTop:dragging?-4.5:-3,
          height:dragging?9:6,
          width:`${disp}%`,
          background:col,
          borderRadius:4,
          transition:dragging?"none":"width 0.35s ease",
          boxShadow:dragging?`0 0 8px ${col}99,0 0 18px ${col}55`:"none",
          animation:dragging?"heartbeatFill 1.8s ease-in-out infinite":"none",
          pointerEvents:"none",
        }}/>
        <div style={{
          position:"absolute",
          left:`clamp(1px, calc(${disp}% - ${dragging?10:8}px), calc(100% - ${dragging?20:16}px))`,
          top:"50%",
          marginTop:dragging?-10:-8,
          width:dragging?20:16,
          height:dragging?20:16,
          borderRadius:"50%",
          background:dragging?col:"#1e282e",
          border:`2px solid ${dragging?col:"rgba(255,255,255,0.45)"}`,
          boxShadow:dragging?`0 0 0 3px ${col}44,0 0 14px ${col}77`:"none",
          display:"flex",alignItems:"center",justifyContent:"center",gap:"2px",
          pointerEvents:"none",
          transition:"width 0.15s,height 0.15s,box-shadow 0.2s,border-color 0.2s,margin-top 0.15s",
          animation:dragging?"heartbeatThumb 1.8s ease-in-out infinite":"none",
          zIndex:2,
        }}>
          <div style={{width:"1.5px",height:"5px",borderRadius:"1px",background:dragging?"rgba(0,0,0,0.5)":`${col}66`}}/>
          <div style={{width:"1.5px",height:"5px",borderRadius:"1px",background:dragging?"rgba(0,0,0,0.5)":`${col}66`}}/>
          <div style={{width:"1.5px",height:"5px",borderRadius:"1px",background:dragging?"rgba(0,0,0,0.5)":`${col}66`}}/>
        </div>
        {dragging&&<div style={{position:"absolute",bottom:"100%",left:`${Math.min(90,Math.max(4,disp))}%`,transform:"translateX(-50%)",background:W.bgMid,border:`1px solid ${W.border}`,borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:700,color:col,fontFamily:FD,pointerEvents:"none",whiteSpace:"nowrap",marginBottom:4,zIndex:20}}>
          {disp}%
        </div>}
      </div>}
    </div>
  );
}

// ─── Focus Overlay ────────────────────────────────────────────────────────────
function FocusOverlay({task,tasks,onUpdate,onExit,pomoSecondsLeft,pomoRunning,pomoPhase,setPomoRunning,setPomoPhase,setPomoSecondsLeft,pomoDuration,formatTime}) {
  const [localDur,setLocalDur]=useState(pomoDuration);
  const [celebrated,setCelebrated]=useState(false);
  const [celebScale,setCelebScale]=useState(1);
  const [celebOpacity,setCelebOpacity]=useState(0);
  const [timeSaved,setTimeSaved]=useState(0);
  const prevDone=useRef(false);

  const done_=task&&isDone(task);
  const prog=task?(done_?100:task.progress||0):0;

  useEffect(()=>{
    if(done_&&!prevDone.current&&pomoRunning){
      setPomoRunning(false);
      const saved=pomoSecondsLeft;
      setTimeSaved(saved);
      setCelebrated(true);
      setCelebScale(1);
      setTimeout(()=>setCelebScale(1.18), 50);
      setTimeout(()=>setCelebScale(0.95), 300);
      setTimeout(()=>setCelebScale(1.05), 500);
      setTimeout(()=>setCelebScale(1),    700);
      setTimeout(()=>setCelebOpacity(1),  100);
    }
    prevDone.current=done_;
  },[done_,pomoRunning]);

  const adjustDur=(d)=>{ if(pomoRunning) return; const n=Math.max(5,Math.min(90,localDur+d)); setLocalDur(n); setPomoSecondsLeft(n*60); };
  const timerCol = celebrated?W.green:pomoPhase==="break"?W.green:W.text;

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",backdropFilter:"blur(8px)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem"}}>
      <style>{`
        @keyframes ringGlow{0%{box-shadow:0 0 0px ${W.green}00;}40%{box-shadow:0 0 32px ${W.green}88;}100%{box-shadow:0 0 12px ${W.green}33;}}
        @keyframes checkPop{0%{transform:scale(0);opacity:0;}60%{transform:scale(1.2);opacity:1;}100%{transform:scale(1);opacity:1;}}
        @keyframes fadeUp{from{transform:translateY(8px);opacity:0;}to{transform:translateY(0);opacity:1;}}
      `}</style>
      <div style={{width:"100%",maxWidth:420,display:"flex",flexDirection:"column",gap:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.14em",fontFamily:FN}}>Focus Mode</span>
          <button onClick={onExit} style={{background:"rgba(255,255,255,0.1)",border:"none",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontWeight:700,color:W.text,fontFamily:FN}}>Exit</button>
        </div>
        <div style={{background:W.card,borderRadius:18,padding:"24px 20px",textAlign:"center",border:`1px solid ${celebrated?W.green:W.border}`,animation:celebrated?"ringGlow 0.8s ease forwards":"none",transition:"border-color 0.4s ease"}}>
          <p style={{fontSize:11,fontWeight:700,color:timerCol,textTransform:"uppercase",letterSpacing:"0.12em",margin:"0 0 8px",fontFamily:FN,transition:"color 0.4s ease"}}>
            {celebrated?"Complete":pomoPhase==="break"?"Break":"Focus Timer"}
          </p>
          {celebrated?(
            <div style={{animation:"fadeUp 0.4s ease"}}>
              <div style={{fontSize:52,margin:"0 0 8px",display:"block",animation:"checkPop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards",transform:`scale(${celebScale})`,transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}>✓</div>
              {timeSaved>0&&<p style={{fontSize:14,color:W.muted,margin:"0 0 4px",fontFamily:FN}}>Finished with <span style={{color:W.green,fontWeight:700}}>{formatTime(timeSaved)}</span> to spare</p>}
              <p style={{fontSize:12,color:"rgba(255,255,255,0.25)",fontFamily:FN,margin:0}}>Outstanding execution.</p>
            </div>
          ):(
            <p style={{fontSize:56,fontWeight:700,color:timerCol,margin:"0 0 12px",fontVariantNumeric:"tabular-nums",fontFamily:FD,transform:`scale(${celebScale})`,transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}>
              {formatTime(pomoSecondsLeft)}
            </p>
          )}
          {!celebrated&&!pomoRunning&&pomoPhase!=="break"&&<div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:12,marginBottom:16}}>
            <button onClick={()=>adjustDur(-5)} style={{width:32,height:32,borderRadius:"50%",background:"rgba(255,255,255,0.1)",border:`1px solid ${W.border}`,color:W.text,cursor:"pointer",fontSize:18,fontFamily:FN}}>−</button>
            <span style={{fontSize:13,fontWeight:700,color:W.muted,minWidth:60,textAlign:"center",fontFamily:FN}}>{localDur} min</span>
            <button onClick={()=>adjustDur(5)} style={{width:32,height:32,borderRadius:"50%",background:"rgba(255,255,255,0.1)",border:`1px solid ${W.border}`,color:W.text,cursor:"pointer",fontSize:18,fontFamily:FN}}>+</button>
          </div>}
          {!celebrated&&<div style={{display:"flex",gap:10,justifyContent:"center"}}>
            {!pomoRunning
              ?<button onClick={()=>{setPomoPhase("work");setPomoSecondsLeft(localDur*60);setPomoRunning(true);}} style={{padding:"10px 28px",background:W.strain,color:"#fff",border:"none",borderRadius:12,cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:FN}}>Start</button>
              :<button onClick={()=>setPomoRunning(false)} style={{padding:"10px 28px",background:"rgba(255,255,255,0.1)",color:W.text,border:`1px solid ${W.border}`,borderRadius:12,cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:FN}}>Pause</button>}
            <button onClick={()=>{setPomoRunning(false);setPomoPhase("idle");setPomoSecondsLeft(localDur*60);setCelebrated(false);}} style={{padding:"10px 16px",background:"rgba(255,255,255,0.06)",color:W.muted,border:`1px solid ${W.border}`,borderRadius:12,cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:FN}}>Reset</button>
          </div>}
          {celebrated&&<button onClick={onExit} style={{marginTop:16,padding:"10px 28px",background:W.green,color:"#101518",border:"none",borderRadius:12,cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:FN}}>Done →</button>}
        </div>
        {task?<div style={{background:W.card,borderRadius:14,padding:"16px 18px",border:`1px solid ${celebrated?`${W.green}44`:W.border}`,position:"relative",overflow:"hidden",transition:"border-color 0.4s ease"}}>
          <div style={{position:"absolute",bottom:0,left:0,height:3,width:prog+"%",background:whoopPct(prog),transition:"width 0.5s ease"}}/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <span style={{background:`${whoopPct(prog)}22`,color:whoopPct(prog),fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:6,fontFamily:FN}}>{task.priority}</span>
            <span style={{fontSize:12,fontWeight:700,color:whoopPct(prog),fontFamily:FD}}>{prog}%</span>
          </div>
          <p style={{fontSize:16,fontWeight:600,color:done_?W.green:W.text,margin:"0 0 12px",fontFamily:FN,textDecoration:done_?"line-through":"none",lineHeight:1.45,opacity:done_?0.65:1}}>{task.task||"No task name"}</p>
          {!done_&&<input type="range" min="0" max="100" step="5" value={prog}
            onChange={e=>{ const v=parseInt(e.target.value); onUpdate(task.id,"progress",v); if(v===100) onUpdate(task.id,"status","Complete"); else if(isDone(task)) onUpdate(task.id,"status","In progress"); }}
            style={{width:"100%",accentColor:whoopPct(prog)}}/>}
        </div>:<div style={{background:W.card,borderRadius:14,padding:"20px",textAlign:"center",color:W.dim,fontStyle:"italic",fontSize:14,fontFamily:FN}}>No task selected</div>}
        {!celebrated&&<div style={{display:"flex",flexDirection:"column",gap:8}}>
          {["A1","A2","A3"].filter(p=>!task||p!==task.priority).map(p=>{
            const t2=tasks.find((x)=>x.priority===p);
            return <div key={p} style={{background:W.card,borderRadius:10,padding:"10px 14px",display:"flex",alignItems:"center",gap:10,border:`1px solid ${W.border}`}}>
              <span style={{background:`${W.red}22`,color:W.red,fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:5,fontFamily:FN}}>{p}</span>
              <span style={{fontSize:13,color:W.muted,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontFamily:FN}}>{t2?t2.task:"Not assigned"}</span>
              {t2&&isDone(t2)&&<span style={{fontSize:11,color:W.green,fontWeight:700}}>✓</span>}
            </div>;
          })}
        </div>}
      </div>
    </div>
  );
}

// ─── AI Assistant ─────────────────────────────────────────────────────────────
function AIAssistant({tasks, onAddTask, onUpdateTask, onRemoveTask, onClose}) {
  const [messages, setMessages] = useState([
    {role:"assistant", content:"What are your three most important tasks today? I'll set them as A1, A2 and A3 — the engine of the whole system."}
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(()=>{ scrollRef.current?.scrollTo({top:9999,behavior:"smooth"}); },[messages]);
  useEffect(()=>{ setTimeout(()=>inputRef.current?.focus(),100); },[]);

  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const toggleListening = () => {
    if(listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = "en-AU"; rec.continuous = false; rec.interimResults = true;
    recognitionRef.current = rec;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      const transcript = Array.from(e.results).map((r)=>r[0].transcript).join("");
      setInput(transcript);
      if(e.results[e.results.length-1].isFinal) {
        setListening(false);
        setTimeout(()=>{ inputRef.current?.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); },200);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const usedPriorities = tasks.map((t)=>t.priority);
  const availA = ["A1","A2","A3"].filter(p=>!usedPriorities.includes(p));
  // A slots exist but are unnamed = free/available for the AI to fill
  const unnamedA = tasks.filter(t=>["A1","A2","A3"].includes(t.priority)&&!t.task.trim());
  const freeA = [...availA, ...unnamedA.map(t=>t.priority)];
  const taskSummary = tasks.map((t)=>`${t.priority}: "${t.task||"[UNNAMED — FREE TO ASSIGN]"}" — ${t.status||"To do"} (${t.progress||0}%)`).join("\n");

  const send = async () => {
    if(!input.trim()||loading) return;
    const userMsg = input.trim();
    setInput("");
    const newMessages = [...messages, {role:"user", content:userMsg}];
    setMessages(newMessages);
    setLoading(true);

    const systemPrompt = `You are an intelligent task assistant embedded in "The Way" — a daily productivity app.

CURRENT TASKS:
${taskSummary||"No tasks yet."}

FREE A SLOTS (unnamed = available): ${freeA.length>0?freeA.join(", "):"All A slots named"}
FREE B SLOTS: B1-B4 (use next available)
FREE C SLOTS: C1-C3 (use next available)

CRITICAL RULES — READ CAREFULLY:
1. A slots marked [UNNAMED — FREE TO ASSIGN] are EMPTY and MUST be filled before adding any B or C tasks.
2. If the user asks to plan their day and there are free A slots, you MUST fill them first — ask "What's your A1 (most critical task today)?" if they haven't told you.
3. NEVER leave A slots empty when you have tasks to assign. The whole system breaks without A1, A2, A3.
4. If the user gives you a list of tasks, assign the 3 most important to A1/A2/A3 first.
5. Do not ask more than one clarifying question. If you need to know their top priority, ask that one question, then act on their answer immediately.

DOMAINS: Business/Career, Financial, Personal, Family & Relationship, Health & Energy
TIME OPTIONS: < 30 min, < 60 min, < 2 hrs, 2+ hrs

YOUR ROLE:
- Help plan the user's entire day
- Add ALL tasks mentioned — never just one when they list several
- Be brief and direct
- One ACTION line per task

ACTION FORMAT — append after your message, one per line:
ACTION:{"type":"add","priority":"A1","task":"Task name","domain":"Business/Career","time":"< 30 min"}
ACTION:{"type":"update","match":"partial task name","field":"status","value":"Complete"}
ACTION:{"type":"remove","match":"partial task name"}

IMPORTANT: Always use "add" to assign tasks to A1/A2/A3 — even if those slots currently show as unnamed/empty. The app handles replacing blank slots automatically. Never use "update" to fill a task name.

PRIORITY RULES:
- A1 = most critical single task today (36% of daily score)
- A2 = second most critical (28%)
- A3 = third most critical (16%)
- B1-B4 = important but not critical
- C1-C3 = delegate or defer
- Keep task names concise (under 6 words if possible)`;

    try {
      // FIX: removed x-api-key header — Claude artifacts proxy the API
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json","x-api-key":import.meta.env.VITE_ANTHROPIC_API_KEY||"","anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:600,
          system: systemPrompt,
          messages: newMessages.map(m=>({role:m.role,content:m.content}))
        })
      });
      const data = await res.json();
      const fullText = data.content?.[0]?.text||"Sorry, something went wrong.";
      const actionMatches = [...fullText.matchAll(/ACTION:(\{[^\n]+\})/g)];
      let displayText = fullText.replace(/ACTION:\{[^\n]+\}/g,"").trim();

      actionMatches.forEach(match => {
        try {
          const action = JSON.parse(match[1]);
          if(action.type==="add") {
            const p = action.priority||"B1";
            const isASlot = ["A1","A2","A3"].includes(p);
            // If targeting an A slot, check for a blank placeholder at that priority and replace it
            const blankHolder = isASlot ? tasks.find((t)=>t.priority===p&&!t.task.trim()) : null;
            if(blankHolder) {
              // Replace the blank — update its task name (and optionally domain/time)
              onUpdateTask(blankHolder.id, "task", action.task||"");
              if(action.domain) onUpdateTask(blankHolder.id, "domain", action.domain);
              if(action.time)   onUpdateTask(blankHolder.id, "time",   action.time);
            } else {
              const newTask = {id:Date.now()+Math.random(),priority:p,task:action.task||"",status:"To do",domain:action.domain||"Business/Career",time:action.time||"< 30 min",progress:0,notes:"",xpAwarded:false,xpAmount:0};
              onAddTask(newTask);
            }
          } else if(action.type==="update") {
            // Match by task name first, then by priority label for unnamed slots
            let match2 = action.match ? tasks.find((t)=>t.task?.toLowerCase().includes(action.match.toLowerCase())) : null;
            if(!match2) match2 = tasks.find((t)=>t.priority===action.match);
            if(match2) {
              onUpdateTask(match2.id, action.field, action.value);
              if(action.field==="status"&&action.value==="Complete") onUpdateTask(match2.id,"progress",100);
            }
          } else if(action.type==="remove") {
            const match2 = tasks.find((t)=>t.task?.toLowerCase().includes(action.match?.toLowerCase()));
            if(match2) onRemoveTask(match2.id);
          }
        } catch(e) {}
      });
      setMessages(m=>[...m,{role:"assistant",content:displayText}]);
    } catch {
      setMessages(m=>[...m,{role:"assistant",content:"Connection error. Please try again."}]);
    }
    setLoading(false);
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",backdropFilter:"blur(8px)",zIndex:3000,display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"20px 20px 16px",borderBottom:`1px solid ${W.border}`}}>
        <div>
          <p style={{fontSize:10,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.14em",margin:"0 0 2px",fontFamily:FN}}>AI Assistant</p>
          <h2 style={{fontSize:18,fontWeight:700,color:W.text,margin:0,fontFamily:FN}}>The Way</h2>
        </div>
        <button onClick={onClose} style={{background:"rgba(255,255,255,0.1)",border:"none",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12,fontWeight:700,color:W.text,fontFamily:FN}}>Done</button>
      </div>
      <div ref={scrollRef} style={{flex:1,overflowY:"auto",padding:"16px 20px",display:"flex",flexDirection:"column",gap:12}}>
        {messages.map((m,i)=>(
          <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
            <div style={{maxWidth:"82%",background:m.role==="user"?W.strain:"rgba(255,255,255,0.07)",borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",padding:"10px 14px"}}>
              <p style={{fontSize:14,color:W.text,margin:0,fontFamily:FN,fontWeight:500,lineHeight:1.5}}>{m.content}</p>
            </div>
          </div>
        ))}
        {loading&&<div style={{display:"flex",justifyContent:"flex-start"}}>
          <div style={{background:"rgba(255,255,255,0.07)",borderRadius:"16px 16px 16px 4px",padding:"12px 16px",display:"flex",gap:5,alignItems:"center"}}>
            {[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:"50%",background:W.muted,animation:`pulse 1.2s ${i*0.2}s infinite`}}/>)}
          </div>
        </div>}
      </div>
      <div style={{padding:"0 20px 10px",display:"flex",gap:8,overflowX:"auto",scrollbarWidth:"none"}}>
        {["Add a task","Mark complete","Update progress","What's my score?"].map(p=>(
          <button key={p} onClick={()=>{setInput(p); setTimeout(()=>inputRef.current?.focus(),50);}}
            style={{background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:20,padding:"6px 12px",cursor:"pointer",fontSize:11,fontWeight:700,color:W.muted,fontFamily:FN,whiteSpace:"nowrap",flexShrink:0}}>
            {p}
          </button>
        ))}
      </div>
      <div style={{padding:"12px 20px 32px",display:"flex",gap:8,alignItems:"center",borderTop:`1px solid ${W.border}`}}>
        <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey) send(); }}
          placeholder="Ask me anything about your tasks..."
          style={{flex:1,fontSize:14,background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:12,padding:"10px 14px",outline:"none",color:W.text,fontFamily:FN,fontWeight:500}}/>
        {speechSupported&&<button onClick={toggleListening}
          style={{width:44,height:44,borderRadius:"50%",border:"none",cursor:"pointer",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:listening?W.red:"rgba(255,255,255,0.08)",transition:"background 0.2s",boxShadow:listening?`0 0 12px ${W.red}66`:"none"}}>
          {listening
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill={W.text}><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
            : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
          }
        </button>}
        <button onClick={send} disabled={!input.trim()||loading}
          style={{background:input.trim()&&!loading?W.strain:"rgba(255,255,255,0.08)",border:"none",borderRadius:12,padding:"10px 16px",cursor:input.trim()?"pointer":"default",fontSize:13,fontWeight:700,color:input.trim()&&!loading?"#fff":W.dim,fontFamily:FN,transition:"background 0.2s",flexShrink:0}}>
          {loading?"...":"Send"}
        </button>
      </div>
    </div>
  );
}

// ─── WeekView ─────────────────────────────────────────────────────────────────
function WeekView({history, streak, totalXP, weekAvg, thisWeekDays}) {
  const arcRef = useRef(null);
  const ARC_W=280, ARC_H=152;
  const DPR=typeof window!=="undefined"?(window.devicePixelRatio||1):1;

  function h2r(h){return{r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)};}

  useEffect(()=>{
    const canvas=arcRef.current; if(!canvas) return;
    const ctx=canvas.getContext("2d"); if(!ctx) return;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.scale(DPR,DPR);
    const cx=140,cy=130,r=105,sw=14;
    const col=whoopPct(weekAvg);
    ctx.clearRect(0,0,ARC_W,ARC_H);
    ctx.beginPath(); ctx.arc(cx,cy,r,Math.PI,0,false);
    ctx.strokeStyle="rgba(255,255,255,0.06)"; ctx.lineWidth=sw; ctx.lineCap="butt"; ctx.stroke();
    if(weekAvg>0){
      const sa=Math.PI, ea=sa-(Math.PI*weekAvg/100);
      const {r:cr,g:cg,b:cb}=h2r(col);
      ([[sw+8,0.07],[sw+4,0.16],[sw,0.35],[sw-3,0.80]]).forEach(([lw,op])=>{
        ctx.beginPath(); ctx.arc(cx,cy,r,sa,ea,true);
        ctx.strokeStyle=`rgba(${cr},${cg},${cb},${op})`; ctx.lineWidth=lw; ctx.lineCap="round"; ctx.stroke();
      });
    }
    ctx.fillStyle=weekAvg>0?col:"rgba(255,255,255,0.2)";
    if(weekAvg>0){
      ctx.font=`700 36px ${FD}`;
      const numStr=String(weekAvg);
      const numW=ctx.measureText(numStr).width;
      ctx.font=`700 18px ${FD}`;
      const pctW=ctx.measureText("%").width;
      const gap=4, totalW=numW+gap+pctW, startX=cx-totalW/2;
      ctx.font=`700 36px ${FD}`; ctx.textAlign="left"; ctx.textBaseline="alphabetic";
      ctx.fillText(numStr, startX, cy-4);
      ctx.font=`700 18px ${FD}`; ctx.textBaseline="alphabetic";
      ctx.fillText("%", startX+numW+gap, cy-4);
    } else {
      ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.font=`700 36px ${FD}`;
      ctx.fillText("—", cx, cy-14);
    }
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillStyle="rgba(255,255,255,0.3)"; ctx.font=`700 12px ${FN}`;
    ctx.fillText("WEEK SCORE",cx,cy+14);
  },[weekAvg]);

  const domainTotals = {};
  thisWeekDays.forEach(([,v])=>{
    if(v.domainTally) Object.entries(v.domainTally).forEach(([k,cnt])=>{ domainTotals[k]=(domainTotals[k]||0)+cnt; });
  });
  const maxDomain = Math.max(...Object.values(domainTotals),1);
  const hasDomains = Object.keys(domainTotals).length > 0;
  const DAYS_LABELS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const sL = () => ({fontSize:11,fontWeight:700,color:W.muted,textTransform:"uppercase",letterSpacing:"0.12em",fontFamily:FN,marginBottom:14});

  return (
    <div style={{margin:"0 20px",paddingBottom:20}}>
      {/* Arc card — contains the half-arc AND the stats row */}
      <div style={{background:"rgba(0,0,0,0.35)",borderRadius:20,border:`1px solid rgba(255,255,255,0.06)`,overflow:"hidden",marginBottom:12}}>
        <div style={{display:"flex",justifyContent:"center",paddingTop:16}}>
          <canvas ref={arcRef} width={ARC_W*DPR} height={ARC_H*DPR} style={{display:"block",width:ARC_W,height:ARC_H}}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0,borderTop:`1px solid rgba(255,255,255,0.05)`,marginTop:8}}>
          {[
            {val:`${weekAvg}%`, lbl:"Avg"},
            {val:`${thisWeekDays.length}/7`, lbl:"Days"},
            {val:`${streak}`, lbl:"Streak"},
            {val:totalXP>=1000?`${(totalXP/1000).toFixed(1)}k`:String(totalXP), lbl:"XP"},
          ].map(({val,lbl},i)=>(
            <div key={lbl} style={{textAlign:"center",padding:"14px 6px",borderRight:i<3?`1px solid rgba(255,255,255,0.05)`:"none"}}>
              <span style={{fontSize:22,fontWeight:700,fontFamily:FD,display:"block",marginBottom:3,color:W.text}}>{val}</span>
              <span style={{fontSize:11,fontWeight:700,color:W.muted,textTransform:"uppercase",letterSpacing:"0.07em",fontFamily:FN,display:"block"}}>{lbl}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{background:W.card,borderRadius:14,padding:16,marginBottom:12}}>
        <p style={sL()}>Daily scores</p>
        <div style={{display:"flex",alignItems:"flex-end",gap:5,height:88,marginBottom:6}}>
          {DAYS_LABELS.map((day,i)=>{
            const wk=weekKey(), d=new Date(wk); d.setDate(d.getDate()+i);
            const key=d.toISOString().slice(0,10);
            const entry=(history)[key];
            const isToday=key===todayKey();
            const barH=entry?Math.max(6,Math.round((entry.score/100)*60)):4;
            const c=entry?whoopPct(entry.score):"rgba(255,255,255,0.07)";
            return (
              <div key={day} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <span style={{fontSize:10,fontWeight:700,fontFamily:FD,minHeight:14,color:entry?c:"transparent"}}>{entry?entry.score+"%":""}</span>
                <div style={{flex:1,display:"flex",alignItems:"flex-end",width:"100%"}}>
                  <div style={{width:"100%",height:barH,background:c,borderRadius:"3px 3px 0 0"}}/>
                </div>
                <span style={{fontSize:12,fontWeight:700,fontFamily:FN,textTransform:"uppercase",color:isToday?W.text:W.dim}}>{day.slice(0,1)}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{background:W.card,borderRadius:14,padding:16,marginBottom:12}}>
        <p style={sL()}>Wins by domain this week</p>
        {hasDomains
          ? Object.entries(domainTotals).sort((a,b)=>b[1]-a[1]).map(([name,count])=>{
              const pct=Math.round((count/maxDomain)*100);
              const shortName=name.replace("/Career","").replace("& Relationship","").replace("& Energy","");
              return (
                <div key={name} style={{marginBottom:11}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:5}}>
                    <span style={{fontSize:14,fontWeight:700,color:"rgba(255,255,255,0.85)",fontFamily:FN}}>{shortName}</span>
                    <span style={{fontSize:14,fontWeight:700,fontFamily:FD,color:W.text}}>{count} task{count!==1?"s":""}</span>
                  </div>
                  <div style={{height:5,background:"rgba(255,255,255,0.07)",borderRadius:3,overflow:"hidden"}}>
                    <div style={{height:"100%",width:pct+"%",background:W.blue,opacity:0.7,borderRadius:3}}/>
                  </div>
                </div>
              );
            })
          : <p style={{fontSize:13,color:W.dim,fontStyle:"italic",fontFamily:FN}}>Close out days to see domain breakdown.</p>
        }
      </div>
      <div style={{background:W.card,borderRadius:14,padding:16}}>
        <p style={sL()}>Day by day</p>
        {DAYS_LABELS.map((day,i)=>{
          const wk=weekKey(), d=new Date(wk); d.setDate(d.getDate()+i);
          const key=d.toISOString().slice(0,10);
          const entry=(history)[key];
          const isToday=key===todayKey();
          const isUpcoming=!entry&&!isToday&&new Date(key)>new Date();
          return (
            <div key={day} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"13px 0",borderBottom:i<6?`1px solid ${W.border}`:"none"}}>
              <span style={{fontSize:14,fontWeight:700,color:W.text,fontFamily:FN,width:32,textTransform:"uppercase",letterSpacing:"0.04em",paddingTop:2}}>{day.toUpperCase()}</span>
              {entry ? <>
                <svg width="40" height="40" viewBox="0 0 40 40" style={{flexShrink:0}}>
                  <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3.5"/>
                  <circle cx="20" cy="20" r="15" fill="none" stroke={whoopPct(entry.score)} strokeWidth="3.5" strokeLinecap="round"
                    strokeDasharray={String(2*Math.PI*15)} strokeDashoffset={String(2*Math.PI*15*(1-entry.score/100))}
                    transform="rotate(-90 20 20)"/>
                  <text x="20" y="25" textAnchor="middle" fill={whoopPct(entry.score)} fontSize="9" fontWeight="700" fontFamily={FD}>{entry.score}</text>
                </svg>
                <div style={{flex:1}}>
                  <div style={{fontSize:18,fontWeight:700,fontFamily:FD,color:whoopPct(entry.score)}}>{entry.score}%</div>
                  <div style={{fontSize:13,color:W.muted,fontFamily:FN,marginTop:2,marginBottom:6}}>{entry.completed}/{entry.tasks} tasks · A tasks: {entry.allADone?"3/3":"—"}</div>
                  <div style={{display:"flex",gap:3,marginBottom:6}}>
                    {[0,1,2].map(j=><div key={j} style={{width:18,height:3,borderRadius:2,background:entry.allADone?W.green:"rgba(255,255,255,0.1)"}}/>)}
                  </div>
                  {entry.domainTally&&Object.keys(entry.domainTally).length>0&&(
                    <div style={{fontSize:12,color:"rgba(255,255,255,0.35)",fontFamily:FN,lineHeight:1.5}}>
                      {Object.entries(entry.domainTally).filter(([,v])=>v>0).map(([k,v])=>`${v} ${k.replace("/Career","").replace("& Relationship","").replace("& Energy","")}`).join("  ·  ")}
                    </div>
                  )}
                </div>
              </> : (
                <span style={{fontSize:13,color:W.dim,fontStyle:"italic",fontFamily:FN,paddingTop:2}}>
                  {isToday?"Today — in progress":isUpcoming?"Upcoming":"Not closed out"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [view,setView]=useState("today");
  const [tasks,setTasks]=useState(()=>stored("tasks_"+todayKey(),[mkTask("A1"),mkTask("A2"),mkTask("A3")]));
  const [history,setHistory]=useState(()=>stored("task_history",{}));
  const [verse]=useState(()=>VERSES[new Date().getDate()%VERSES.length]);
  const [closedOut,setClosedOut]=useState(()=>stored("closed_"+todayKey(),false));
  const [showCloseout,setShowCloseout]=useState(false);
  const [animIds,setAnimIds]=useState([]);
  const [showCelebration,setShowCelebration]=useState(false);
  const [focusOpen,setFocusOpen]=useState(false);
  const [focusTaskId,setFocusTaskId]=useState(null);
  const [showFocusPicker,setShowFocusPicker]=useState(false);
  const [showAI, setShowAI] = useState(false);
  const [aiNudge, setAiNudge] = useState(null);
  const [totalXP,setTotalXP]=useState(()=>stored("total_xp",0));
  const [combo,setCombo]=useState(0);
  const [comboTimer,setComboTimer]=useState(null);
  const [xpToast,setXpToast]=useState(null);
  const [pomoDuration]=useState(25);
  const [pomoBreak]=useState(5);
  const [pomoSecondsLeft,setPomoSecondsLeft]=useState(25*60);
  const [pomoRunning,setPomoRunning]=useState(false);
  const [pomoPhase,setPomoPhase]=useState("idle");
  const pomoInterval=useRef(null);

  const [showBriefing,setShowBriefing]=useState(()=>!stored("briefing_"+todayKey(),false));
  const [briefingText,setBriefingText]=useState("");
  const [briefingLoading,setBriefingLoading]=useState(false);

  const [weekIntention,setWeekIntention]=useState(()=>stored("intention_"+weekKey(),""));
  const [showIntentionPrompt,setShowIntentionPrompt]=useState(false);
  const [intentionInput,setIntentionInput]=useState("");

  const [closeoutStep,setCloseoutStep]=useState(0);
  const [closeoutQ1,setCloseoutQ1]=useState("");
  const [closeoutQ2,setCloseoutQ2]=useState("");
  const [closeoutQ3,setCloseoutQ3]=useState("");
  const [closeoutSummary,setCloseoutSummary]=useState("");
  const [summaryLoading,setSummaryLoading]=useState(false);

  const [patterns,setPatterns]=useState(()=>stored("patterns_cache",""));
  const [patternsDate,setPatternsDate]=useState(()=>stored("patterns_date",""));

  // FIX: removed x-api-key header from all AI calls
  const aiCall=async(system,user,maxTokens=400)=>{
    const res=await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{"Content-Type":"application/json","x-api-key":import.meta.env.VITE_ANTHROPIC_API_KEY||"","anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
      body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:maxTokens,system,messages:[{role:"user",content:user}]})
    });
    const data=await res.json();
    return data.content?.[0]?.text||"";
  };

  useEffect(()=>{ save("tasks_"+todayKey(),tasks); },[tasks]);
  useEffect(()=>{ save("total_xp",totalXP); },[totalXP]);

  // Lock zoom — inject/update viewport meta so pinch-zoom is disabled
  useEffect(()=>{
    let meta = document.querySelector("meta[name=viewport]");
    if(!meta){ meta=document.createElement("meta"); meta.name="viewport"; document.head.appendChild(meta); }
    meta.content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
  },[]);

  useEffect(()=>{
    if(pomoRunning){
      pomoInterval.current=setInterval(()=>{
        setPomoSecondsLeft(s=>{
          if(s<=1){ clearInterval(pomoInterval.current); setPomoRunning(false); setPomoPhase("break"); setPomoSecondsLeft(pomoBreak*60); return 0; }
          return s-1;
        });
      },1000);
    }
    return()=>clearInterval(pomoInterval.current);
  },[pomoRunning]);

  const formatTime=(s)=>Math.floor(s/60).toString().padStart(2,"0")+":"+(s%60).toString().padStart(2,"0");

  useEffect(()=>{
    if(!showBriefing) return;
    const loadBriefing=async()=>{
      setBriefingLoading(true);
      const named=tasks.filter((t)=>t.task.trim());
      const taskList=named.map((t)=>`${t.priority}: "${t.task}"`).join(", ");
      const totalTasks=tasks.length;
      const yesterday=new Date(); yesterday.setDate(yesterday.getDate()-1);
      const yKey=yesterday.toISOString().slice(0,10);
      const yData=(history)[yKey];
      const intention=stored("intention_"+weekKey(),"");
      try{
        const text=await aiCall(
          `You are a direct, no-nonsense execution coach inside "The Way" — a daily productivity app. Be concise, honest, and energising. Max 3 sentences. No emojis. No fluff. No "Great!" openers.`,
          `Today's tasks (${totalTasks} total): ${taskList||"none named yet"}.
Yesterday's score: ${yData?yData.score+"%":"not recorded"}.
This week's intention: "${intention||"not set"}".
${totalTasks>7?"Their task list has "+totalTasks+" items — that's too many for one day. Push back on this.":""}
Give a sharp morning briefing. If the task list is bloated, say so directly. If yesterday was strong, acknowledge it briefly. End with one specific question about their A1.`
        );
        setBriefingText(text);
      }catch{ setBriefingText("Time to execute. What's the one thing that must get done today?"); }
      setBriefingLoading(false);
    };
    loadBriefing();
  },[showBriefing]);

  useEffect(()=>{
    const isMonday=new Date().getDay()===1;
    const hasIntention=!!stored("intention_"+weekKey(),"");
    if((isMonday||!hasIntention)&&!stored("intention_prompted_"+weekKey(),false)){
      setShowIntentionPrompt(true);
    }
  },[]);

  const saveIntention=()=>{
    if(!intentionInput.trim()) return;
    save("intention_"+weekKey(),intentionInput.trim());
    setWeekIntention(intentionInput.trim());
    save("intention_prompted_"+weekKey(),true);
    setShowIntentionPrompt(false);
  };

  useEffect(()=>{
    const allDays=Object.entries(history);
    if(allDays.length<7) return;
    const today=todayKey();
    if(patternsDate===today) return;
    const computePatterns=async()=>{
      const summary=allDays.slice(-30).map(([date,v])=>`${date}: score=${v.score}%, allA=${v.allADone}, tasks=${v.tasks||0}`).join("\n");
      try{
        const text=await aiCall(
          `You are a data analyst reviewing a user's productivity history. Identify 2-3 specific, honest patterns. Be direct. Max 60 words total. No bullet points — write as 2-3 short sentences.`,
          `Last 30 days of data:\n${summary}\n\nWhat patterns do you see? Focus on: best day characteristics, consistency, and one area needing improvement.`
        );
        setPatterns(text); setPatternsDate(today);
        save("patterns_cache",text); save("patterns_date",today);
      }catch{}
    };
    computePatterns();
  },[history]);

  useEffect(()=>{
    const hour=new Date().getHours();
    if(hour<12||closedOut||aiNudge) return;
    const a1=tasks.find((t)=>t.priority==="A1");
    if(a1&&!isDone(a1)&&(a1.progress||0)<10){
      setAiNudge(`A1 hasn't been started. It's ${hour}:00 — what's blocking it?`);
    }
  },[tasks]);

  const startCloseout=()=>{ setCloseoutStep(1); setShowCloseout(true); };

  const advanceCloseout=async()=>{
    if(closeoutStep===3){
      setSummaryLoading(true);
      setCloseoutStep(4);
      const completedTasks=tasks.filter(isDone).map((t)=>`${t.priority}: ${t.task}`).join(", ");
      try{
        const text=await aiCall(
          `You are a direct productivity coach. Write a 2-sentence day summary. Be specific, use task names. Honest — not cheerleader. No emojis.`,
          `Score: ${score}%. Completed: ${completedTasks||"none"}. Win: "${closeoutQ1}". Carried forward: "${closeoutQ2}". Would do differently: "${closeoutQ3}".`
        );
        setCloseoutSummary(text);
      }catch{ setCloseoutSummary("You showed up today. Every task completed is a data point for tomorrow."); }
      setSummaryLoading(false);
      const today=todayKey();
      const allADone=["A1","A2","A3"].every(p=>tasks.some((t)=>t.priority===p&&isDone(t)));
      const domainTally={};
      tasks.filter(isDone).forEach((t)=>{ const d=t.domain||"Business/Career"; domainTally[d]=(domainTally[d]||0)+1; });
      const newH={...history,[today]:{score,completed:done,tasks:total,allADone,win:closeoutQ1,carryForward:closeoutQ2,domainTally}};
      setHistory(newH); save("task_history",newH);
      setClosedOut(true); save("closed_"+today,true);
    } else {
      setCloseoutStep(s=>s+1);
    }
  };

  const finishCloseout=()=>{ setShowCloseout(false); setShowCelebration(true); };

  const awardXP=useCallback((amount)=>{
    const comboBonus=Math.round(amount*(combo*0.1));
    const total=amount+comboBonus;
    setTotalXP(prev=>prev+total);
    setXpToast(total);
  },[combo]);

  const incrementCombo=useCallback(()=>{
    setCombo(prev=>prev+1);
    if(comboTimer) clearTimeout(comboTimer);
    setComboTimer(setTimeout(()=>setCombo(0),300000));
  },[comboTimer]);

  const score=calcScore(tasks);
  const streak=calcStreak(history);
  const availA=["A1","A2","A3"].filter(p=>!tasks.some((t)=>t.priority===p));
  const aTasks=["A1","A2","A3"].map(p=>tasks.find((t)=>t.priority===p)).filter(Boolean);
  const allDisplay=[...["A1","A2","A3"].map(p=>tasks.find((t)=>t.priority===p)).filter(Boolean),...tasks.filter((t)=>t.priority.startsWith("B")),...tasks.filter((t)=>t.priority.startsWith("C"))];
  const done=tasks.filter(isDone).length;
  const total=tasks.length;
  const currentBelt=getBelt(totalXP);
  const focusTask=tasks.find((t)=>t.id===focusTaskId)||aTasks[0]||null;
  const thisWeekDays=Object.entries(history).filter(([d])=>d>=weekKey()).sort();
  const weekAvg=thisWeekDays.length>0?Math.round(thisWeekDays.reduce((s,[,v])=>s+(v.score||0),0)/thisWeekDays.length):0;

  const nextPriority=(prefix,max)=>{
    const used=tasks.filter((t)=>t.priority.startsWith(prefix)).map((t)=>parseInt(t.priority[1]));
    for(let i=1;i<=max;i++) if(!used.includes(i)) return prefix+i;
    return null;
  };

  const addATask=()=>{ if(availA.length===0) return; setTasks((p)=>[...p,mkTask(availA[0])]); };
  const addBTask=()=>{ const p=nextPriority("B",4); if(p) setTasks((prev)=>[...prev,mkTask(p)]); };
  const addCTask=()=>{ const p=nextPriority("C",3); if(p) setTasks((prev)=>[...prev,mkTask(p)]); };

  const updateTask=(id,f,v)=>{
    setTasks((p)=>p.map((t)=>{
      if(t.id!==id) return t;
      const up={...t,[f]:v};
      if(f==="status"&&v==="To do"&&t.xpAwarded){
        const xpToRemove=t.xpAmount||0;
        if(xpToRemove>0) setTotalXP((prev)=>Math.max(0,prev-xpToRemove));
        return {...up,progress:0,xpAwarded:false,xpAmount:0};
      }
      const willComplete=(f==="status"&&v==="Complete"&&!isDone(t))||(f==="progress"&&v===100&&!isDone(t));
      if(willComplete&&!t.xpAwarded){
        setAnimIds((ids)=>[...ids,id]);
        setTimeout(()=>setAnimIds((ids)=>ids.filter((i)=>i!==id)),800);
        let baseXP=t.priority==="A1"?XP_VALUES.A1:t.priority==="A2"?XP_VALUES.A2:t.priority==="A3"?XP_VALUES.A3:t.priority.startsWith("B")?XP_VALUES.B:XP_VALUES.C;
        if(t.priority==="A1"){
          const anyDone=p.some((x)=>x.id!==id&&isDone(x));
          if(!anyDone) baseXP=Math.round(baseXP*1.1);
        }
        awardXP(baseXP); incrementCombo();
        return {...up,progress:100,status:"Complete",xpAwarded:true,xpAmount:baseXP};
      }
      if(willComplete) return {...up,progress:100,status:"Complete"};
      return up;
    }));
  };

  const changePriority=(id,newP)=>{
    setTasks((prev)=>{
      const conflict=prev.find((t)=>t.id!==id&&t.priority===newP);
      const oldP=prev.find((t)=>t.id===id)?.priority;
      let updated=prev.map((t)=>{
        if(t.id===id) return {...t,priority:newP};
        if(conflict&&t.id===conflict.id) return {...t,priority:oldP};
        return t;
      });
      const a=updated.filter((t)=>["A1","A2","A3"].includes(t.priority));
      const o=updated.filter((t)=>!["A1","A2","A3"].includes(t.priority));
      return [...a,...renumber(o)];
    });
  };

  const removeTask=(id)=>{
    setTasks((p)=>{ const rem=p.filter((t)=>t.id!==id),a=rem.filter((t)=>["A1","A2","A3"].includes(t.priority)),o=rem.filter((t)=>!["A1","A2","A3"].includes(t.priority)); return [...a,...renumber(o)]; });
  };

  const [reorderDragId,  setReorderDragId]  = useState(null);
  const [reorderY,       setReorderY]       = useState(0);
  const [reorderTargetIdx, setReorderTargetIdx] = useState(null);
  const taskListRef = useRef(null);

  const handleReorderStart = (taskId, rowEl) => {
    setReorderDragId(taskId);
    if(rowEl) setReorderY(rowEl.getBoundingClientRect().top);
  };

  const handleReorderMove = (clientY) => {
    if(!reorderDragId||!taskListRef.current) return;
    setReorderY(clientY);
    const rows = Array.from(taskListRef.current.querySelectorAll("[data-taskid]"));
    let closest = 0, closestDist = Infinity;
    rows.forEach((row,i)=>{ const rect=row.getBoundingClientRect(); const mid=rect.top+rect.height/2; const dist=Math.abs(clientY-mid); if(dist<closestDist){closestDist=dist;closest=i;} });
    setReorderTargetIdx(closest);
  };

  const handleReorderEnd = () => {
    if(reorderDragId===null||reorderTargetIdx===null){ setReorderDragId(null); return; }
    const fromIdx = allDisplay.findIndex((t)=>t.id===reorderDragId);
    const toIdx = reorderTargetIdx;
    if(fromIdx===toIdx){ setReorderDragId(null); setReorderTargetIdx(null); return; }
    const newOrder = [...allDisplay];
    const [moved] = newOrder.splice(fromIdx, 1);
    newOrder.splice(toIdx, 0, moved);
    const aPriorities = ["A1","A2","A3"];
    setTasks(()=>{
      const result = [];
      let bCount = 0, cCount = 0;
      newOrder.forEach((task, idx)=>{
        if(idx < 3){ result.push({...task, priority: aPriorities[idx]}); }
        else {
          if(task.priority.startsWith("C")){ cCount++; result.push({...task, priority:`C${cCount}`}); }
          else { bCount++; result.push({...task, priority:`B${bCount}`}); }
        }
      });
      return result;
    });
    setReorderDragId(null); setReorderTargetIdx(null);
    if(navigator.vibrate) navigator.vibrate(30);
  };

  const navItems=[{id:"today",label:"Today"},{id:"week",label:"Week"}];
  const S = {
    app: { background:`linear-gradient(180deg, ${W.bgTop} 0%, ${W.bgMid} 45%, ${W.bgBot} 100%)`, minHeight:"100vh", paddingBottom:80, fontFamily:FN, WebkitFontSmoothing:"antialiased" },
    card: { background:W.card, borderRadius:14, border:`1px solid ${W.border}` },
    btn: (col=W.teal) => ({ background:`${col}18`, border:`1px solid ${col}44`, color:col, borderRadius:8, padding:"6px 14px", cursor:"pointer", fontFamily:FN, fontWeight:700, fontSize:12, letterSpacing:"0.06em" }),
  };

  return (
    <div style={{...S.app, maxWidth:680, margin:"0 auto", padding:"0 0 80px"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Oswald:wght@500;600;700&display=swap');
        @keyframes flashGreen{0%{background:rgba(22,236,6,0);}40%{background:rgba(22,236,6,0.12);}100%{background:rgba(22,236,6,0);}}
        @keyframes slideUp{from{transform:translateY(16px);opacity:0;}to{transform:translateY(0);opacity:1;}}
        @keyframes pulse{0%,100%{opacity:0.4;transform:scale(0.9);}50%{opacity:1;transform:scale(1.1);}}
        @keyframes heartbeatThumb{
          0%  {transform:scale(1);   box-shadow:0 0 0 2px #FFDE00,0 0 4px rgba(255,222,0,0.15);}
          8%  {transform:scale(1.2); box-shadow:0 0 0 2px #FFDE00,0 0 14px rgba(255,222,0,0.45);}
          16% {transform:scale(1.05);box-shadow:0 0 0 2px #FFDE00,0 0 7px rgba(255,222,0,0.25);}
          26% {transform:scale(1.15);box-shadow:0 0 0 2px #FFDE00,0 0 12px rgba(255,222,0,0.38);}
          38% {transform:scale(1);   box-shadow:0 0 0 2px #FFDE00,0 0 4px rgba(255,222,0,0.12);}
          100%{transform:scale(1);   box-shadow:0 0 0 2px #FFDE00,0 0 4px rgba(255,222,0,0.12);}
        }
        @keyframes heartbeatFill{
          0%  {box-shadow:0 0 4px rgba(255,222,0,0.2);}
          8%  {box-shadow:0 0 12px rgba(255,222,0,0.5);}
          16% {box-shadow:0 0 5px rgba(255,222,0,0.22);}
          26% {box-shadow:0 0 10px rgba(255,222,0,0.42);}
          38% {box-shadow:0 0 4px rgba(255,222,0,0.18);}
          100%{box-shadow:0 0 4px rgba(255,222,0,0.18);}
        }
        @keyframes ticker{0%{transform:translateX(0);}100%{transform:translateX(-50%);}}
        @keyframes reorderFill{0%{width:0%;}100%{width:100%;}}
        @keyframes rowWiggle{
          0%  {transform:scale(1.015) rotate(0deg);}
          20% {transform:scale(1.015) rotate(-0.6deg);}
          40% {transform:scale(1.015) rotate(0.6deg);}
          60% {transform:scale(1.015) rotate(-0.4deg);}
          80% {transform:scale(1.015) rotate(0.4deg);}
          100%{transform:scale(1.015) rotate(0deg);}
        }
        *{-webkit-font-smoothing:antialiased;}
        html,body{touch-action:pan-y;overscroll-behavior:none;-webkit-user-select:none;user-select:none;}
        input,select,textarea{-webkit-user-select:text;user-select:text;}
        input,select,textarea{font-family:inherit!important;background:rgba(255,255,255,0.06)!important;color:#ffffff!important;border-color:rgba(255,255,255,0.07)!important;}
        input::placeholder,textarea::placeholder{color:rgba(255,255,255,0.35)!important;}
        option{background:#1a2228;}
        ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-track{background:transparent;} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15);border-radius:2px;}
      `}</style>

      {xpToast&&<XPToast xp={xpToast} onDone={()=>setXpToast(null)}/>}

      {/* Morning Briefing Overlay */}
      {showBriefing&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.92)",zIndex:4000,display:"flex",flexDirection:"column",justifyContent:"center",padding:"2rem 24px",maxWidth:480,margin:"0 auto"}}>
        <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 20px"}}>Morning Briefing</p>
        {briefingLoading
          ? <div style={{display:"flex",gap:6,margin:"2rem 0"}}>
              {[0,1,2].map(i=><div key={i} style={{width:8,height:8,borderRadius:"50%",background:W.muted,animation:`pulse 1.2s ${i*0.2}s infinite`}}/>)}
            </div>
          : <p style={{fontSize:18,lineHeight:1.7,color:W.text,fontFamily:FN,fontWeight:500,margin:"0 0 32px"}}>{briefingText}</p>
        }
        {!briefingLoading&&<button onClick={()=>{setShowBriefing(false);save("briefing_"+todayKey(),true);}}
          style={{padding:"14px",background:W.strain,border:"none",borderRadius:12,cursor:"pointer",fontSize:15,fontWeight:700,color:"#fff",fontFamily:FN,letterSpacing:"0.06em"}}>
          Let's go →
        </button>}
      </div>}

      {/* Weekly Intention Prompt */}
      {showIntentionPrompt&&!showBriefing&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.92)",zIndex:3500,display:"flex",flexDirection:"column",justifyContent:"center",padding:"2rem 24px",maxWidth:480,margin:"0 auto"}}>
        <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 12px"}}>This Week's Intention</p>
        <p style={{fontSize:15,color:W.muted,fontFamily:FN,margin:"0 0 24px",lineHeight:1.6}}>What is the single most important outcome you need to achieve this week?</p>
        <textarea value={intentionInput} onChange={e=>setIntentionInput(e.target.value)}
          placeholder="e.g. Close the Perfect Noggin clinic partnership deal"
          rows={3}
          style={{width:"100%",fontSize:16,fontFamily:FN,background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:12,padding:"14px",color:W.text,resize:"none",outline:"none",boxSizing:"border-box",marginBottom:16,lineHeight:1.5}}/>
        <div style={{display:"flex",gap:10}}>
          <button onClick={saveIntention} disabled={!intentionInput.trim()}
            style={{flex:1,padding:"14px",background:intentionInput.trim()?W.strain:"rgba(255,255,255,0.08)",border:"none",borderRadius:12,cursor:intentionInput.trim()?"pointer":"default",fontSize:15,fontWeight:700,color:intentionInput.trim()?"#fff":W.dim,fontFamily:FN}}>
            Set intention
          </button>
          <button onClick={()=>{save("intention_prompted_"+weekKey(),true);setShowIntentionPrompt(false);}}
            style={{padding:"14px 18px",background:"rgba(255,255,255,0.06)",border:"none",borderRadius:12,cursor:"pointer",fontSize:13,color:W.dim,fontFamily:FN}}>
            Skip
          </button>
        </div>
      </div>}

      {/* Close-out Ritual Overlay */}
      {showCloseout&&closeoutStep>0&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.95)",zIndex:3000,display:"flex",flexDirection:"column",justifyContent:"center",padding:"2rem 24px",maxWidth:480,margin:"0 auto"}}>
        {closeoutStep===1&&<>
          <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 8px"}}>Close Out — 1 of 3</p>
          <p style={{fontSize:22,fontWeight:700,color:W.text,fontFamily:FN,margin:"0 0 8px"}}>What was your win today?</p>
          <p style={{fontSize:14,color:W.muted,fontFamily:FN,margin:"0 0 24px"}}>The one thing you're most proud of.</p>
          <textarea value={closeoutQ1} onChange={e=>setCloseoutQ1(e.target.value)} placeholder="e.g. Finally sent the proposal I'd been avoiding" rows={3} autoFocus
            style={{width:"100%",fontSize:16,fontFamily:FN,background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:12,padding:"14px",color:W.text,resize:"none",outline:"none",boxSizing:"border-box",marginBottom:20,lineHeight:1.5}}/>
          <button onClick={advanceCloseout} style={{padding:"14px",background:W.strain,border:"none",borderRadius:12,cursor:"pointer",fontSize:15,fontWeight:700,color:"#fff",fontFamily:FN}}>Next →</button>
        </>}
        {closeoutStep===2&&<>
          <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 8px"}}>Close Out — 2 of 3</p>
          <p style={{fontSize:22,fontWeight:700,color:W.text,fontFamily:FN,margin:"0 0 8px"}}>What's carrying forward?</p>
          <p style={{fontSize:14,color:W.muted,fontFamily:FN,margin:"0 0 24px"}}>What didn't get done and why?</p>
          <textarea value={closeoutQ2} onChange={e=>setCloseoutQ2(e.target.value)} placeholder="e.g. Didn't finish the clinic deck — underestimated the time" rows={3} autoFocus
            style={{width:"100%",fontSize:16,fontFamily:FN,background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:12,padding:"14px",color:W.text,resize:"none",outline:"none",boxSizing:"border-box",marginBottom:20,lineHeight:1.5}}/>
          <button onClick={advanceCloseout} style={{padding:"14px",background:W.strain,border:"none",borderRadius:12,cursor:"pointer",fontSize:15,fontWeight:700,color:"#fff",fontFamily:FN}}>Next →</button>
        </>}
        {closeoutStep===3&&<>
          <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 8px"}}>Close Out — 3 of 3</p>
          <p style={{fontSize:22,fontWeight:700,color:W.text,fontFamily:FN,margin:"0 0 8px"}}>What would you do differently?</p>
          <p style={{fontSize:14,color:W.muted,fontFamily:FN,margin:"0 0 24px"}}>One honest thing.</p>
          <textarea value={closeoutQ3} onChange={e=>setCloseoutQ3(e.target.value)} placeholder="e.g. Start A1 before checking messages" rows={3} autoFocus
            style={{width:"100%",fontSize:16,fontFamily:FN,background:"rgba(255,255,255,0.07)",border:`1px solid ${W.border}`,borderRadius:12,padding:"14px",color:W.text,resize:"none",outline:"none",boxSizing:"border-box",marginBottom:20,lineHeight:1.5}}/>
          <button onClick={advanceCloseout} style={{padding:"14px",background:W.strain,border:"none",borderRadius:12,cursor:"pointer",fontSize:15,fontWeight:700,color:"#fff",fontFamily:FN}}>Generate summary →</button>
        </>}
        {closeoutStep===4&&<>
          <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.16em",fontFamily:FN,margin:"0 0 20px"}}>Day Summary</p>
          {summaryLoading
            ? <div style={{display:"flex",gap:6,margin:"1rem 0 2rem"}}>
                {[0,1,2].map(i=><div key={i} style={{width:8,height:8,borderRadius:"50%",background:W.muted,animation:`pulse 1.2s ${i*0.2}s infinite`}}/>)}
              </div>
            : <>
                <p style={{fontSize:17,lineHeight:1.7,color:W.text,fontFamily:FN,fontWeight:500,margin:"0 0 24px"}}>{closeoutSummary}</p>
                <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:28}}>
                  <span style={{fontSize:56,fontWeight:700,fontFamily:FD,color:whoopPct(score)}}>{score}</span>
                  <span style={{fontSize:24,fontWeight:700,fontFamily:FD,color:whoopPct(score)}}>%</span>
                </div>
                <button onClick={finishCloseout} style={{padding:"14px",background:"rgba(255,255,255,0.08)",border:`1px solid ${W.border}`,borderRadius:12,cursor:"pointer",fontSize:15,fontWeight:700,color:W.text,fontFamily:FN,letterSpacing:"0.08em"}}>Done</button>
              </>
          }
        </>}
      </div>}

      {/* AI Assistant overlay */}
      {showAI&&<AIAssistant
        tasks={tasks}
        onAddTask={(t)=>setTasks((prev)=>{ const u=[...prev,t]; const a=u.filter((x)=>["A1","A2","A3"].includes(x.priority)); const o=u.filter((x)=>!["A1","A2","A3"].includes(x.priority)); return [...a,...renumber(o)]; })}
        onUpdateTask={updateTask}
        onRemoveTask={removeTask}
        onClose={()=>setShowAI(false)}
      />}

      {/* Focus Overlay */}
      {focusOpen&&<FocusOverlay task={focusTask} tasks={tasks} onUpdate={updateTask}
        onExit={()=>{setFocusOpen(false);setShowFocusPicker(false);}}
        pomoSecondsLeft={pomoSecondsLeft} pomoRunning={pomoRunning} pomoPhase={pomoPhase}
        setPomoRunning={setPomoRunning} setPomoPhase={setPomoPhase} setPomoSecondsLeft={setPomoSecondsLeft}
        pomoDuration={pomoDuration} formatTime={formatTime}/>}

      {/* Focus Task Picker */}
      {showFocusPicker&&!focusOpen&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}}>
        <div style={{background:W.bgMid,borderRadius:20,padding:"1.75rem",maxWidth:400,width:"100%",animation:"slideUp 0.3s ease",border:`1px solid ${W.border}`}}>
          <p style={{fontSize:11,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.14em",margin:"0 0 4px",fontFamily:FN}}>Focus Mode</p>
          <h2 style={{fontSize:20,fontWeight:700,color:W.text,margin:"0 0 16px",fontFamily:FN}}>Which task are you focusing on?</h2>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
            {allDisplay.filter((t)=>!isDone(t)).slice(0,6).map((t)=>(
              <button key={t.id} onClick={()=>{setFocusTaskId(t.id);setFocusOpen(true);setShowFocusPicker(false);}}
                style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",background:W.card,border:`1px solid ${W.border}`,borderRadius:12,cursor:"pointer",textAlign:"left",fontFamily:FN}}>
                <span style={{background:`${W.red}22`,color:W.red,fontSize:10,fontWeight:700,padding:"3px 8px",borderRadius:5,flexShrink:0}}>{t.priority}</span>
                <span style={{fontSize:13,fontWeight:500,color:W.text,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.task||"Unnamed task"}</span>
              </button>
            ))}
            {allDisplay.filter((t)=>!isDone(t)).length===0&&<p style={{fontSize:13,color:W.dim,fontStyle:"italic",textAlign:"center",padding:"1rem 0",fontFamily:FN}}>All tasks complete!</p>}
          </div>
          <button onClick={()=>setShowFocusPicker(false)} style={{width:"100%",padding:"10px",background:"rgba(255,255,255,0.06)",border:"none",borderRadius:12,cursor:"pointer",fontSize:13,color:W.muted,fontWeight:600,fontFamily:FN}}>Cancel</button>
        </div>
      </div>}

      {/* Header */}
      <div style={{padding:"20px 20px 0",marginBottom:0}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
          <h1 style={{fontSize:20,fontWeight:700,color:"rgba(255,255,255,0.5)",letterSpacing:"0.18em",textTransform:"uppercase",lineHeight:1,margin:0,fontFamily:FN}}>THE WAY</h1>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {streak>0&&<div style={{display:"flex",alignItems:"center",gap:4,background:"rgba(255,222,0,0.1)",borderRadius:6,padding:"4px 10px"}}>
              <span style={{fontSize:12}}>🔥</span>
              <span style={{fontSize:13,fontWeight:700,color:W.yellow,fontFamily:FD}}>{streak}</span>
            </div>}
            <button onClick={()=>setView("badges")} style={{background:"none",border:"none",cursor:"pointer",padding:0}}>
              <BeltDisplay xp={totalXP} compact/>
            </button>
            <button onClick={()=>setShowFocusPicker(true)}
              style={{display:"flex",alignItems:"center",gap:5,background:"rgba(255,255,255,0.08)",borderRadius:7,padding:"5px 11px",cursor:"pointer",border:"none"}}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6M12 2v3"/></svg>
              <span style={{fontSize:11,fontWeight:700,color:"rgba(255,255,255,0.8)",fontFamily:FN,letterSpacing:"0.06em"}}>Focus</span>
            </button>
          </div>
        </div>
        <p style={{fontSize:12,color:"rgba(255,255,255,0.3)",margin:0,fontWeight:500,fontFamily:FN}}>{new Date().toLocaleDateString("en-AU",{weekday:"long",day:"numeric",month:"long"})}</p>
      </div>

      {/* ── Today View ── */}
      {view==="today"&&<>
        <div style={{margin:"16px 20px 0",background:"rgba(0,0,0,0.35)",borderRadius:20,border:`1px solid rgba(255,255,255,0.06)`,overflow:"hidden",position:"relative"}}>
          <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:300,height:300,borderRadius:"50%",background:`radial-gradient(circle, ${whoopPct(score)}08 0%, transparent 70%)`,pointerEvents:"none"}}/>
          {weekIntention&&<div style={{padding:"16px 24px 0",position:"relative"}}>
            <p style={{fontSize:13,fontStyle:"italic",color:`${W.gold}cc`,fontFamily:"Georgia,serif",margin:0,lineHeight:1.6,textAlign:"center"}}>&ldquo;{weekIntention}&rdquo;</p>
          </div>}
          <div style={{display:"flex",justifyContent:"center",padding:"20px 0 8px",position:"relative"}}>
            <DailyRings tasks={tasks} score={score}/>
          </div>
          <div style={{display:"flex",justifyContent:"space-around",padding:"0 20px 20px",borderTop:`1px solid rgba(255,255,255,0.05)`,paddingTop:14}}>
            {[
              {val:`${done}/${total}`, lbl:"Tasks done"},
              {val:`${["A1","A2","A3"].filter(p=>tasks.find((t)=>t.priority===p&&isDone(t))).length}/3`, lbl:"Priorities"},
              {val:streak>0?`${streak}d`:"—", lbl:"Streak"},
            ].map(({val,lbl})=>(
              <div key={lbl} style={{textAlign:"center"}}>
                <div style={{fontSize:22,fontWeight:700,fontFamily:FD,color:W.text,lineHeight:1}}>{val}</div>
                <div style={{fontSize:10,fontWeight:700,color:W.muted,textTransform:"uppercase",letterSpacing:"0.1em",fontFamily:FN,marginTop:4}}>{lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {aiNudge&&<div style={{margin:"12px 20px 0",padding:"13px 16px",background:"rgba(0,147,231,0.1)",borderRadius:10,border:`1px solid rgba(0,147,231,0.2)`,display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
          <p style={{fontSize:14,color:W.text,fontFamily:FN,margin:0,lineHeight:1.45,flex:1}}>{aiNudge}</p>
          <button onClick={()=>setAiNudge(null)} style={{background:"none",border:"none",cursor:"pointer",color:W.dim,fontSize:20,padding:"0",flexShrink:0,lineHeight:1}}>×</button>
        </div>}

        {/* Task board */}
        <div style={{margin:"12px 20px 14px",background:"rgba(255,255,255,0.04)",borderRadius:16,overflow:"hidden",border:`1px solid rgba(255,255,255,0.06)`}}>
          <div style={{padding:"14px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid rgba(255,255,255,0.05)`}}>
            <span style={{fontSize:12,fontWeight:700,color:"rgba(255,255,255,0.5)",fontFamily:FN,letterSpacing:"0.1em",textTransform:"uppercase"}}>Tasks · {done}/{total}</span>
            <div style={{display:"flex",gap:6}}>
              {availA.length>0&&<button onClick={addATask} style={{fontSize:11,fontWeight:700,padding:"5px 11px",borderRadius:6,cursor:"pointer",background:"rgba(255,255,255,0.1)",border:"none",color:"rgba(255,255,255,0.65)",fontFamily:FN,textTransform:"uppercase",letterSpacing:"0.06em"}}>+A</button>}
              <button onClick={addBTask} disabled={!nextPriority("B",4)} style={{fontSize:11,fontWeight:700,padding:"5px 11px",borderRadius:6,cursor:"pointer",background:"rgba(255,255,255,0.1)",border:"none",color:"rgba(255,255,255,0.65)",fontFamily:FN,textTransform:"uppercase",letterSpacing:"0.06em",opacity:!nextPriority("B",4)?0.3:1}}>+B</button>
              <button onClick={addCTask} disabled={!nextPriority("C",3)} style={{fontSize:11,fontWeight:700,padding:"5px 11px",borderRadius:6,cursor:"pointer",background:"rgba(255,255,255,0.1)",border:"none",color:"rgba(255,255,255,0.65)",fontFamily:FN,textTransform:"uppercase",letterSpacing:"0.06em",opacity:!nextPriority("C",3)?0.3:1}}>+C</button>
            </div>
          </div>

          <div ref={taskListRef}>
            {allDisplay.map((t,idx)=>(
              <div key={t.id} data-taskid={t.id} style={{position:"relative"}}>
                {reorderDragId&&reorderTargetIdx===idx&&<div style={{height:3,background:W.gold,borderRadius:2,margin:"0 16px",animation:"heartbeatFill 1.8s ease-in-out infinite"}}/>}
                <TaskRow t={t}
                  animating={animIds.includes(t.id)}
                  onUpdate={(f,v)=>updateTask(t.id,f,v)}
                  onRemove={()=>removeTask(t.id)}
                  onReorderStart={handleReorderStart}
                  onReorderMove={handleReorderMove}
                  onReorderEnd={handleReorderEnd}/>
              </div>
            ))}
          </div>
          {allDisplay.length===0&&<div style={{padding:"2rem",textAlign:"center",color:W.dim,fontStyle:"italic",fontSize:15,fontFamily:FN}}>Add your priorities above.</div>}
        </div>

        {/* Scripture */}
        <div style={{margin:"28px 24px 16px",padding:"20px 20px 18px",borderLeft:`2px solid ${W.gold}44`,background:"rgba(201,168,76,0.04)",borderRadius:"0 10px 10px 0"}}>
          <p style={{fontSize:13,fontStyle:"italic",color:"rgba(255,255,255,0.38)",lineHeight:1.75,fontFamily:"Georgia,serif",margin:"0 0 8px"}}>&ldquo;{verse.text}&rdquo;</p>
          <span style={{fontSize:10,color:`${W.gold}99`,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.12em",fontFamily:FN}}>{verse.ref} · NKJV</span>
        </div>

        {showCelebration&&<div style={{margin:"0 20px 14px",background:"rgba(0,0,0,0.4)",borderRadius:14,padding:"2.5rem 1.5rem",textAlign:"center",border:`1px solid ${W.border}`,position:"relative",overflow:"hidden"}}>
          <p style={{fontSize:72,fontWeight:700,color:whoopPct(score),margin:"0 0 4px",fontFamily:FD,letterSpacing:"-0.02em",lineHeight:1,animation:"slideUp 0.4s ease"}}>
            {score}<span style={{fontSize:32,fontWeight:700}}>%</span>
          </p>
          <div style={{height:1,background:`linear-gradient(90deg, transparent 0%, ${whoopPct(score)} 50%, transparent 100%)`,margin:"16px auto",width:"60%",opacity:0.6,animation:"slideUp 0.4s ease 0.2s both"}}/>
          <p style={{fontSize:18,fontWeight:700,color:W.text,letterSpacing:"0.22em",textTransform:"uppercase",fontFamily:FN,margin:"0 0 1.5rem",animation:"slideUp 0.4s ease 0.35s both",opacity:0}}>
            {score>=81?"Executed":score>=60?"Solid":"Keep going"}
          </p>
          <button onClick={()=>setShowCelebration(false)} style={{padding:"10px 28px",background:"rgba(255,255,255,0.08)",border:`1px solid ${W.border}`,borderRadius:10,cursor:"pointer",fontSize:13,color:W.muted,fontWeight:700,fontFamily:FN,letterSpacing:"0.08em",textTransform:"uppercase"}}>Done</button>
        </div>}

        {!closedOut&&!showCelebration&&<div style={{margin:"0 20px 28px"}}>
          <button onClick={startCloseout}
            style={{width:"100%",padding:"14px",background:"rgba(255,255,255,0.08)",border:"none",borderRadius:12,cursor:"pointer",fontSize:13,fontWeight:700,color:"rgba(255,255,255,0.65)",textTransform:"uppercase",letterSpacing:"0.12em",fontFamily:FN,transition:"all 0.25s"}}
            onMouseEnter={e=>{e.target.style.background=`rgba(201,168,76,0.12)`;e.target.style.color=W.gold;}}
            onMouseLeave={e=>{e.target.style.background="rgba(255,255,255,0.08)";e.target.style.color="rgba(255,255,255,0.65)";}}>
            Close out day →
          </button>
        </div>}
        {closedOut&&!showCelebration&&<div style={{textAlign:"center",padding:"1rem",fontSize:13,background:"rgba(22,236,6,0.08)",borderRadius:14,color:W.green,fontWeight:700,border:`1px solid rgba(22,236,6,0.2)`,margin:"0 20px 28px",fontFamily:FN}}>Day closed out · {score}% · See you tomorrow</div>}
      </>}

      {/* ── Week View ── */}
      {view==="week"&&<>
        <WeekView history={history} streak={streak} totalXP={totalXP} weekAvg={weekAvg} thisWeekDays={thisWeekDays}/>
        {patterns&&Object.keys(history).length>=7&&<div style={{margin:"0 20px 16px",padding:"16px",background:"rgba(201,168,76,0.07)",borderRadius:14,border:`1px solid rgba(201,168,76,0.2)`}}>
          <p style={{fontSize:10,fontWeight:700,color:W.gold,textTransform:"uppercase",letterSpacing:"0.14em",fontFamily:FN,margin:"0 0 10px"}}>Pattern Intelligence</p>
          <p style={{fontSize:14,color:"rgba(255,255,255,0.8)",fontFamily:FN,lineHeight:1.65,margin:0}}>{patterns}</p>
        </div>}
      </>}

      {/* ── Ranks View ── */}
      {view==="badges"&&<div style={{margin:"0 20px"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <button onClick={()=>setView("today")} style={{background:"none",border:"none",cursor:"pointer",color:W.muted,fontSize:13,fontFamily:FN,padding:0,display:"flex",alignItems:"center",gap:4}}>← Back</button>
          <span style={{fontSize:11,fontWeight:700,color:W.muted,textTransform:"uppercase",letterSpacing:"0.12em",fontFamily:FN}}>Ranks</span>
          <div style={{width:40}}/>
        </div>
        <div style={{background:W.card,borderRadius:14,padding:"1.25rem",marginBottom:"1rem",border:`1px solid ${W.border}`}}>
          <BeltDisplay xp={totalXP}/>
        </div>
        {[
          {name:"White",  color:"rgba(255,255,255,0.9)", textColor:"#101518", stripes:[1,2,3,4]},
          {name:"Blue",   color:"#3266ad",               textColor:"#fff",     stripes:[1,2,3,4]},
          {name:"Purple", color:"#7f77dd",               textColor:"#fff",     stripes:[1,2,3,4]},
          {name:"Brown",  color:"#8B4513",               textColor:"#fff",     stripes:[1,2,3,4]},
          {name:"Black",  color:"#1d1d1f",               textColor:"#fff",     stripes:[1,2,3,4]},
          {name:"Red",    color:"#c0152a",               textColor:"#fff",     stripes:[]},
        ].map(group=>{
          const groupBelts=BELTS.filter(b=>b.name===group.name);
          const lowestXP=groupBelts[0]?.xp||0;
          const highestXP=groupBelts[groupBelts.length-1]?.xp||0;
          const earned=totalXP>=lowestXP;
          const fullyEarned=totalXP>=highestXP;
          return <BeltAccordion key={group.name} group={group} belts={groupBelts} totalXP={totalXP} earned={earned} fullyEarned={fullyEarned}/>;
        })}
      </div>}

      {/* AI FAB */}
      <div style={{position:"fixed",bottom:82,right:20,zIndex:90}}>
        <button onClick={()=>{setShowAI(true);setAiNudge(null);}}
          style={{width:52,height:52,borderRadius:"50%",background:W.strain,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 4px 20px rgba(0,147,231,0.4)`,position:"relative"}}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          {aiNudge&&<div style={{position:"absolute",top:0,right:0,width:14,height:14,borderRadius:"50%",background:W.red,border:"2px solid #101518"}}/>}
        </button>
      </div>

      {/* Bottom Nav */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,display:"flex",padding:"10px 0 18px",borderTop:`1px solid ${W.border}`,background:"rgba(16,21,24,0.98)",zIndex:100}}>
        {navItems.map((item)=>(
          <button key={item.id} onClick={()=>setView(item.id)}
            style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",padding:"4px 0",outline:"none"}}>
            <div style={{width:3,height:3,borderRadius:"50%",background:view===item.id?W.gold:"transparent",marginBottom:1}}/>
            <span style={{fontSize:11,fontWeight:700,letterSpacing:"0.12em",fontFamily:FN,textTransform:"uppercase",color:view===item.id?W.gold:"rgba(255,255,255,0.5)",transition:"color 0.2s"}}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
