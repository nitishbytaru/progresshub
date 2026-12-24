"use client";

import { SignOutDialog } from "@/components/shell/sign-out-dialog";
import { queueFitToast } from "@/components/fit/fit-toast";

/** Sign out; the goodbye toast is queued so it shows on the page you land on. */
export const SignOutButton = () => <SignOutDialog round onLeave={() => queueFitToast({ title: "Signed out", detail: "See you at the next session", mood: "sleepy" })} />;
