import type { Metadata } from "next";
import { SignupForm } from "../../../components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create account — FormCraft",
  description: "Create your free FormCraft account and start building forms",
};

interface SignupPageProps {
  searchParams: Promise<{ redirectTo?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { redirectTo } = await searchParams;

  return <SignupForm redirectTo={redirectTo} />;
}
