import { ShieldAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ForbiddenStateProps {
  message?: string;
  className?: string;
}

/** Shown in place of a page (or a list) the signed-in user's roles do not cover. */
export function ForbiddenState({
  message = "Peran Anda tidak mencakup halaman ini.",
  className,
}: ForbiddenStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <ShieldAlertIcon className="size-8 text-muted-foreground" aria-hidden />
      <div>
        <p className="font-semibold">Akses dibatasi</p>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
