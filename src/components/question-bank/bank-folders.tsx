"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, BookMarked, FolderOpen, Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { createBankCategory, deleteBankCategory, renameBankCategory } from "@/server/actions/question-bank";
import { createBankChapter, createBankSubject, deleteBankChapter, deleteBankSubject, moveBankChapter, renameBankChapter, renameBankSubject } from "@/server/actions/question-bank-general";
import { adminButton, ConfirmDelete, iconButton, MoveDialog, NameDialog, useBankRun } from "./bank-admin";
import { BankEmpty, BankTile, GENERAL, rowTileGrid, tileGrid, wideTileGrid } from "./bank-nav";

/**
 * The folder levels of the Question Bank — subjects, chapters, categories — as card grids. Staff
 * (the `question_bank` permission) also add, rename, move and delete from here.
 */

type Folder = { id: string; title: string; description?: string | null; detail: string; href: string; deletable?: boolean; deleteNote?: string };
type Editing = { kind: "add" } | { kind: "rename"; folder: Folder } | { kind: "delete"; folder: Folder } | { kind: "move"; folder: Folder } | null;

const tones = ["bg-indigo-50 text-indigo-700", "bg-emerald-50 text-emerald-700", "bg-amber-50 text-amber-800", "bg-sky-50 text-sky-700", "bg-rose-50 text-rose-700", "bg-violet-50 text-violet-700"];

// Subject cards each wear a soft colour of their own (owner, 2026-10-18: colourful, but easy on the eyes).
const softCards = [
  { surface: "border-sky-100 bg-sky-50 hover:border-sky-200", icon: "bg-sky-100 text-sky-700" },
  { surface: "border-emerald-100 bg-emerald-50 hover:border-emerald-200", icon: "bg-emerald-100 text-emerald-700" },
  { surface: "border-amber-100 bg-amber-50 hover:border-amber-200", icon: "bg-amber-100 text-amber-800" },
  { surface: "border-rose-100 bg-rose-50 hover:border-rose-200", icon: "bg-rose-100 text-rose-700" },
  { surface: "border-violet-100 bg-violet-50 hover:border-violet-200", icon: "bg-violet-100 text-violet-700" },
  { surface: "border-teal-100 bg-teal-50 hover:border-teal-200", icon: "bg-teal-100 text-teal-700" },
  { surface: "border-orange-100 bg-orange-50 hover:border-orange-200", icon: "bg-orange-100 text-orange-700" },
  { surface: "border-indigo-100 bg-indigo-50 hover:border-indigo-200", icon: "bg-indigo-100 text-indigo-700" },
  { surface: "border-lime-100 bg-lime-50 hover:border-lime-200", icon: "bg-lime-100 text-lime-800" },
  { surface: "border-pink-100 bg-pink-50 hover:border-pink-200", icon: "bg-pink-100 text-pink-700" },
];

/**
 * A colour per card that looks random but comes from the id, so a subject keeps its colour (and the
 * server and browser agree); a card never matches the one before it or the one above it (two per row).
 */
function softColours(ids: string[]) {
  const picked: number[] = [];
  for (const id of ids) {
    let pick = [...id].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 7) % softCards.length;
    while (pick === picked.at(-1) || pick === picked.at(-2)) pick = (pick + 1) % softCards.length;
    picked.push(pick);
  }
  return picked.map((index) => softCards[index]);
}

