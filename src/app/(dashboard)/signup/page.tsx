import type { Metadata } from "next";
import { AuthPage } from "@/components/network/AuthModal";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
