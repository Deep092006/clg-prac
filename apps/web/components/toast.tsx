// small toast messages, bottom right
"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface Toast {
  id: number;
  text: string;
  kind: "success" | "error";
}

const ToastContext = createContext<(text: string, kind?: "success" | "error") => void>(
  () => {},
);

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  function show(text: string, kind: "success" | "error" = "success") {
    const id = Date.now() + Math.random();
    setToasts((old) => [...old, { id, text, kind }]);
    setTimeout(() => {
      setToasts((old) => old.filter((t) => t.id !== id));
    }, 3500);
  }

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className="rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg"
            style={{
              background: t.kind === "success" ? "var(--success)" : "var(--danger)",
            }}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
