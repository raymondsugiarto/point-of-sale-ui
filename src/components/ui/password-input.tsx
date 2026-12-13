"use client";

import * as React from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type" | "endAdornment">;

/**
 * Password field with an eye button that shows or hides the value. The
 * button keeps focus order after the field, announces its state with
 * aria-pressed, and fills the 44px end slot of <Input>.
 */
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { disabled, ...props },
  ref,
) {
  const [visible, setVisible] = React.useState(false);
  const Icon = visible ? EyeOffIcon : EyeIcon;

  return (
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      disabled={disabled}
      // Typed text stays as typed while shown (no autocorrect / caps).
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      {...props}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          className="flex size-full cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed"
        >
          <Icon aria-hidden />
        </button>
      }
    />
  );
});

export { PasswordInput };
