import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "destructive" | "default";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-surface shadow-lg">
        <div className="border-b border-line p-6">
          <div className="flex items-start gap-3">
            {variant === "destructive" && (
              <AlertTriangle className="mt-0.5 shrink-0 text-warning" />
            )}
            <h2 id="dialog-title" className="font-semibold">
              {title}
            </h2>
          </div>
        </div>

        <div id="dialog-description" className="p-6">
          {typeof description === "string" ? (
            <p className="text-sm text-muted">{description}</p>
          ) : (
            description
          )}
        </div>

        <div className="border-t border-line p-6">
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={variant === "destructive" ? "default" : "default"}
              onClick={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? "Processing..." : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
