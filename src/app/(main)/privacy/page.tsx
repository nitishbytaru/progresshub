import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, SUPPORT_EMAIL } from "@/components/shell/legal-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="Covers the progresshub Android app, progresshub.space and progresshub fit. Last updated January 1, 2027."
    >
      <LegalSection title="What we collect">
        <ul>
          <li><strong>Account:</strong> your name, email address and profile photo from Google when you sign in.</li>
          <li><strong>Impressions tracker:</strong> the X handle, display name and daily impression totals you type in. We don&apos;t connect to your X account.</li>
          <li><strong>Fit:</strong> the body weight, gym days, sets, meals, height, birth year, sex, goal and diet you choose to enter, and your messages to the coach.</li>
          <li><strong>Reports:</strong> what you reported and when, if you report a creator or a coach reply.</li>
          <li><strong>Messaging bots (optional):</strong> your Telegram ID or WhatsApp number if you link one, and the messages you send the bot.</li>
          <li><strong>Purchases:</strong> Google Play takes the payment in the Android app. We never see your card details.</li>
          <li><strong>Website visits:</strong> the website uses Google Analytics and Vercel Analytics. The Android app has no analytics, ads or tracking.</li>
        </ul>
      </LegalSection>
      <LegalSection title="What other people can see">
        <p>
          Your handle, name, photo, impression totals and streak are public on the leaderboard and your creator page. Turn off
          Public profile in Profile to hide them. Your fit data is never public.
        </p>
      </LegalSection>
      <LegalSection title="How we use it">
        <p>To run the app: save your logs, work out your pace and targets, rank the leaderboard, send reminders you asked for, and answer your coach messages. We don&apos;t sell your data or use it for ads.</p>
      </LegalSection>
      <LegalSection title="Who processes it for us">
        <ul>
          <li><strong>Supabase:</strong> sign-in and database.</li>
          <li><strong>Vercel:</strong> hosting.</li>
          <li><strong>Google:</strong> sign-in, payments in the Android app, and analytics on the website.</li>
          <li><strong>Groq:</strong> AI. It receives your coach and bot messages and any workout or meal you ask it to read, plus the training and food details needed to answer. We don&apos;t send your name, email or handle with them.</li>
          <li><strong>Your browser&apos;s speech service:</strong> only if you tap Speak on the website. It turns your voice into text, and in Chrome the audio can go to Google. We never receive or keep the audio.</li>
          <li><strong>Telegram and Meta (WhatsApp):</strong> only if you link a bot.</li>
        </ul>
        <p>Data is encrypted in transit.</p>
      </LegalSection>
      <LegalSection title="Keeping and deleting it">
        <p>
          We keep your data until you delete it. You can delete your account and everything in it from the app or the website at any
          time: <Link href="/delete-account">how to delete your account</Link>.
        </p>
        <p>You can also email us for a copy of your data, free of charge.</p>
      </LegalSection>
      <LegalSection title="Health">
        <p>progresshub fit shows estimates for general fitness. It isn&apos;t medical advice, and it isn&apos;t a medical device.</p>
      </LegalSection>
      <LegalSection title="Children">
        <p>progresshub isn&apos;t for children under 13.</p>
      </LegalSection>
      <LegalSection title="Contact">
        <p>
          Questions or requests: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
