import React from "react";
import { useStore } from "../context/StoreContext";

export default function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="luxe-toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className="luxe-toast">
          {toast.type === "error" ? (
            <i className="fa-solid fa-circle-exclamation toast-icon-error" />
          ) : (
            <i className="fa-solid fa-circle-check toast-icon-success" />
          )}
          <div className="toast-message">{toast.message}</div>
          <button
            type="button"
            className="toast-close-btn"
            aria-label="Dismiss alert"
            onClick={() => dismissToast(toast.id)}
          >
            <i className="fa fa-times" />
          </button>
        </div>
      ))}
    </div>
  );
}
