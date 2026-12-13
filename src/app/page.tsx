import { redirect } from "next/navigation";

// One build serves every organization domain. The home page has no content of its own yet
// (customer pages live under /d/[qrToken], PRD phase 3), so it sends visitors to the Admin Console login.
export default function Home() {
  redirect("/login");
}
