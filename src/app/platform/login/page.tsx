import type { Metadata } from "next";
import { Suspense } from "react";
import { PlatformLoginView } from "./platform-login-view";

export const metadata: Metadata = { title: "Masuk" };

export default function PlatformLoginPage() {
  return (
    <Suspense fallback={null}>
      <PlatformLoginView />
    </Suspense>
  );
}
