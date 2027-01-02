"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { KINDS, type Pet } from "opencities/pets";
import { type Listed, fullName } from "@/lib/brand";
import { addressIn, type Key, localeOf, pathOf } from "@/lib/language";
import { type Built, formFor, MOST } from "@/lib/pets";
import { Footer, Header } from "./header";
import { usePlaces, useText } from "./text";

type Kind = (typeof KINDS)[number];
type Found = { user: string; built: Built[]; pets: Record<string, Pet[]> };
/** How many buildings show without a search. Some people made hundreds in one city. */
const FEW = 8;
const FIELD = "h-12 w-full min-w-0 rounded-lg border border-line bg-page px-4", CHOICE = "flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-2.5 text-start leading-tight", mark = (on: boolean) => (on ? "border-[#0b5cad] bg-[#d5e6f4] text-black" : "border-line bg-surface hover:border-muted");

/** Every pet, telling its joke. One of them is chosen. */
function Choose({ kind, onKind }: { kind: Kind; onKind: (kind: Kind) => void }) {
  const { t } = useText(), host = useRef<HTMLDivElement>(null), boxes = useRef(new Map<Kind, HTMLElement>()), show = useRef<{ play(kind: string): void; dispose(): void } | null>(null);
  useEffect(() => {
    let here = true;
    void import("opencities/pet-show").then(({ showPets }) => { if (here && host.current) show.current = showPets(host.current, KINDS.map((k) => ({ kind: k, box: boxes.current.get(k)! })), "/drive/pets/"); }).catch((e) => console.warn("Pets:", e));
    return () => { here = false; show.current?.dispose(); show.current = null; };
  }, []);
  return (
    <div ref={host} role="group" aria-labelledby="pets-pick" className="relative grid grid-cols-2 gap-3 sm:grid-cols-4">
      {KINDS.map((k) => (
        <button key={k} aria-pressed={k === kind} onClick={() => { onKind(k); show.current?.play(k); }} className={`grid overflow-hidden rounded-xl border-4 bg-[#cfe0ea] text-black ${k === kind ? "border-[#0b5cad]" : "border-transparent hover:border-[#7fb2dc]"}`}>
          <span ref={(o) => { if (o) boxes.current.set(k, o); }} className="block aspect-square w-full" />
          <span className={`py-2 text-center text-lg font-semibold ${k === kind ? "bg-[#0b5cad] text-white" : "bg-[#d5e6f4]"}`}>{t(`pets.${k}`)}</span>
        </button>
      ))}
    </div>
  );
}

