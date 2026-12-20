import { Landing, landingMetadata } from "@/components/landing/landing";

export const metadata = landingMetadata;

/** The landing page for someone signed in. The proxy serves it at `/`, with the address unchanged. */
export default function SignedInWelcomePage() {
  return <Landing signedIn />;
}
