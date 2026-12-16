// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { WalletAccountConfirmationDialog } from "./wallet-account-confirmation-dialog";
import type { WalletAccount } from "@/lib/wallet/account-context";

describe("WalletAccountConfirmationDialog", () => {
  const previousAccount: WalletAccount = {
    address: "0x1234567890abcdef",
    chainId: "1",
    timestamp: 100,
  };

  const currentAccount: WalletAccount = {
    address: "0xfedcba0987654321",
    chainId: "1",
    timestamp: 200,
  };

  describe("visibility", () => {
    it("renders when isOpen is true with account change", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.getByRole("alertdialog")).toBeTruthy();
      expect(screen.getByText("Wallet account changed")).toBeTruthy();
    });

    it("does not render when isOpen is false", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={false}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    it("does not render when previousAccount is null", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={null}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    it("does not render when currentAccount is null", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={null}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });

  describe("address change display", () => {
    it("displays address change details", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.getByText("Address changed:")).toBeTruthy();
      expect(
        screen.getByText(
          `${previousAccount.address} → ${currentAccount.address}`,
        ),
      ).toBeTruthy();
    });

    it("does not display address change section if address is same", () => {
      const sameAddressAccount: WalletAccount = {
        ...currentAccount,
        address: previousAccount.address,
      };

      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={sameAddressAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.queryByText("Address changed:")).toBeNull();
    });
  });

  describe("chain change display", () => {
    it("displays chain change details", () => {
      const chainChangedAccount: WalletAccount = {
        ...currentAccount,
        chainId: "137",
      };

      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={chainChangedAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.getByText("Network changed:")).toBeTruthy();
      expect(
        screen.getByText(
          `Chain ${previousAccount.chainId} → Chain ${chainChangedAccount.chainId}`,
        ),
      ).toBeTruthy();
    });

    it("does not display chain change section if chain is same", () => {
      const sameChainAccount: WalletAccount = {
        ...currentAccount,
        chainId: previousAccount.chainId,
      };

      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={sameChainAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.queryByText("Network changed:")).toBeNull();
    });
  });

  describe("both changes display", () => {
    it("displays both address and chain changes", () => {
      const bothChangedAccount: WalletAccount = {
        address: "0xfedcba0987654321",
        chainId: "137",
        timestamp: 200,
      };

      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={bothChangedAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(screen.getByText("Address changed:")).toBeTruthy();
      expect(screen.getByText("Network changed:")).toBeTruthy();
    });
  });

  describe("actions", () => {
    it("calls onConfirm when use new account button is clicked", () => {
      const onConfirm = vi.fn();
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={onConfirm}
          onCancel={() => {}}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Use new account" }));
      expect(onConfirm).toHaveBeenCalledOnce();
    });

    it("calls onCancel when revert button is clicked", () => {
      const onCancel = vi.fn();
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={onCancel}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Revert" }));
      expect(onCancel).toHaveBeenCalledOnce();
    });

    it("disables buttons when disabled prop is true", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
          disabled={true}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Revert" }),
      ).toHaveAttribute("disabled");
      expect(
        screen.getByRole("button", { name: "Use new account" }),
      ).toHaveAttribute("disabled");
    });

    it("does not disable buttons when disabled prop is false", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
          disabled={false}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Revert" }),
      ).not.toHaveAttribute("disabled");
      expect(
        screen.getByRole("button", { name: "Use new account" }),
      ).not.toHaveAttribute("disabled");
    });
  });

  describe("accessibility", () => {
    it("has proper ARIA attributes", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      const dialog = screen.getByRole("alertdialog");
      expect(dialog).toHaveAttribute("aria-labelledby", "wallet-change-title");
      expect(dialog).toHaveAttribute(
        "aria-describedby",
        "wallet-change-description",
      );
    });

    it("has dialog title and description", () => {
      render(
        <WalletAccountConfirmationDialog
          isOpen={true}
          previousAccount={previousAccount}
          currentAccount={currentAccount}
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
      );

      expect(
        screen.getByRole("heading", { name: "Wallet account changed" }),
      ).toBeTruthy();
      expect(
        screen.getByText(
          /Your wallet account has changed. This could redirect authorization/,
        ),
      ).toBeTruthy();
    });
  });
});
