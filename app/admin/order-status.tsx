"use client";

import { useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { states } from "../data";

export default function OrderStatus({
  orderId,
  status,
  onChange,
}: {
  orderId: string;
  status: string;
  onChange: (status: string) => void;
}) {
  const picker = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function close() {
    if (picker.current) picker.current.open = false;
    trigger.current?.focus();
  }

  return (
    <details
      className="order-status"
      ref={picker}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          event.currentTarget.open = false;
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.preventDefault();
          close();
        }
      }}
    >
      <summary
        ref={trigger}
        aria-label={`Estado del pedido ${orderId}: ${status}`}
      >
        {status}
        <ChevronDown aria-hidden="true" />
      </summary>
      <ul className="order-status-options" aria-label="Estados del pedido">
        {states.map((option) => (
          <li key={option}>
            <button
              type="button"
              aria-current={option === status ? "true" : undefined}
              onClick={() => {
                close();
                if (option !== status) onChange(option);
              }}
            >
              {option}
              {option === status && <Check aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