function FolderGrid({ folders, canEdit, icon, noun, empty, onAdd, onRename, onDelete, move, withDescription = false, colourful = false, header, rows = false }: {
  folders: Folder[];
  /** The breadcrumb: given, the add button sits at its right end instead of in a staff bar (saves height on phones). */
  header?: ReactNode;
  /** One short full-width row per item on phones. */
  rows?: boolean;
  /** Each card in its own soft colour (subjects). */
  colourful?: boolean;
  /** Chapters: a short description under the name, and one card per row on phones. */
  withDescription?: boolean;
  canEdit: boolean;
  icon: typeof FolderOpen;
  noun: string;
  empty: string;
  onAdd: (name: string, description: string) => Promise<unknown>;
  onRename: (id: string, name: string, description: string) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  move?: { title: string; targets: Array<{ id: string; label: string }>; onMove: (id: string, target: string) => Promise<unknown> };
}) {
  const [editing, setEditing] = useState<Editing>(null);
  const { busy, run } = useBankRun();
  const close = () => setEditing(null);
  const colours = colourful ? softColours(folders.map((folder) => folder.id)) : null;

  return <div className="space-y-3">
    {header ? <div className="flex min-h-9 items-center gap-2">
      <div className="min-w-0 flex-1">{header}</div>
      {canEdit ? <button type="button" onClick={() => setEditing({ kind: "add" })} aria-label={`নতুন ${noun} যোগ করো`} title={`নতুন ${noun}`} className={`${adminButton} shrink-0 bg-violet-50`}><Plus className="size-4" /> {noun}</button> : null}
    </div> : canEdit ? <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50/80 p-3">
      <span className="mr-auto text-xs font-semibold text-violet-900">Admin</span>
      <button type="button" onClick={() => setEditing({ kind: "add" })} className={adminButton}><Plus className="size-4" /> {noun} যোগ করো</button>
    </div> : null}

    {folders.length ? <div className={rows ? rowTileGrid : withDescription ? wideTileGrid : tileGrid}>
      {folders.map((folder, index) => <BankTile key={folder.id} href={folder.href} icon={icon} tone={colours ? colours[index].icon : tones[index % tones.length]} surface={colours?.[index].surface} title={folder.title} description={folder.description} detail={folder.detail} row={rows}
        actions={canEdit ? <>
          <button type="button" onClick={() => setEditing({ kind: "rename", folder })} aria-label={`${folder.title} নাম বদলাও`} title="নাম বদলাও" className={iconButton}><Pencil className="size-3.5" /></button>
          {move ? <button type="button" onClick={() => setEditing({ kind: "move", folder })} aria-label={`${folder.title} সরাও`} title="অন্য জায়গায় সরাও" className={iconButton}><ArrowRightLeft className="size-3.5" /></button> : null}
          {folder.deletable !== false ? <button type="button" onClick={() => setEditing({ kind: "delete", folder })} aria-label={`${folder.title} মুছো`} title="মুছো" className={`${iconButton} hover:bg-red-50 hover:text-red-600`}><Trash2 className="size-3.5" /></button> : null}
        </> : null} />)}
    </div> : <BankEmpty icon={icon} text={empty} />}

    <NameDialog open={editing?.kind === "add"} onOpenChange={(open) => !open && close()} title={`নতুন ${noun}`} label={`${noun}-এর নাম`} withDescription={withDescription} busy={busy}
      onSubmit={(name, description) => run(() => onAdd(name, description), `${noun} যোগ হলো`, close)} />
    <NameDialog open={editing?.kind === "rename"} onOpenChange={(open) => !open && close()} title={withDescription ? "নাম ও বর্ণনা বদলাও" : "নাম বদলাও"} label={`${noun}-এর নাম`} withDescription={withDescription}
      initial={editing?.kind === "rename" ? editing.folder.title : ""} initialDescription={editing?.kind === "rename" ? editing.folder.description ?? "" : ""} busy={busy}
      onSubmit={(name, description) => editing?.kind === "rename" && run(() => onRename(editing.folder.id, name, description), "সেভ হলো", close)} />
    <ConfirmDelete open={editing?.kind === "delete"} onOpenChange={(open) => !open && close()} busy={busy}
      title={`"${editing?.kind === "delete" ? editing.folder.title : ""}" মুছবে?`}
      description={editing?.kind === "delete" ? editing.folder.deleteNote ?? `${editing.folder.detail} — সব মুছে যাবে, ফেরানো যাবে না।` : ""}
      onConfirm={() => editing?.kind === "delete" && run(() => onDelete(editing.folder.id), "মুছে ফেলা হলো", close)} />
    {move ? <MoveDialog open={editing?.kind === "move"} onOpenChange={(open) => !open && close()} title={move.title} targets={move.targets} busy={busy}
      onSubmit={(target) => editing?.kind === "move" && run(() => move.onMove(editing.folder.id, target), "সরানো হলো", close)} /> : null}
  </div>;
}

