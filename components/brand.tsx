import { cn } from "@/lib/cn";
import { CheckIcon } from "./icons";

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-brand text-white shadow-[0_8px_18px_-8px_rgba(29,78,216,0.9)]">
        <CheckIcon className="h-[18px] w-[18px]" strokeWidth={2.8} />
      </span>
      <span className="text-[20px] font-semibold tracking-[-0.045em] text-slate-900">
        checked<span className="text-brand">.</span>
      </span>
    </div>
  );
}
