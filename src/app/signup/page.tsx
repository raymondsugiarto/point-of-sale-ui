import type { Metadata } from "next";
import { SignUpView } from "./signup-view";

export const metadata: Metadata = { title: "Daftar" };

export default function SignUpPage() {
  return <SignUpView />;
}
