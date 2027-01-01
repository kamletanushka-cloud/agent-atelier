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
export default function Book({statusFor}:{statusFor?:(k:string)=>string}){
const outer=useRef<HTMLElement|null>(null);const[pos,setPos]=useState(0);const drag=useRef<{x:number}|null>(null);
useEffect(()=>{const onScroll=()=>{const el=outer.current;if(!el)return;const total=el.offsetHeight-window.innerHeight;const p=total>0?Math.min(1,Math.max(0,-el.getBoundingClientRect().top/total)):0;setPos(p*(PAGES.length-1));};onScroll();window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);return()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);};},[]);
const goTo=(i:number)=>{const el=outer.current;if(!el)return;const total=el.offsetHeight-window.innerHeight;window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+(total*i)/(PAGES.length-1),behavior:"smooth"});};
const active=Math.round(pos);
return(<section ref={outer} className="book-outer" aria-label="The crew, page by page"><div className="book-sticky">
<div className="book-stage" onPointerDown={(e)=>{drag.current={x:e.clientX};}} onPointerUp={(e)=>{if(!drag.current)return;const dx=e.clientX-drag.current.x;if(Math.abs(dx)>40)goTo(Math.min(5,Math.max(0,active+(dx<0?1:-1))));drag.current=null;}}>
{PAGES.map((a,i)=>{const off=i-pos;const abs=Math.abs(off);const st=statusFor?statusFor(a.key):"idle";return(
<article key={a.key} className="spread" onClick={()=>{if(i!==active)goTo(i);}} style={{transform:`translate(-50%,-50%) translateX(${off*58}%) rotateY(${off*-34}deg) scale(${1-Math.min(abs,2)*0.07})`,zIndex:20-Math.round(abs*2),opacity:abs>2.2?0:1,pointerEvents:abs>1.6?"none":"auto"}}>
<div className="leaf leaf-left" style={paper}><span className="leaf-no">{i+1}</span><span className="leaf-mark">{a.mark}</span><h2 className="leaf-name">{a.name}</h2><p className="leaf-role">{a.role}</p><span className={`leaf-status st-${st}`}>{st}</span></div>
<div className="leaf leaf-right" style={paper}><p className="leaf-does">{a.does}</p><p className="leaf-delivers"><span>Delivers</span>{a.delivers}</p><span className="leaf-no leaf-no-r">{i+1}</span></div><span className="spine"/></article>);})}
</div>
<div className="book-controls"><button type="button" aria-label="Previous page" onClick={()=>goTo(Math.max(0,active-1))}>‹</button><span className="book-count">{active+1} / 6</span><button type="button" aria-label="Next page" onClick={()=>goTo(Math.min(5,active+1))}>›</button></div>
</div></section>);}
