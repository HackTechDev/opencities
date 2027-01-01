import { petsKnown } from "@/lib/contributors";
import { builtBy } from "@/lib/pets";

// What one person built, so they can choose where their pet lives. It only changes with a new version of the site. An answer isn't kept, because anybody can ask for any name.
export async function GET(_: Request, { params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  return /^[a-z\d][a-z\d-]{0,38}$/i.test(user) ? Response.json(builtBy(user, await petsKnown()), { headers: { "Cache-Control": "private, max-age=300" } }) : new Response("Not found", { status: 404 });
}
