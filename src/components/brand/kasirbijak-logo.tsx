import { CoffeeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KasirBijakLogoProps {
  /** Console name shown after the wordmark, e.g. "Platform". */
  subBrand?: string;
  /** Wordmark text; defaults to KasirBijak (an organization's name on its own domain). */
  name?: string;
  className?: string;
}

/**
 * KasirBijak lockup: a rounded Primary Green tile with a cup plus the wordmark in the heading font.
 * Flat and minimal per the brand guideline — no gradients, no vintage coffee styling.
 */
export function KasirBijakLogo({ subBrand, name = "KasirBijak", className }: KasirBijakLogoProps) {
  return (
    <span
      role="img"
      aria-label={subBrand ? `${name} ${subBrand}` : name}
      className={cn("inline-flex items-center gap-2 text-lg", className)}
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
      >
        <CoffeeIcon className="size-5" strokeWidth={2} />
      </span>
      <span aria-hidden className="truncate font-heading leading-none font-bold text-heading">
        {name}
      </span>
      {subBrand ? (
        <span aria-hidden className="leading-none font-medium text-muted-foreground">
          {subBrand}
        </span>
      ) : null}
    </span>
  );
}
