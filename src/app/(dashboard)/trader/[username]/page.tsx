import type { Metadata } from "next";
import { ProfilePage } from "@/components/network/Profile";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${decodeURIComponent(username)}` };
}

export default async function TraderPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <ProfilePage username={decodeURIComponent(username).toLowerCase()} />;
}
