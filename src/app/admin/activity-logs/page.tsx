import type { Metadata } from "next";
import { ActivityLogsView } from "./activity-logs-view";

export const metadata: Metadata = { title: "Log aktivitas" };

export default function ActivityLogsPage() {
  return <ActivityLogsView />;
}
