import type { Metadata } from "next";
import { Suspense } from "react";
import { FullPageStatus } from "@/components/FullPageStatus";
import { LoginScreen } from "@/components/LoginScreen";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<FullPageStatus text="Checking session" />}>
      <LoginScreen />
    </Suspense>
  );
}