/**
 * `base`: where the subject pages live. The admission track shows the same subjects and chapters
 * under /admission/subjects (owner, 2026-12-17: both tracks study the same lessons).
 */
export function SubjectGrid({ subjects, canEdit, header, base = GENERAL.href }: { subjects: Array<{ id: string; name: string; chapters: number }>; canEdit: boolean; header?: ReactNode; base?: string }) {
  const router = useRouter();
  return <FolderGrid canEdit={canEdit} icon={BookMarked} noun="Subject" empty="এখনো কোনো subject নেই।" colourful rows header={header}
    folders={subjects.map((subject) => ({ id: subject.id, title: subject.name, detail: subject.chapters ? `${subject.chapters}টি chapter` : "Chapter নেই", href: `${base}/${subject.id}` }))}
    onAdd={async (name) => { const { id } = await createBankSubject(name); router.push(`${base}/${id}`); }}
    onRename={renameBankSubject} onDelete={deleteBankSubject} />;
}

export function ChapterGrid({ subjectId, chapters, others, canEdit, base = GENERAL.href }: { subjectId: string; chapters: Array<{ id: string; name: string; description: string | null; articles: number; mcqs: number; shorts: number }>; others: Array<{ id: string; name: string }>; canEdit: boolean; /** As SubjectGrid's. */ base?: string }) {
  const router = useRouter();
  const detail = (chapter: (typeof chapters)[number]) => [chapter.articles && `${chapter.articles} article`, chapter.mcqs && `${chapter.mcqs} MCQ`, chapter.shorts && `${chapter.shorts} short`].filter(Boolean).join(" · ") || "এখনো খালি";
  return <FolderGrid canEdit={canEdit} icon={FolderOpen} noun="Chapter" empty="এই subject-এ এখনো কোনো chapter নেই।" withDescription
    folders={chapters.map((chapter) => ({ id: chapter.id, title: chapter.name, description: chapter.description, detail: detail(chapter), href: `${base}/${subjectId}/${chapter.id}` }))}
    onAdd={async (name, description) => { const { id } = await createBankChapter(subjectId, name, description); router.push(`${base}/${subjectId}/${id}`); }}
    onRename={renameBankChapter} onDelete={deleteBankChapter}
    move={{ title: "Chapter-টা কোন subject-এ যাবে?", targets: others.map((subject) => ({ id: subject.id, label: subject.name })), onMove: moveBankChapter }} />;
}

export function CategoryGrid({ categories, canEdit, header }: { categories: Array<{ id: string; name: string; slug: string; exam: string | null; sets: number; questions: number }>; canEdit: boolean; header?: ReactNode }) {
  const router = useRouter();
  return <FolderGrid canEdit={canEdit} icon={Landmark} noun="Category" empty="এখনো কোনো category নেই।" colourful rows header={header}
    folders={categories.map((category) => ({
      id: category.id, title: category.name, href: `/question-bank/previous/${category.slug}`,
      detail: category.sets ? `${category.sets}টি set · ${category.questions}টি প্রশ্ন` : "এখনো যোগ হয়নি",
      // The three exams carry the plan prices; a category with sets would lose them.
      deletable: !category.exam && !category.sets,
      deleteNote: "খালি category — মুছে ফেললে আর দেখা যাবে না।",
    }))}
    onAdd={async (name) => { const { slug } = await createBankCategory(name); router.push(`/question-bank/previous/${slug}`); }}
    onRename={renameBankCategory} onDelete={deleteBankCategory} />;
}