/** Where somebody chooses a pet, and one of their own buildings for it. GitHub's form does the rest, so nobody has to approve it. */
export function LeavePet({ places: all }: { places: Listed[] }) {
  const { t, language } = useText(), places = usePlaces(all);
  const [kind, setKind] = useState<Kind>("duck"), [name, setName] = useState(""), [found, setFound] = useState<Found | null>(null), [state, setState] = useState<"" | "asking" | "failed">(""), [at, setAt] = useState(""), [on, setOn] = useState(""), [search, setSearch] = useState("");
  const turn = useRef(0), wanted = useRef<{ place?: string | null; on?: string | null }>({});
  /** Asks what somebody built. A link can already name a city and a building. */
  const ask = useCallback(async (who: string, want: { place?: string | null; on?: string | null } = {}) => {
    const user = who.trim().replace(/^@/, ""), mine = ++turn.current;
    if (!user) return;
    setState("asking"); setFound(null);
    try {
      const get = async (url: string, how?: RequestInit) => { const r = await fetch(url, how); if (!r.ok) throw new Error(`${r.status}`); return r.json(); };
      const [built, pets] = /^[a-z\d][a-z\d-]{0,38}$/i.test(user) ? await Promise.all([get("/api/pets/built", { method: "POST", body: user }) as Promise<Built[]>, get("/api/pets") as Promise<Found["pets"]>]) : [[], {}];
      if (mine !== turn.current) return;
      const first = built.find((b) => pathOf(b.id) === `/${want.place}`) ?? built[0];
      setFound({ user, built, pets }); setState(""); setAt(first?.id ?? ""); setSearch("");
      setOn(first && (want.on === "start" ? first.start : first.buildings.some((b) => b.id === want.on)) ? want.on! : "");
    } catch { if (mine === turn.current) setState("failed"); }
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search), user = q.get("user");
    wanted.current = { place: q.get("place"), on: q.get("on") };
    if (!user) return;
    // The name leaves the address again, so nobody passes it on with a link.
    q.delete("user"); history.replaceState(history.state, "", `${location.pathname}${q.size ? `?${q}` : ""}`);
    setName(user); void ask(user, wanted.current);
  }, [ask]);
  const city = found?.built.find((b) => b.id === at), place = places.find((p) => p.id === at), lives = found?.pets[at] ?? [], own = lives.find((p) => p.by.toLowerCase() === found?.user.toLowerCase());
  const taken = lives.some((p) => p !== own && p.on === "start"), full = !own && lives.length >= MOST, sort = (s: string) => s.toLocaleLowerCase(localeOf(language));
  const hits = city?.buildings.filter((b) => !search.trim() || sort(b.name ?? "").includes(sort(search.trim()))) ?? [], some = hits.slice(0, search.trim() ? 40 : FEW), chosen = city?.buildings.find((b) => b.id === on);
  /** The issue's own words are in English, like the rest of GitHub. */
  const english = all.find((p) => p.id === at)?.name ?? "", kindName = (k: string) => t(`pets.${k}` as Key);
  const spotName = (spot: string) => (spot === "start" ? t("pets.start") : city?.buildings.find((b) => b.id === spot)?.name ?? spot);
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-4xl gap-8 px-5 py-6 text-lg sm:py-10">
        <div className="max-w-2xl"><h1 className="text-[clamp(2.4rem,7vw,4rem)] leading-none">{t("pets")}</h1><p className="pt-3 text-muted">{t("pets.text")}</p></div>
        <section className="grid gap-3"><h2 id="pets-pick" className="text-3xl">{t("pets.pick")}</h2><Choose kind={kind} onKind={setKind} /></section>
        <section className="grid gap-3">
          <h2 className="text-3xl">{t("pets.where")}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void ask(name, wanted.current); }} className="flex flex-wrap gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} aria-label={t("pets.who")} placeholder={t("pets.who")} dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} className={`${FIELD} ph-no-capture flex-1 basis-60 rtl:text-end`} />
            <button disabled={state === "asking"} className="min-h-12 rounded-lg bg-[#0b5cad] px-5 font-semibold whitespace-nowrap text-white hover:brightness-110 max-sm:flex-1">{t("pets.show")}</button>
          </form>
          <div role="status" className="grid gap-3 empty:-mt-3">
            {found && found.built.length > 0 && <p className="sr-only">{t("pets.where")}</p>}
            {state === "failed" && <p>{t("walk.failed")}</p>}
            {found && !found.built.length && <p>{t("pets.nothing", { user: found.user })} <Link href={addressIn(language, "/contribute")} className="text-link underline">{t("contribute")}</Link></p>}
          </div>
          {found && found.built.length > 1 && <select value={at} onChange={(e) => { setAt(e.target.value); setOn(""); setSearch(""); }} aria-label={t("pets.city")} className={FIELD}>{found.built.map((b) => { const p = places.find((q) => q.id === b.id); return <option key={b.id} value={b.id}>{p ? fullName(p) : b.id}</option>; })}</select>}
          {city && place && <>
            {found!.built.length === 1 && <p className="text-xl font-semibold">{fullName(place)}</p>}
            {own && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-[#d5e6f4] px-4 py-2.5 text-black">
                <p>{t("pets.now", { pet: kindName(own.kind), spot: spotName(own.on) })}</p>
                <a href={formFor({ kind: null, place: at, on: "", name: english })} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center font-medium text-[#0059d1] underline">{t("pets.home")}</a>
              </div>
            )}
            {full ? <p>{t("pets.full", { place: place.name, count: MOST })}</p> : <>
              <div role="group" aria-label={t("pets.where")} className="ph-no-capture grid gap-2">
                {city.start && (taken ? <p className="text-muted">{t("pets.taken")}</p> : <button aria-pressed={on === "start"} onClick={() => setOn("start")} className={`${CHOICE} ${mark(on === "start")}`}><span className="grid gap-1"><span className="font-semibold">{t("pets.start")}</span><span className="text-base">{t("pets.welcome", { place: place.name })}</span></span></button>)}
                {city.buildings.length > FEW && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t("pets.find")} placeholder={t("pets.find")} autoComplete="off" className={`${FIELD} ph-no-capture`} />}
                {some.map((b) => <button key={b.id} aria-pressed={on === b.id} onClick={() => setOn(b.id)} className={`${CHOICE} ${mark(on === b.id)}`}><bdi className="wrap-anywhere">{b.name || b.id}</bdi></button>)}
                {chosen && !some.includes(chosen) && <button aria-pressed className={`${CHOICE} ${mark(true)}`}><bdi className="wrap-anywhere">{chosen.name || chosen.id}</bdi></button>}
              </div>
              {on && (
                <div className="grid gap-2 border-t border-line pt-5">
                  <p className="text-xl font-semibold wrap-anywhere">{kindName(kind)} · {place.name} · <bdi>{spotName(on)}</bdi></p>
                  <p className="max-w-2xl text-muted">{t("pets.send.text")} {t("pets.send.as", { user: found!.user })}</p>
                  <a href={formFor({ kind, place: at, on, name: english })} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-center gap-2.5 rounded-lg bg-[#f3c56b] px-6 py-2 text-center text-xl font-semibold text-black hover:brightness-105 sm:justify-self-start">{t("pets.send")}<span aria-hidden className="rtl:-scale-x-100">→</span></a>
                </div>
              )}
            </>}
          </>}
        </section>
        <Footer />
      </main>
    </>
  );
}
