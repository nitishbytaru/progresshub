"use server";

import { cookies } from "next/headers";

/** Remember the picked 500K deadline, so Share and the next visit show it. Setting a cookie here also refreshes pages already open. */
export async function saveTarget(target: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) return;
  (await cookies()).set("target", target, { path: "/", maxAge: 31536000, sameSite: "lax", httpOnly: true });
}
