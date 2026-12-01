// @ts-nocheck
import { useRef, useState } from "react";
import { ArrowLeft, Download, RotateCcw, RotateCw, Trash2, Undo2, Upload, Plus, Minus } from "lucide-react";

const destinations = [
  { id: "fr", name: "Francia", flag: "🇫🇷", x: 48, y: 30, landmark: "La ciudad de las luces", line: "Un paseo por París, una baguette y tú. El plan perfecto.", stickers: ["🥖", "🗼", "🥸", "🧀", "🧑‍🎨", "❤️", "🕶️"] },
  { id: "it", name: "Italia", flag: "🇮🇹", x: 51, y: 42, landmark: "La dolce vita", line: "Pasta, pizza y perderse por calles preciosas contigo.", stickers: ["🍕", "🍝", "🍦", "🛵", "🤌", "❤️", "🕶️"] },
  { id: "us", name: "Estados Unidos", flag: "🇺🇸", x: 23, y: 34, landmark: "Una aventura enorme", line: "De Nueva York a cualquier sitio, mientras sea contigo.", stickers: ["🗽", "🍔", "🧢", "🗽", "⭐", "❤️", "🕶️"] },
  { id: "jp", name: "Japón", flag: "🇯🇵", x: 82, y: 37, landmark: "Entre luces y cerezos", line: "Un viaje de película, sushi y mil fotos juntos.", stickers: ["🍣", "🍜", "🌸", "🗻", "🎌", "❤️", "👓"] },
  { id: "gr", name: "Grecia", flag: "🇬🇷", x: 55, y: 45, landmark: "Una escapada azul", line: "Casitas blancas, mar turquesa y cero ganas de volver.", stickers: ["🏛️", "🏺", "🫒", "🐬", "☀️", "❤️", "🕶️"] },
  { id: "uk", name: "Reino Unido", flag: "🇬🇧", x: 46, y: 25, landmark: "Una tarde londinense", line: "Un paseo, algo calentito y muchas tonterías juntos.", stickers: ["🫖", "🚌", "🎡", "👑", "☂️", "❤️", "🕶️"] },
  { id: "mv", name: "Maldivas", flag: "🇲🇻", x: 66, y: 65, landmark: "Nuestro paraíso", line: "Agua cristalina, arena blanca y nuestro propio mundo.", stickers: ["🏝️", "🐚", "🐠", "🥥", "🩴", "❤️", "😎"] },
  { id: "es", name: "España", flag: "🇪🇸", x: 45, y: 41, landmark: "Siempre hay un lugar al que volver", line: "Nuestro punto de partida y un montón de sitios por descubrir.", stickers: ["💃", "🥘", "⚽", "🌞", "🍦", "❤️", "🕶️"] },
];

const uid = () => Math.random().toString(36).slice(2, 10);

