import { redirect } from "next/navigation";

/** Signed-in / is Analytics. The proxy already sends people there; this covers a direct render. */
export default function HomePage() {
  redirect("/analytics");
}
