import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, SUPPORT_EMAIL } from "@/components/shell/legal-page";

export const metadata: Metadata = { title: "Delete your account" };

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your progresshub account"
      intro="Deletion is immediate and can't be undone. One account covers the impressions tracker and progresshub fit, so both are erased."
    >
      <LegalSection title="In the Android app">
        <ol>
          <li>Open progresshub and tap your profile at the top right.</li>
          <li>Tap Delete account.</li>
          <li>Type “delete” and confirm.</li>
        </ol>
      </LegalSection>
      <LegalSection title="On the website">
        <ol>
          <li><Link href="/profile">Sign in and open Profile</Link>.</li>
          <li>Choose Delete account, type “delete” and confirm.</li>
        </ol>
      </LegalSection>
      <LegalSection title="What is erased">
        <p>
          Your sign-in, profile, public page and leaderboard spot, every impression log, all fit data (weight, training, food and
          coach chats) and any linked Telegram or WhatsApp bot. Posts you shared on X stay on X.
        </p>
      </LegalSection>
      <LegalSection title="Delete only some data">
        <p>To clear your fit logs and keep your account, sign in at fit.progresshub.space, open Me and choose Clear fit logs.</p>
      </LegalSection>
      <LegalSection title="Can't sign in?">
        <p>
          Email <a href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20account`}>{SUPPORT_EMAIL}</a> from your account&apos;s address
          and we&apos;ll delete it for you.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
