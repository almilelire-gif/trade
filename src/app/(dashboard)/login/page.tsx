import type { Metadata } from "next";
import { AuthPage } from "@/components/network/AuthModal";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
