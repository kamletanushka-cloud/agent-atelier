"use client";
import { useEffect, useRef, useState } from "react";
const PAGES=[
{key:"planner",name:"The Planner",role:"Strategy & structure",does:"Reads your brief, decides the shape of the work and breaks it into a plan the rest of the crew can execute in parallel.",delivers:"A structured plan",mark:"I"},
{key:"researcher",name:"The Researcher",role:"Facts & references",does:"Gathers the facts, references and context the piece needs, so nothing is invented and every claim can stand.",delivers:"Grounded research",mark:"II"},
{key:"scriptwriter",name:"The Scriptwriter",role:"Words & narrative",does:"Writes the words, hooks, scripts and copy, in a voice that sounds like a person, not a template.",delivers:"The written piece",mark:"III"},
{key:"visual",name:"The Visual Director",role:"Look & composition",does:"Sets the visual direction: palette, composition and the frames that carry the story.",delivers:"Visual direction",mark:"IV"},
{key:"producer",name:"The Producer",role:"Schedule & delivery",does:"Turns the plan into a schedule: what gets made, in what order, and what ships when.",delivers:"A production plan",mark:"V"},
{key:"judge",name:"The Judge",role:"Quality & verdict",does:"Reviews the whole piece against your brief and sends it back for revision until it earns its place.",delivers:"The final verdict",mark:"VI"}];
const paper={background:"linear-gradient(105deg,#fdf6e7,#f3e7cf 55%,#ecdcc0)",color:"#2a211c"} as const;
type Page=typeof PAGES[number];
function Left({a,i,st}:{a:Page;i:number;st:string}){return(<div className="leaf leaf-left" style={paper}><span className="leaf-no">{i+1}</span><span className="leaf-mark">{a.mark}</span><h2 className="leaf-name">{a.name}</h2><p className="leaf-role">{a.role}</p><span className={`leaf-status st-${st}`}>{st}</span></div>);}
function Right({a,i}:{a:Page;i:number}){return(<div className="leaf leaf-right" style={paper}><p className="leaf-does">{a.does}</p><p className="leaf-delivers"><span>Delivers</span>{a.delivers}</p><span className="leaf-no leaf-no-r">{i+1}</span></div>);}
export default function Book({statusFor}:{statusFor?:(k:string)=>string}){
const outer=useRef<HTMLElement|null>(null);
const target=useRef(0);const shown=useRef(0);const raf=useRef(0);const drag=useRef<{x:number;pos:number;moved:boolean}|null>(null);const tween=useRef(0);
const[pos,setPos]=useState(0);
const clamp=(v:number)=>Math.min(5,Math.max(0,v));
const scrollPos=()=>{const el=outer.current;if(!el)return 0;const total=el.offsetHeight-window.innerHeight;return total>0?clamp((-el.getBoundingClientRect().top/total)*5):0;};
const syncScroll=(i:number)=>{const el=outer.current;if(!el)return;const total=el.offsetHeight-window.innerHeight;window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+(total*i)/5,behavior:"instant" as ScrollBehavior});};
const animateTo=(i:number)=>{cancelAnimationFrame(tween.current);const from=target.current;const start=performance.now();const dur=950;const step=(now:number)=>{const t=Math.min(1,(now-start)/dur);const e=1-Math.pow(1-t,4);target.current=from+(i-from)*e;if(t<1)tween.current=requestAnimationFrame(step);else{target.current=i;syncScroll(i);}};tween.current=requestAnimationFrame(step);};
useEffect(()=>{
const onScroll=()=>{if(!drag.current)target.current=scrollPos();};
onScroll();target.current=scrollPos();shown.current=target.current;setPos(shown.current);
const loop=()=>{const d=target.current-shown.current;if(Math.abs(d)<0.003){if(shown.current!==target.current){shown.current=target.current;setPos(shown.current);}}else{shown.current+=d*0.16;setPos(shown.current);}raf.current=requestAnimationFrame(loop);};
raf.current=requestAnimationFrame(loop);
window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);
return()=>{cancelAnimationFrame(raf.current);cancelAnimationFrame(tween.current);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);};},[]);
const active=Math.round(pos);const base=Math.min(4,Math.floor(pos));const frac=pos>=5?0:pos-base;const turning=frac>0.001&&pos<5;
const st=(a:Page)=>statusFor?statusFor(a.key):"idle";
const peek=(idx:number,side:number)=>{if(idx<0||idx>5)return null;const a=PAGES[idx];return(<article key={a.key} className="spread spread-peek" onClick={()=>animateTo(idx)} style={{transform:`translate(-50%,-50%) translateX(${side*64}%) rotateY(${side*-38}deg) scale(.93)`,zIndex:5,opacity:.92}}><Left a={a} i={idx} st={st(a)}/><Right a={a} i={idx}/><span className="spine"/></article>);};
return(<section ref={outer} className="book-outer" aria-label="The crew, page by page"><div className="book-sticky">
<div className="book-stage"
onPointerDown={(e)=>{drag.current={x:e.clientX,pos:target.current,moved:false};}}
onPointerMove={(e)=>{if(!drag.current)return;const dx=e.clientX-drag.current.x;if(Math.abs(dx)>6)drag.current.moved=true;target.current=clamp(drag.current.pos-dx/Math.max(320,window.innerWidth)*1.35);}}
onPointerUp={(e)=>{if(!drag.current)return;const wasDrag=drag.current.moved;drag.current=null;if(wasDrag)animateTo(Math.round(target.current));else{const r=(e.currentTarget as HTMLDivElement).getBoundingClientRect();const side=e.clientX-r.left>r.width/2?1:-1;animateTo(clamp(active+side));}}}>
{peek(base-1,-1)}{peek(turning?base+2:base+1,1)}
<article className="spread spread-main" style={{transform:"translate(-50%,-50%)",zIndex:10}}>
<Left a={PAGES[base]} i={base} st={st(PAGES[base])}/>
<Right a={PAGES[turning?base+1:base]} i={turning?base+1:base}/>
<span className="spine"/>
{turning&&(<div className="flip-leaf" style={{transform:`rotateY(${-180*frac}deg)`}}>
<div className="flip-face flip-front"><Right a={PAGES[base]} i={base}/><span className="flip-shade" style={{opacity:Math.sin(Math.PI*frac)*0.38}}/></div>
<div className="flip-face flip-back"><Left a={PAGES[base+1]} i={base+1} st={st(PAGES[base+1])}/><span className="flip-shade" style={{opacity:Math.sin(Math.PI*frac)*0.38}}/></div>
</div>)}
</article>
</div>
<div className="book-controls"><button type="button" aria-label="Previous page" onClick={()=>animateTo(clamp(active-1))}>‹</button><span className="book-count">{active+1} / 6</span><button type="button" aria-label="Next page" onClick={()=>animateTo(clamp(active+1))}>›</button></div>
</div></section>);}
