import { LeavePet } from "@/components/pets";
import { pageMeta } from "@/lib/meta";
import { allPlaces } from "@/lib/places";

export const metadata = pageMeta("/pets", "Leave a pet", "Everyone who built something in a city can have one funny pet there, beside their own building.");

/** The same page for everyone. What somebody built is asked only once they say who they are. */
export default async function Page() {
  return <LeavePet places={(await allPlaces()).filter((p) => p.kind === "city")} />;
}
