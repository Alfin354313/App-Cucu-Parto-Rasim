"use client";

import type { MouseEvent, ReactNode } from "react";

type Props = {
  children: ReactNode;
  message: string;
  className?: string;
};

export default function ConfirmSubmitButton({ children, message, className }: Props) {
  function confirmAction(event: MouseEvent<HTMLButtonElement>) {
    if (!window.confirm(message)) event.preventDefault();
  }

  return <button type="submit" onClick={confirmAction} className={className}>{children}</button>;
}
