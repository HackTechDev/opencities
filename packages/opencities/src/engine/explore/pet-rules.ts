/** A contributor's pet: whose it is, which one, and where it stands: "start", where people come in, or the map id of a building that they made. */
export type Pet = { by: string; kind: string; on: string };
/** Every pet that somebody can choose. ACTS in pet-acts.ts has the same names. */
export const KINDS = ["duck", "corgi", "chick", "frog", "cat", "turtle", "pig", "capybara"] as const;

/** Nobody jokes beside a place of worship, a memorial, a cemetery or a hospital. */
const QUIET = /worship|church|chapel|cathedral|temple|mosque|synagogue|shrine|pagoda|monaster|relig|catholic|memorial|monument|cemeter|grave|tomb|cremator|funer|mausoleum|hospi|hospice|clinic|prison/i, NAMED = /\b(memorial|cemetery|holocaust|genocide|mausoleum|hospital|hospice)\b/i;
export const quiet = ({ use, name }: { use?: string; name?: string } = {}) => QUIET.test(use ?? "") || NAMED.test(name ?? "");
