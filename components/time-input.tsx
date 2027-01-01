"use client";

import type {
  InputHTMLAttributes,
  MouseEvent,
  PointerEvent,
} from "react";

type TimeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> & {
  value: string;
  onChange: (value: string) => void;
};

/**
 * Native time input that clears itself when clicked while it already has a
 * value, so a selected time can be unselected with one more click.
 */
export function TimeInput({ value, onChange, ...props }: TimeInputProps) {
  function clearIfFilled(event: PointerEvent<HTMLInputElement> | MouseEvent<HTMLInputElement>) {
    if (!value) return;
    if ("pointerType" in event && event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    event.preventDefault();
    onChange("");
  }

  return (
    <input
      {...props}
      type="time"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onPointerDown={clearIfFilled}
      onClick={clearIfFilled}
    />
  );
}
