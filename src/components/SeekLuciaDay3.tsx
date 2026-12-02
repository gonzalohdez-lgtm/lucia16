import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Search } from "lucide-react";

const targets = [
  { id: "gonzalo", x: 0.285, y: 0.665, src: "/media/seek-gonzalo.avif" },
  { id: "lucia", x: 0.735, y: 0.585, src: "/media/seek-lucia.avif" },
];
const key = "lucia-busca-a-lucia-day3-v1";
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const dist = (a: PointerEvent, b: PointerEvent) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);

export function SeekLuciaDay3() {
  const view = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, PointerEvent>());
  const gesture = useRef<any>(null);
  const [found,setFound] = useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(key)||"[]")}catch{return[]}});
  const [zoom,setZoom] = useState(1);
  const [pan,setPan] = useState({x:0,y:0});
  const won = found.length === 2;
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(found))}catch{}},[found]);

  const zoomAt=(v:number,cx?:number,cy?:number)=>{
    const z=clamp(v,1,5),r=z/zoom,rect=view.current?.getBoundingClientRect();
    if(rect&&cx!==undefined&&cy!==undefined){const x=cx-rect.left,y=cy-rect.top;setPan(p=>({x:x-(x-p.x)*r,y:y-(y-p.y)*r}))}
    setZoom(z);
  };
  const down=(e:React.PointerEvent<HTMLDivElement>)=>{
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId,e.nativeEvent);
    const ps=[...pointers.current.values()];
    if(ps.length>1){const a=ps[0]!,b=ps[1]!;gesture.current={mode:"pinch",d:dist(a,b),zoom,pan:{...pan},mid:{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2},moved:false}}
    else gesture.current={mode:"pan",x:e.clientX,y:e.clientY,pan:{...pan},moved:false};
  };
  const move=(e:React.PointerEvent<HTMLDivElement>)=>{
    if(!pointers.current.has(e.pointerId))return;
    pointers.current.set(e.pointerId,e.nativeEvent);
    const ps=[...pointers.current.values()],g=gesture.current;if(!g)return;
    if(ps.length>1&&g.mode==="pinch"){
      const a=ps[0]!,b=ps[1]!,mid={x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};
      const z=clamp(g.zoom*dist(a,b)/Math.max(1,g.d),1,5),r=z/g.zoom,rect=view.current?.getBoundingClientRect();
      const x=g.mid.x-(rect?.left||0),y=g.mid.y-(rect?.top||0);
      setZoom(z);setPan({x:x-(x-g.pan.x)*r+mid.x-g.mid.x,y:y-(y-g.pan.y)*r+mid.y-g.mid.y});g.moved=true;
    }else if(ps.length===1&&g.mode==="pan"){
      const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dx)+Math.abs(dy)>5)g.moved=true;
      if(g.moved)setPan({x:g.pan.x+dx,y:g.pan.y+dy});
    }
  };
  const up=(e:React.PointerEvent<HTMLDivElement>)=>{
    const p=pointers.current.get(e.pointerId),g=gesture.current;
    if(p&&g?.mode==="pan"&&!g.moved&&!won){
      const rect=view.current?.getBoundingClientRect();
      if(rect){const x=(p.clientX-rect.left-pan.x)/zoom/rect.width,y=(p.clientY-rect.top-pan.y)/zoom/rect.height;
        const hit=targets.find(t=>!found.includes(t.id)&&Math.hypot((x-t.x)*rect.width,(y-t.y)*rect.height)<rect.width*.034);
        if(hit)setFound(v=>v.includes(hit.id)?v:[...v,hit.id]);
      }
    }
    pointers.current.delete(e.pointerId);
    if(pointers.current.size===1){const p2=[...pointers.current.values()][0]!;gesture.current={mode:"pan",x:p2.clientX,y:p2.clientY,pan:{...pan},moved:true}}else gesture.current=null;
  };
  const wheel=(e:React.WheelEvent<HTMLDivElement>)=>{e.preventDefault();zoomAt(zoom*(e.deltaY<0?1.15:.87),e.clientX,e.clientY)};

  return <div className="w-full space-y-3">
    <style>{`@keyframes seek-fall{0%{transform:translateY(-10vh) rotate(0);opacity:1}100%{transform:translateY(110vh) rotate(720deg);opacity:0}}@keyframes seek-pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06);opacity:1}100%{transform:scale(1);opacity:1}}.seek-confetti{position:absolute;top:-8%;animation:seek-fall 3.8s linear infinite;pointer-events:none}`}</style>
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-rose-50 px-3 py-2.5">
      <div><p className="text-xs font-semibold tracking-[.2em] text-rose-400">DÍA 3 · JUEGO DE OBSERVACIÓN</p><h3 className="font-serif text-xl text-slate-800">Busca a Lucía ❤️</h3></div>
      <div className="rounded-full bg-white px-4 py-2 text-sm font-bold text-rose-600 shadow-sm">Encontrados: {found.length}/2</div>
    </div>
    <p className="text-center text-sm text-muted-foreground">Hay dos caras escondidas entre toda la gente de la playa. ¡Encuéntralas!</p>
    <div ref={view} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}
      className="relative w-full overflow-hidden rounded-2xl border-4 border-white bg-sky-100 shadow-xl touch-none select-none"
      style={{aspectRatio:"860 / 552",cursor:zoom>1?"grab":"crosshair"}}>
      <div className="absolute inset-0" style={{transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`,transformOrigin:"0 0"}}>
        <img src="/media/seek-beach.avif" alt="Ilustración de una playa muy concurrida" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-fill"/>
        {targets.map(t=><div key={t.id} className="absolute" style={{left:`${t.x*100}%`,top:`${t.y*100}%`,width:"3.8%",aspectRatio:"1",transform:"translate(-50%,-50%)"}}>
          <img src={t.src} alt="" draggable={false} className="h-full w-full rounded-full object-cover opacity-[.96] shadow-sm"/>
          {found.includes(t.id)&&<span className="absolute -inset-[18%] rounded-full border-[3px] border-emerald-400 shadow-[0_0_0_3px_white]"><i className="absolute -right-2 -top-3 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white">✓</i></span>}
        </div>)}
      </div>
      {won&&<div role="status" aria-live="polite" className="absolute inset-0 z-20 grid place-items-center overflow-hidden bg-rose-950/20 p-4 backdrop-blur-[2px]">
        {Array.from({length:34},(_,i)=><span key={i} className="seek-confetti" style={{left:`${(i*37)%100}%`,animationDelay:`${(i%9)*-.42}s`,fontSize:`${14+(i%4)*5}px`}}>{["💗","🎉","✨","💖","💕"][i%5]}</span>)}
        <div className="relative z-10 max-w-sm rounded-[2rem] border border-white/80 bg-white/95 px-7 py-8 text-center shadow-2xl" style={{animation:"seek-pop .55s ease-out both"}}>
          <div className="mb-3 text-5xl">🎉</div><h4 className="font-serif text-2xl font-bold text-rose-600 sm:text-3xl">¡Felicidades, lo has encontrado!</h4><p className="mt-2 text-2xl">❤️</p>
        </div>
      </div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-muted-foreground"><Search className="mr-1 inline h-3.5 w-3.5"/> Arrastra para moverte · Pellizca o usa la rueda para ampliar</p>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Alejar" onClick={()=>zoomAt(zoom/1.35)} className="grid h-9 w-9 place-items-center rounded-full border bg-white shadow-sm"><Minus size={16}/></button>
        <span className="min-w-12 text-center text-xs font-semibold tabular-nums">{Math.round(zoom*100)}%</span>
        <button type="button" aria-label="Acercar" onClick={()=>zoomAt(zoom*1.35)} className="grid h-9 w-9 place-items-center rounded-full border bg-white shadow-sm"><Plus size={16}/></button>
        <button type="button" aria-label="Restablecer zoom" onClick={()=>{setZoom(1);setPan({x:0,y:0})}} className="grid h-9 w-9 place-items-center rounded-full border bg-white shadow-sm"><RotateCcw size={15}/></button>
      </div>
    </div>
  </div>;
}
