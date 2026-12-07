import type { ButtonHTMLAttributes } from "react";
import { Spinner } from "@/components/spinner";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean;
};

export const Button = ({ pending = false, className = "", children, ...rest }: ButtonProps) => {
  return (
    <button
      type="button"
      disabled={pending || rest.disabled}
      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 border px-4 py-2 text-sm font-medium rounded-xl ${className}`}
      {...rest}
    >
      {pending ? <Spinner /> : children}
    </button>
  );
};
