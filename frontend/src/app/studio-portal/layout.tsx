import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Studio Portal",
  robots: { index: false, follow: false },
};

export default function StudioPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
