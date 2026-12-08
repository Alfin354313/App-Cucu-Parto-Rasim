"use client";

import { useMemo, useRef, useState } from "react";

type Member = {
  id: string;
  full_name: string;
  nickname: string | null;
  generation_id: string | null;
  generation_number: number | null;
  generation_label: string | null;
};
type Relationship = {
  id: string;
  from_member_id: string;
  to_member_id: string;
  relationship_type: string;
};
type Props = { members: Member[]; relationships: Relationship[] };

export default function FamilyTreeCanvas({ members, relationships }: Props) {
  const [search, setSearch] = useState("");
  const [generation, setGeneration] = useState("all");
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, x: 0, y: 0, left: 0, top: 0 });
  const nameById = useMemo(() => new Map(members.map(m => [m.id, m.full_name])), [members]);

  const generations = useMemo(() => {
    const map = new Map<string, { id: string; label: string; number: number; members: Member[] }>();
    for (const member of members) {
      const id = member.generation_id ?? "unknown";
      const current = map.get(id) ?? {
        id,
        label: member.generation_label ?? "Generasi belum ditentukan",
        number: member.generation_number ?? 9999,
        members: []
      };
      current.members.push(member);
      map.set(id, current);
    }
    return [...map.values()].sort((a, b) => a.number - b.number);
  }, [members]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id-ID");
    return generations
      .filter(group => generation === "all" || group.id === generation)
      .map(group => ({
        ...group,
        members: group.members.filter(member =>
          !term || member.full_name.toLocaleLowerCase("id-ID").includes(term) ||
          (member.nickname ?? "").toLocaleLowerCase("id-ID").includes(term)
        )
      }))
      .filter(group => group.members.length > 0);
  }, [generations, generation, search]);

  const connectorPaths = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    filtered.forEach((group, groupIndex) => {
      group.members.forEach(member => positions.set(member.id, {
        x: groupIndex * 308,
        y: 168 + group.members.findIndex(item => item.id === member.id) * 172
      }));
    });
    return relationships
      .filter(r => r.relationship_type === "parent")
      .map(r => {
        const parent = positions.get(r.from_member_id);
        const child = positions.get(r.to_member_id);
        if (!parent || !child || child.x <= parent.x) return null;
        const startX = parent.x + 288;
        const endX = child.x;
        const middleX = (startX + endX) / 2;
        return `M ${startX} ${parent.y} C ${middleX} ${parent.y}, ${middleX} ${child.y}, ${endX} ${child.y}`;
      })
      .filter((path): path is string => Boolean(path));
  }, [filtered, relationships]);

  const canvasWidth = Math.max(308, filtered.length * 308);
  const canvasHeight = Math.max(220, Math.max(0, ...filtered.map(group => group.members.length)) * 172 + 260);

  function startPan(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !viewport.current) return;
    drag.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
      left: viewport.current.scrollLeft,
      top: viewport.current.scrollTop
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function movePan(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current.active || !viewport.current) return;
    viewport.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
    viewport.current.scrollTop = drag.current.top - (event.clientY - drag.current.y);
  }

  function stopPan() {
    drag.current.active = false;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari anggota..." className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#18345b]" />
        <select value={generation} onChange={e => setGeneration(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="all">Semua generasi</option>
          {generations.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
        </select>
        <button type="button" onClick={() => setZoom(z => Math.max(.55, +(z - .1).toFixed(2)))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Perkecil">−</button>
        <span className="min-w-12 text-center text-xs tabular-nums text-slate-500">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom(z => Math.min(1.6, +(z + .1).toFixed(2)))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Perbesar">+</button>
        <button type="button" onClick={() => { setZoom(1); setSearch(""); setGeneration("all"); if (viewport.current) { viewport.current.scrollTo({ left: 0, top: 0, behavior: "smooth" }); } }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">Reset</button>
      </div>

      <p className="mb-3 text-xs text-slate-500">Geser dengan scroll atau tarik area bagan menggunakan mouse. Pilih nama untuk menelusuri hubungan yang tercatat.</p>
      <div
        ref={viewport}
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={stopPan}
        onPointerCancel={stopPan}
        onLostPointerCapture={stopPan}
        className="max-h-[72vh] overflow-auto rounded-xl border border-slate-100 bg-[#f8fafc] p-4"
        style={{ cursor: drag.current.active ? "grabbing" : "grab" }}
      >
        <div className="relative flex min-w-max items-start gap-5 p-2" style={{ transform: `scale(${zoom})`, transformOrigin: "top left", width: canvasWidth + 16, minHeight: canvasHeight }}>
          <svg aria-hidden="true" className="pointer-events-none absolute left-2 top-2 z-0" width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}>
            <defs><marker id="family-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#c49a50" /></marker></defs>
            {connectorPaths.map((path, index) => <path key={index} d={path} fill="none" stroke="#c49a50" strokeWidth="2" opacity="0.8" markerEnd="url(#family-arrow)" />)}
          </svg>
          {filtered.map(group => (
            <div key={group.id} className="relative z-10 w-72 shrink-0">
              <div className="mb-3 h-[76px] rounded-xl bg-[#18345b] px-4 py-3 text-white">
                <p className="text-xs text-blue-200">{group.number === 9999 ? "Kelompok" : `Generasi ${group.number}`}</p>
                <h2 className="font-semibold">{group.label}</h2>
                <p className="mt-1 text-xs text-blue-200">{group.members.length} anggota tampil</p>
              </div>
              <div className="space-y-3">
                {group.members.map(member => {
                  const parents = relationships.filter(r => r.relationship_type === "parent" && r.to_member_id === member.id).map(r => nameById.get(r.from_member_id)).filter(Boolean);
                  const children = relationships.filter(r => r.relationship_type === "parent" && r.from_member_id === member.id).map(r => nameById.get(r.to_member_id)).filter(Boolean);
                  const spouses = relationships.filter(r => r.relationship_type === "spouse" && (r.from_member_id === member.id || r.to_member_id === member.id)).map(r => nameById.get(r.from_member_id === member.id ? r.to_member_id : r.from_member_id)).filter(Boolean);
                  const siblings = relationships.filter(r => r.relationship_type === "sibling" && (r.from_member_id === member.id || r.to_member_id === member.id)).map(r => nameById.get(r.from_member_id === member.id ? r.to_member_id : r.from_member_id)).filter(Boolean);
                  return (
                    <article key={member.id} className="h-[160px] overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                      <h3 className="font-semibold text-[#18345b]">{member.full_name}</h3>
                      {member.nickname ? <p className="text-xs text-slate-400">({member.nickname})</p> : null}
                      <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        {parents.length ? <p><span className="font-semibold text-slate-500">Orang tua:</span> {parents.join(", ")}</p> : null}
                        {spouses.length ? <p><span className="font-semibold text-slate-500">Pasangan:</span> {spouses.join(", ")}</p> : null}
                        {children.length ? <p><span className="font-semibold text-slate-500">Anak:</span> {children.join(", ")}</p> : null}
                        {siblings.length ? <p><span className="font-semibold text-slate-500">Saudara:</span> {siblings.join(", ")}</p> : null}
                        {!parents.length && !spouses.length && !children.length && !siblings.length ? <p className="italic text-slate-400">Belum ada relasi tercatat</p> : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
          {filtered.length === 0 ? <div className="w-full rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Tidak ada anggota yang cocok dengan pencarian/filter.</div> : null}
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-400">Garis berpanah menunjukkan arah relasi Orang Tua → Anak. Pasangan dan saudara ditampilkan pada detail setiap anggota.</p>
    </section>
  );
}
