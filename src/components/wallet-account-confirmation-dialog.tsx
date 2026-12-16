"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WalletAccount } from "@/lib/wallet/account-context";

export function WalletAccountConfirmationDialog({
  isOpen,
  previousAccount,
  currentAccount,
  onConfirm,
  onCancel,
  disabled,
}: {
  isOpen: boolean;
  previousAccount: WalletAccount | null;
  currentAccount: WalletAccount | null;
  onConfirm: () => void;
  onCancel: () => void;
  disabled?: boolean;
}) {
  if (!isOpen || !previousAccount || !currentAccount) {
    return null;
  }

  const addressChanged = previousAccount.address !== currentAccount.address;
  const chainChanged = previousAccount.chainId !== currentAccount.chainId;

  return (
    <div
      role="alertdialog"
      aria-labelledby="wallet-change-title"
      aria-describedby="wallet-change-description"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="mx-4 max-w-md rounded-lg border border-line bg-surface p-6 shadow-lg">
        <div className="mb-4 flex items-center gap-3">
          <AlertTriangle className="shrink-0 text-amber-600" size={24} />
          <h2
            id="wallet-change-title"
            className="text-lg font-semibold text-foreground"
          >
            Wallet account changed
          </h2>
        </div>

        <div
          id="wallet-change-description"
          className="mb-6 space-y-3 text-sm text-muted"
        >
          <p>
            Your wallet account has changed. This could redirect authorization
            to another account during the workflow.
          </p>

          <div className="rounded-md bg-canvas p-3 space-y-2 text-xs">
            {addressChanged && (
              <div>
                <p className="font-semibold text-foreground">Address changed:</p>
                <p className="break-all font-mono">
                  {previousAccount.address} → {currentAccount.address}
                </p>
              </div>
            )}
            {chainChanged && (
              <div>
                <p className="font-semibold text-foreground">Network changed:</p>
                <p>
                  Chain {previousAccount.chainId} → Chain{" "}
                  {currentAccount.chainId}
                </p>
              </div>
            )}
          </div>

          <p className="font-semibold text-foreground">
            Do you want to proceed with the new account?
          </p>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={disabled}
            className="flex-1"
          >
            Revert
          </Button>
          <Button
            onClick={onConfirm}
            disabled={disabled}
            className="flex-1 bg-amber-600 hover:bg-amber-700"
          >
            Use new account
          </Button>
        </div>
      </div>
    </div>
  );
}
