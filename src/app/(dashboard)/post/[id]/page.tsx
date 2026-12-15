import type { Metadata } from "next";
import { PostThread } from "@/components/network/PostThread";

export const metadata: Metadata = { title: "Publicación" };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostThread id={decodeURIComponent(id)} />;
}
