"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { WalletAccountConfirmationDialog } from "@/components/wallet-account-confirmation-dialog";
import { validatePublicationRequest } from "@/lib/wallet/policy";
import {
  createWalletAccountState,
  updateWalletAccount,
  acknowledgeWalletAccountChange,
  type WalletAccount,
} from "@/lib/wallet/account-context";

type SigningState = "idle" | "signing" | "signed" | "error";

export default function WalletPage() {
  const [connectionState, setConnectionState] = useState("disconnected");
  const [signingState, setSigningState] = useState<SigningState>("idle");
  const [signingError, setSigningError] = useState<string | null>(null);
  const [currentAccount, setCurrentAccount] = useState<WalletAccount | null>(
    null
  );
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAccount, setPendingAccount] = useState<WalletAccount | null>(
    null
  );
  const walletAccountStateRef = useRef(createWalletAccountState());
  const signingAbortControllerRef = useRef<AbortController | null>(null);
  const signingPromptIdRef = useRef<string | null>(null);

  const check = validatePublicationRequest(
    "testnet",
    "testnet",
    "C" + "A".repeat(55),
    "report:REP-2041"
  );

  // Cancel any in-flight signing request when component unmounts
  useEffect(() => {
    return () => {
      if (signingAbortControllerRef.current) {
        signingAbortControllerRef.current.abort();
      }
    };
  }, []);

  // Reset signing state on connection state change
  useEffect(() => {
    if (connectionState !== "connected") {
      setSigningState("idle");
      setSigningError(null);
      signingPromptIdRef.current = null;
    }
  }, [connectionState]);

  // Handle wallet account changes with confirmation
  const handleAccountChange = useCallback(
    (newAccount: WalletAccount) => {
      walletAccountStateRef.current = updateWalletAccount(
        walletAccountStateRef.current,
        newAccount
      );

      if (walletAccountStateRef.current.hasChanged) {
        // If we're in the middle of a signing operation, show confirmation
        if (signingState === "signing" || signingState === "signed") {
          setPendingAccount(newAccount);
          setConfirmDialogOpen(true);
        } else {
          // Just update the current account without confirmation
          setCurrentAccount(newAccount);
          walletAccountStateRef.current = acknowledgeWalletAccountChange(
            walletAccountStateRef.current
          );
        }
      } else {
        // Initial connection or same account update
        setCurrentAccount(newAccount);
      }
    },
    [signingState]
  );

  // Confirm wallet account change
  const handleConfirmAccountChange = useCallback(() => {
    if (pendingAccount) {
      setCurrentAccount(pendingAccount);
      walletAccountStateRef.current = acknowledgeWalletAccountChange(
        walletAccountStateRef.current
      );
      setConfirmDialogOpen(false);
      setPendingAccount(null);
      // Cancel any ongoing signing since the account changed
      setSigningState("idle");
      setSigningError(null);
    }
  }, [pendingAccount]);

  // Cancel wallet account change
  const handleCancelAccountChange = useCallback(() => {
    setConfirmDialogOpen(false);
    setPendingAccount(null);
    walletAccountStateRef.current = createWalletAccountState();
  }, []);

  const handleSign = useCallback(async () => {
    // Prevent duplicate signing prompts
    if (signingState === "signing") {
      return;
    }

    // Abort any previous signing request
    if (signingAbortControllerRef.current) {
      signingAbortControllerRef.current.abort();
    }

    // Create new abort controller for this signing request
    const abortController = new AbortController();
    signingAbortControllerRef.current = abortController;

    // Generate unique prompt ID to prevent duplicate handlers
    const promptId = `signing-${Date.now()}-${Math.random()}`;
    signingPromptIdRef.current = promptId;

    setSigningState("signing");
    setSigningError(null);

    try {
      // Simulate wallet signing request
      // In production, this would interact with actual wallet provider
      await new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          if (abortController.signal.aborted) {
            reject(new DOMException("Signing cancelled", "AbortError"));
          } else {
            resolve();
          }
        }, 1000);

        abortController.signal.addEventListener("abort", () => {
          clearTimeout(timeoutId);
          reject(new DOMException("Signing cancelled", "AbortError"));
        });
      });

      // Only update state if this prompt ID is still current
      if (signingPromptIdRef.current === promptId) {
        setSigningState("signed");
      }
    } catch (error) {
      // Only update state if this prompt ID is still current
      if (signingPromptIdRef.current === promptId) {
        const message =
          error instanceof DOMException && error.name === "AbortError"
            ? "Signing was cancelled"
            : error instanceof Error
              ? error.message
              : "An error occurred during signing";

        setSigningState("error");
        setSigningError(message);
      }
    }
  }, [signingState]);

  const handleRetrySign = useCallback(() => {
    setSigningError(null);
    setSigningState("idle");
  }, []);

  return (
    <AppShell
      title="Wallet ownership"
      description="Connect a browser wallet only for an explicitly approved publication action."
    >
      <WalletAccountConfirmationDialog
        isOpen={confirmDialogOpen}
        previousAccount={walletAccountStateRef.current.previousAccount}
        currentAccount={pendingAccount}
        onConfirm={handleConfirmAccountChange}
        onCancel={handleCancelAccountChange}
      />
      <section className="max-w-xl rounded-lg border border-line bg-surface p-6 shadow-panel">
        <p className="text-sm text-muted">
          Runner identities and secret keys never enter the browser.
        </p>
        <div className="mt-5 rounded-md bg-canvas p-4 text-sm">
          <p>
            Network: <strong>Testnet</strong>
          </p>
          <p className="mt-1">
            Operation: <strong>Publish report commitment</strong>
          </p>
        </div>

        <Button
          className="mt-5"
          onClick={() => {
            const newAccount: WalletAccount = {
              address: "0x" + "a".repeat(40),
              chainId: "1",
              timestamp: Date.now(),
            };
            setConnectionState("connected");
            handleAccountChange(newAccount);
          }}
          disabled={connectionState === "connected"}
        >
          {connectionState === "connected" ? "Wallet connected" : "Connect wallet"}
        </Button>

        {connectionState === "connected" && currentAccount && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-emerald-700">
              Address ownership verified. Review the payload before signing.
            </p>
            <p className="text-xs text-muted break-all">
              Connected: {currentAccount.address}
            </p>
          </div>
        )}

        {connectionState === "connected" && signingState !== "signed" && (
          <Button
            className="mt-4"
            onClick={handleSign}
            disabled={signingState === "signing"}
          >
            {signingState === "signing" ? "Signing..." : "Sign and publish"}
          </Button>
        )}

        {signingState === "signed" && (
          <p className="mt-4 text-sm text-emerald-700">
            Signature confirmed. Report is being published.
          </p>
        )}

        {!check.valid && (
          <ul className="mt-4 text-sm text-red-700">
            {check.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}

        {signingError && (
          <div className="mt-4 rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-700">{signingError}</p>
            {signingState === "error" && (
              <Button
                className="mt-3 text-sm"
                onClick={handleRetrySign}
              >
                Try again
              </Button>
            )}
          </div>
        )}
      </section>
    </AppShell>
  );
}