export function WorldMapDay3() {
  const [active, setActive] = useState(null);
  const [visited, setVisited] = useState([]);
  const [photos, setPhotos] = useState({});
  const [edits, setEdits] = useState({});
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [history, setHistory] = useState({});
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const fileRef = useRef(null);

  const country = destinations.find((d) => d.id === active);
  const stickers = active ? (edits[active] || []) : [];
  const photo = active ? photos[active] : null;
  const chosen = stickers.find((s) => s.id === selectedSticker);

  const saveHistory = () => {
    if (!active) return;
    setHistory((h) => ({ ...h, [active]: [...(h[active] || []), stickers.map((s) => ({ ...s }))].slice(-20) }));
  };

  const updateStickers = (next) => setEdits((all) => ({ ...all, [active]: next }));

  const openCountry = (id) => {
    setActive(id);
    setVisited((v) => v.includes(id) ? v : [...v, id]);
    setSelectedSticker(null);
  };

  const addSticker = (emoji) => {
    saveHistory();
    const item = { id: uid(), emoji, x: 50, y: 50, scale: 1, rotation: 0 };
    updateStickers([...stickers, item]);
    setSelectedSticker(item.id);
  };

  const moveSticker = (event) => {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((event.clientY - rect.top) / rect.height) * 100));
    const id = dragRef.current.id;
    updateStickers(stickers.map((s) => s.id === id ? { ...s, x, y } : s));
  };

  const startTrayDrag = (event, emoji) => {\n    event.preventDefault();\n    saveHistory();\n    const item = { id: uid(), emoji, x: 50, y: 50, scale: 1, rotation: 0 };\n    updateStickers([...stickers, item]);\n    setSelectedSticker(item.id);\n    dragRef.current = { id: item.id };\n    event.currentTarget.setPointerCapture?.(event.pointerId);\n  };\n\n  const startDrag = (event, item) => {
    event.preventDefault();
    event.stopPropagation();
    saveHistory();
    setSelectedSticker(item.id);
    dragRef.current = { id: item.id };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const finishDrag = () => { dragRef.current = null; };

  const changeSelected = (key, amount) => {
    if (!chosen) return;
    saveHistory();
    updateStickers(stickers.map((s) => s.id === chosen.id ? { ...s, [key]: key === "scale" ? Math.max(0.45, Math.min(2.5, s.scale + amount)) : s.rotation + amount } : s));
  };

  const removeSelected = () => {
    if (!chosen) return;
    saveHistory();
    updateStickers(stickers.filter((s) => s.id !== chosen.id));
    setSelectedSticker(null);
  };

  const undo = () => {
    if (!active || !(history[active] || []).length) return;
    const stack = [...history[active]];
    const previous = stack.pop();
    setHistory((h) => ({ ...h, [active]: stack }));
    updateStickers(previous || []);
    setSelectedSticker(null);
  };

  const reset = () => {
    if (!stickers.length) return;
    saveHistory();
    updateStickers([]);
    setSelectedSticker(null);
  };

  const uploadPhoto = (file) => {
    if (!file || !active) return;
    const reader = new FileReader();
    reader.onload = () => setPhotos((all) => ({ ...all, [active]: reader.result }));
    reader.readAsDataURL(file);
  };

  const saveMemory = async () => {
    if (!country) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1100;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      if (photo) {
        const img = new Image();
        img.onload = () => {
          const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          drawOverlay();
        };
        img.src = photo;
      } else {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, "#e8d9d4");
        gradient.addColorStop(.52, "#b8d7dc");
        gradient.addColorStop(1, "#667f91");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(25,35,48,.20)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawOverlay();
      }
    };

    const drawOverlay = () => {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      stickers.forEach((s) => {
        ctx.save();
        ctx.translate((s.x / 100) * canvas.width, (s.y / 100) * canvas.height);
        ctx.rotate((s.rotation * Math.PI) / 180);
        ctx.font = `${Math.round(112 * s.scale)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.fillText(s.emoji, 0, 0);
        ctx.restore();
      });
      if (!photo) {
        ctx.fillStyle = "rgba(255,255,255,.92)";
        ctx.font = '600 58px Georgia, serif';
        ctx.fillText(`${country.flag} ${country.name}`, canvas.width / 2, canvas.height * .82);
        ctx.font = '30px Arial, sans-serif';
        ctx.fillText("Nuestro próximo recuerdo", canvas.width / 2, canvas.height * .89);
      }
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `nuestro-recuerdo-${country.id}.png`;
        link.click();
        URL.revokeObjectURL(url);
      }, "image/png");
    };
    draw();
  };

  if (!country) {
    return (
      <div className="w-full space-y-4">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[.28em] text-rose-400">LUCÍA ♥ GONZALO · PASAPORTE 001</p>
          <h3 className="mt-2 font-serif text-3xl sm:text-4xl">El mapa del mundo</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Ocho destinos, infinitas historias por inventar. Elige un país para abrir nuestro pequeño estudio de recuerdos.</p>
        </div>
        <div className="relative mx-auto aspect-[1.45/1] w-full overflow-hidden rounded-[1.7rem] border border-white/70 bg-gradient-to-br from-sky-50 via-[#f4eee8] to-rose-50 shadow-inner">
          <svg viewBox="0 0 1000 650" className="absolute inset-0 h-full w-full" aria-label="Mapa ilustrado del mundo">
            <defs><linearGradient id="ocean" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#edf5f4"/><stop offset="1" stopColor="#e9e1df"/></linearGradient></defs>
            <rect width="1000" height="650" fill="url(#ocean)" />
            <g fill="#c6d8d1" stroke="#fff" strokeWidth="5" strokeLinejoin="round" opacity=".92">
              <path d="M75 145l65-48 92 5 39 38-20 45-38 16-9 49-42 35-29-23-14-61-43-15z"/>
              <path d="M245 330l42 19 29 63-17 73-25 76-25-29-10-79-23-57z"/>
              <path d="M410 125l65-34 75 13 32 40-30 30-58 5-23 42-38-13-31-39z"/>
              <path d="M466 242l63-25 68 20 34 61-20 93-43 70-52-19-24-78-47-57z"/>
              <path d="M575 135l101-52 135 28 92 70-24 56-94 10-50 47-66-31-40-59-62-10z"/>
              <path d="M785 390l59-17 52 33-15 51-60 12-44-35z"/>
              <path d="M650 455l40-9 22 32-27 28-37-15z"/>
              <path d="M330 112l-18-27 24-14 28 21-9 27z"/>
            </g>
            <g fill="none" stroke="#fff" strokeWidth="2" opacity=".55"><path d="M0 216h1000M0 433h1000M250 0v650M500 0v650M750 0v650"/></g>
          </svg>
          {destinations.map((d) => (
            <button key={d.id} type="button" onClick={() => openCountry(d.id)} title={d.name} aria-label={`Abrir ${d.name}`} className="group relative z-10">
              <span className="relative grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-white/90 text-xl shadow-lg transition duration-300 group-hover:scale-125 group-focus-visible:scale-125">{d.flag}<i className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-rose-400" /></span>
              <span className="mt-1 block whitespace-nowrap rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm">{d.name}</span>
            </button>
          ).map((node, i) => {
            const d = destinations[i];
            return <div key={d.id} style={{ left: `${d.x}%`, top: `${d.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2">{node}</div>;
          })}
          <div className="absolute bottom-3 left-3 rounded-full border border-white/70 bg-white/80 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-slate-600 backdrop-blur">✦ NUESTRO MAPA · 2026</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/70 px-4 py-3 text-sm shadow-sm">
          <span className="font-medium text-slate-700">✈️ Pasaporte de nuestros viajes</span>
          <span className="font-semibold text-rose-500">{visited.length}/8 países descubiertos</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {destinations.map((d) => <button key={d.id} type="button" onClick={() => openCountry(d.id)} className="rounded-xl border border-border/70 bg-white/70 px-3 py-2 text-left text-xs transition hover:-translate-y-0.5 hover:bg-white"><span className="mr-2">{d.flag}</span><span className="font-medium">{d.name}</span><span className="float-right text-rose-400">{visited.includes(d.id) ? "✓" : "↗"}</span></button>)}
        </div>
      </div>
    );
  }

  return (
    <div onPointerMove={moveSticker} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="fixed inset-0 z-[120] overflow-y-auto bg-[#f7f1ed] text-slate-800">
      <div className="mx-auto min-h-full w-full max-w-7xl px-3 pb-8 pt-4 sm:px-6 sm:pt-6">
        <header className="mb-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => { setActive(null); setSelectedSticker(null); }} className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2 text-sm font-semibold shadow-sm"><ArrowLeft size={16}/> Mapa</button>
          <div className="text-right"><p className="text-xs font-semibold tracking-[.2em] text-rose-400">DESTINO SELECCIONADO</p><p className="font-serif text-lg">{country.flag} {country.name}</p></div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
          <section className="min-w-0">
            <div className="mb-3 text-center sm:text-left"><p className="text-xs font-semibold tracking-[.25em] text-rose-400">{country.landmark.toUpperCase()}</p><h2 className="mt-1 font-serif text-3xl sm:text-4xl">{country.name}, contigo</h2><p className="mt-1 text-sm text-slate-500">{country.line}</p></div>
            <div ref={stageRef} onClick={() => setSelectedSticker(null)} className="relative mx-auto aspect-[4/3] w-full max-w-4xl overflow-hidden rounded-[1.4rem] border-4 border-white bg-gradient-to-br from-[#d6e5e5] via-[#d7c5bd] to-[#758d9b] shadow-xl touch-none">
              {photo ? <img src={photo} alt={`Foto de recuerdo en ${country.name}`} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,.6),transparent_35%),linear-gradient(140deg,#d9e8e5,#c6b7b2_55%,#6f8490)] text-center"><span className="text-6xl drop-shadow sm:text-8xl">{country.flag}</span><p className="mt-4 font-serif text-3xl text-white drop-shadow-lg sm:text-5xl">{country.name}</p><p className="mt-2 rounded-full bg-white/35 px-4 py-1 text-xs text-white backdrop-blur">Sube una foto vuestra para personalizar este destino</p></div>}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/35 to-transparent p-4 text-right text-xs font-medium tracking-widest text-white/90">L ♥ G · PASAPORTE DE RECUERDOS</div>
              {stickers.map((s) => <button key={s.id} type="button" onPointerDown={(e) => startDrag(e, s)} onClick={(e) => { e.stopPropagation(); setSelectedSticker(s.id); }} style={{ left: `${s.x}%`, top: `${s.y}%`, transform: `translate(-50%,-50%) rotate(${s.rotation}deg) scale(${s.scale})` }} className={`absolute z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl p-1 text-4xl drop-shadow-md sm:text-6xl ${selectedSticker === s.id ? "outline outline-2 outline-white outline-offset-2" : ""}`} aria-label={`Sticker ${s.emoji}`}>{s.emoji}</button>)}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-between">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 shadow-sm"><Upload size={15}/> Subir foto vuestra<input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadPhoto(e.target.files?.[0])}/></label>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={undo} disabled={!(history[active] || []).length} className="rounded-full border bg-white px-3 py-2 text-xs disabled:opacity-40"><Undo2 size={14} className="mr-1 inline"/> Deshacer</button>
                <button type="button" onClick={reset} disabled={!stickers.length} className="rounded-full border bg-white px-3 py-2 text-xs disabled:opacity-40"><RotateCcw size={14} className="mr-1 inline"/> Reiniciar</button>
              </div>
            </div>
          </section>

          <aside className="rounded-[1.4rem] border border-white bg-white/85 p-4 shadow-sm">
            <div className="flex items-center justify-between"><div><p className="text-xs font-semibold tracking-[.2em] text-rose-400">STICKER STUDIO</p><h3 className="font-serif text-2xl">¡A decorar!</h3></div><span className="text-2xl">✦</span></div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">Toca un sticker para añadirlo. Después, arrástralo sobre la foto y selecciónalo para editarlo.</p>
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-4 lg:grid-cols-3">{country.stickers.map((emoji, i) => <button key={`${emoji}-${i}`} type="button" onPointerDown={(e) => startTrayDrag(e, emoji)} className="grid aspect-square touch-none place-items-center rounded-xl border border-rose-100 bg-rose-50/70 text-3xl transition hover:scale-105 hover:bg-rose-100 active:scale-95">{emoji}</button>)}</div>
            {chosen ? <div className="mt-5 rounded-2xl bg-[#f8eeeb] p-3">
              <p className="text-xs font-bold tracking-wider text-rose-500">STICKER SELECCIONADO</p><p className="my-2 text-center text-4xl">{chosen.emoji}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => changeSelected("scale", .12)} className="rounded-lg bg-white py-2 text-xs font-semibold"><Plus size={14} className="mr-1 inline"/> Tamaño</button>
                <button type="button" onClick={() => changeSelected("scale", -.12)} className="rounded-lg bg-white py-2 text-xs font-semibold"><Minus size={14} className="mr-1 inline"/> Tamaño</button>
                <button type="button" onClick={() => changeSelected("rotation", -15)} className="rounded-lg bg-white py-2 text-xs font-semibold"><RotateCcw size={14} className="mr-1 inline"/> Girar -</button>
                <button type="button" onClick={() => changeSelected("rotation", 15)} className="rounded-lg bg-white py-2 text-xs font-semibold"><RotateCw size={14} className="mr-1 inline"/> Girar +</button>
              </div>
              <button type="button" onClick={removeSelected} className="mt-2 w-full rounded-lg bg-white py-2 text-xs font-semibold text-rose-600"><Trash2 size={14} className="mr-1 inline"/> Eliminar sticker</button>
            </div> : <div className="mt-5 rounded-2xl border border-dashed border-rose-200 p-3 text-center text-xs text-slate-500">Selecciona un sticker de la foto para cambiar su tamaño, girarlo o eliminarlo.</div>}
            <button type="button" onClick={saveMemory} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#b85e71] px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#a84e63]"><Download size={17}/> Guardar recuerdo PNG</button>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">La imagen se guarda en tu dispositivo sin los controles del editor.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
