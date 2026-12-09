"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ScheduleData, TaskView } from "@/lib/schedule";
import { STATUS } from "@/lib/labels";
import { shortDate, weekInfo, monthLabel } from "@/lib/weeks";
import { TaskDialog, type DialogTarget } from "./task-dialog";

type Props = {
  data: ScheduleData;
  isAdmin: boolean;
  currentWeek: string;
  /** Mode cetak: tanpa tombol & interaksi. */
  readOnly?: boolean;
};

const shortWeek = (start: string) => {
  const w = weekInfo(start);
  return `M${w.index} ${monthLabel(w.month, true)}`;
};

export function ScheduleBoard({ data, isAdmin, currentWeek, readOnly }: Props) {
  const [target, setTarget] = useState<DialogTarget | null>(null);
  // Tiap minggu membawa info bulan (selang-seling warna) & apakah minggu terakhir bulannya (garis pemisah tebal).
  const weeks = data.months.flatMap((m, mi) =>
    m.weeks.map((w, wi) => ({ ...w, alt: mi % 2 === 1, monthEnd: wi === m.weeks.length - 1 })),
  );

  const byCell = useMemo(() => {
    const map = new Map<string, TaskView[]>();
    for (const t of data.tasks) {
      const key = `${t.activityId}|${t.weekStart}`;
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    return map;
  }, [data.tasks]);

  const officerName = useMemo(() => new Map(data.officers.map((o) => [o.id, o.name])), [data.officers]);

  if (!data.teams.length) {
    return (
      <div className="card p-8 text-center text-sm text-slate-500">
        {data.filtered || data.params.team ? (
          "Tidak ada task yang cocok dengan filter."
        ) : isAdmin ? (
          <>
            Belum ada tim kerja.{" "}
            <Link href="/tim" className="text-blue-700 underline">
              Tambahkan tim & kegiatan
            </Link>
            .
          </>
        ) : (
          "Belum ada tim kerja."
        )}
      </div>
    );
  }

  // Lebar kolom tetap agar kolom sticky bisa ditumpuk.
  // Di HP kolom Tim disembunyikan (nama tim tampil di sel kegiatan) agar lebih banyak minggu terlihat.
  const teamCol = readOnly ? "w-24 min-w-24 max-w-24" : "left-0 hidden w-28 min-w-28 max-w-28 sm:table-cell";
  const actCol = readOnly
    ? "w-36 min-w-36 max-w-36"
    : "left-0 w-32 min-w-32 max-w-32 sm:left-28 sm:w-44 sm:min-w-44 sm:max-w-44";
  const sticky = readOnly ? "" : "sticky";
  // Kolom minggu dibuat ringkas agar ±3–4 bulan muat di layar laptop.
  const weekCol = "w-[4.75rem] min-w-[4.75rem] max-w-[4.75rem]";
  const monthBorder = (end: boolean) => (end ? "border-r-[3px] border-r-komdigi-navy/70" : "border-r border-r-slate-200");

  return (
    <>
      <div className={readOnly ? "" : "card max-h-[calc(100dvh-14rem)] min-h-64 overflow-auto"}>
        <table className="border-separate border-spacing-0 text-[11px] sm:text-xs [print-color-adjust:exact]">
          <thead className={readOnly ? "" : "sticky top-0 z-20"}>
            <tr>
              <th
                rowSpan={2}
                className={`${sticky} ${teamCol} z-10 border-r border-b border-komdigi-navy/30 bg-komdigi-navy p-2 text-left text-white`}
              >
                Tim Kerja
              </th>
              <th
                rowSpan={2}
                className={`${sticky} ${actCol} z-10 border-r-[3px] border-b border-r-komdigi-navy/70 border-b-komdigi-navy/30 bg-komdigi-navy p-2 text-left text-white`}
              >
                Kegiatan
              </th>
              {data.months.map((m, mi) => (
                <th
                  key={m.month}
                  colSpan={m.weeks.length}
                  className={`border-b border-white/30 px-1 py-1.5 text-center text-xs font-bold tracking-wide uppercase sm:text-sm ${monthBorder(true)} ${
                    mi % 2 === 1 ? "bg-komdigi-cyan text-komdigi-navy" : "bg-komdigi-blue text-white"
                  }`}
                >
                  {m.label}
                </th>
              ))}
            </tr>
            <tr>
              {weeks.map((w) => (
                <th
                  key={w.start}
                  title={`${shortDate(w.start)} – ${shortDate(w.end)}`}
                  className={`${weekCol} border-b border-b-komdigi-navy/20 px-0.5 py-1 text-center font-bold ${monthBorder(w.monthEnd)} ${
                    w.start === currentWeek
                      ? "bg-komdigi-gold text-komdigi-navy"
                      : w.alt
                        ? "bg-komdigi-aqua text-komdigi-cyan-ink"
                        : "bg-komdigi-sky text-komdigi-blue"
                  }`}
                >
                  M{w.index}
                  <span className="block text-[10px] font-normal text-slate-600">{shortDate(w.start)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.teams.map((team) => {
              const rows = team.activities.length ? team.activities : [null];
              return rows.map((act, i) => (
                <tr key={`${team.id}-${act?.id ?? "x"}`} className="align-top">
                  {i === 0 && (
                    <th
                      rowSpan={rows.length}
                      scope="rowgroup"
                      className={`${sticky} ${teamCol} z-[5] border-r border-b border-slate-200 bg-komdigi-sky p-2 text-left align-middle font-semibold text-komdigi-navy`}
                    >
                      {team.name}
                    </th>
                  )}
                  {/* Tinggi baris seragam: nama kegiatan dipotong 2 baris (lengkapnya di tooltip). */}
                  <th
                    scope="row"
                    className={`${sticky} ${actCol} z-[5] h-14 border-r-[3px] border-b border-r-komdigi-navy/70 border-b-slate-200 bg-white px-2 py-1 text-left align-middle font-medium text-slate-800`}
                    title={[act?.name, act?.description].filter(Boolean).join("\n") || undefined}
                  >
                    {!readOnly && <span className="block truncate text-[10px] font-semibold text-komdigi-cyan-ink sm:hidden">{team.name}</span>}
                    {act ? (
                      <span className={readOnly ? "" : "line-clamp-2"}>{act.name}</span>
                    ) : (
                      <span className="text-slate-400 italic">Belum ada kegiatan</span>
                    )}
                  </th>
                  {weeks.map((w) => {
                    const cellTasks = act ? (byCell.get(`${act.id}|${w.start}`) ?? []) : [];
                    return (
                      <td
                        key={w.start}
                        className={`group ${weekCol} h-14 border-b border-slate-200 p-0.5 ${monthBorder(w.monthEnd)} ${
                          w.start === currentWeek ? "bg-amber-50" : w.alt ? "bg-komdigi-aqua/50" : "bg-white"
                        }`}
                      >
                        <div className="flex h-full min-h-12 flex-col gap-0.5">
                          {cellTasks.map((t) => (
                            <TaskChip
                              key={t.id}
                              task={t}
                              officerName={officerName}
                              readOnly={readOnly}
                              onOpen={() => act && setTarget({ kind: "edit", task: t, activity: act, teamName: team.name, teamId: team.id })}
                            />
                          ))}
                          {act && isAdmin && !readOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                setTarget({ kind: "new", activity: act, teamName: team.name, teamId: team.id, weekStart: w.start })
                              }
                              className="min-h-5 flex-1 rounded border border-dashed border-transparent text-slate-400 hover:border-komdigi-blue/40 hover:bg-komdigi-sky hover:text-komdigi-blue focus:border-komdigi-blue/40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                              aria-label={`Tambah task ${act.name} minggu ${shortDate(w.start)}`}
                            >
                              +
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      {!readOnly && <Legend />}

      {target && (
        <TaskDialog
          key={target.kind === "edit" ? `e${target.task.id}` : `n${target.activity.id}${target.weekStart}`}
          target={target}
          officers={data.officers}
          isAdmin={isAdmin}
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}

function TaskChip({
  task,
  officerName,
  onOpen,
  readOnly,
}: {
  task: TaskView;
  officerName: Map<number, string>;
  onOpen: () => void;
  readOnly?: boolean;
}) {
  const s = STATUS[task.status];
  const names = task.officerIds.map((id) => officerName.get(id)).filter(Boolean) as string[];
  const content = (
    <>
      <span className="flex items-start gap-0.5">
        <span aria-hidden className="shrink-0">{s.symbol}</span>
        <span className={readOnly ? "" : "line-clamp-2 break-words"}>{task.title}</span>
      </span>
      {task.status === "diganti" && task.replacementType === "jadwal_ulang" && task.replacementWeek && (
        <span className="block truncate text-[10px] no-underline">→ {shortWeek(task.replacementWeek)}</span>
      )}
      {task.status === "diganti" && task.replacementType === "ganti_kegiatan" && (
        <span className="block truncate text-[10px]">⇄ {task.replacementActivity}</span>
      )}
      {task.fromWeek && <span className="block truncate text-[10px] text-slate-500">← {shortWeek(task.fromWeek)}</span>}
      {names.length > 0 && (
        <span className="block truncate text-[10px] text-slate-500">👤 {names.join(", ")}</span>
      )}
    </>
  );
  const tip = [
    task.title,
    s.label,
    task.status === "diganti" && task.replacementType === "jadwal_ulang" && task.replacementWeek
      ? `Dijadwal ulang ke ${shortWeek(task.replacementWeek)}`
      : null,
    task.status === "diganti" && task.replacementType === "ganti_kegiatan" ? `Diganti: ${task.replacementActivity}` : null,
    task.fromWeek ? `Jadwal ulang dari ${shortWeek(task.fromWeek)}` : null,
    names.length ? `Petugas: ${names.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const cls = `block w-full min-w-0 rounded border px-1 py-0.5 text-left leading-tight ${s.chip}`;
  if (readOnly) return <div className={cls}>{content}</div>;
  return (
    <button
      type="button"
      onClick={onOpen}
      title={tip}
      className={`${cls} hover:ring-2 hover:ring-komdigi-blue/30 focus:ring-2 focus:ring-komdigi-blue/50 focus:outline-none`}
      aria-label={`${task.title} — ${s.label}`}
    >
      {content}
    </button>
  );
}

function Legend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
      {Object.entries(STATUS).map(([k, s]) => (
        <li key={k} className="flex items-center gap-1">
          <span className={`inline-block rounded border px-1 ${s.chip}`}>{s.symbol}</span> {s.label}
        </li>
      ))}
      <li className="flex items-center gap-1">
        <span className="inline-block h-3 w-3 rounded bg-komdigi-gold" /> Minggu ini
      </li>    </ul>
  );
}
