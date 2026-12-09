import { LoadingLogo } from "@/components/LoadingScreen";

/** Route-transition loading UI: animated Wavvy wave logo, theme accent. */
export default function Loading() {
  return (
    <div className="grid min-h-screen place-items-center bg-[var(--bg-deep)]">
      <LoadingLogo />
    </div>
  );
}
