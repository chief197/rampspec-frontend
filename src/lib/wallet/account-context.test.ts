import {
  createWalletAccountState,
  updateWalletAccount,
  acknowledgeWalletAccountChange,
  type WalletAccount,
} from "./account-context";
import { describe, it, expect } from "vitest";

describe("WalletAccountContext", () => {
  describe("createWalletAccountState", () => {
    it("creates an initial state with no account", () => {
      const state = createWalletAccountState();
      expect(state.account).toBeNull();
      expect(state.hasChanged).toBe(false);
      expect(state.previousAccount).toBeNull();
    });
  });

  describe("updateWalletAccount", () => {
    it("sets account on initial connection", () => {
      const state = createWalletAccountState();
      const newAccount: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: Date.now(),
      };

      const updated = updateWalletAccount(state, newAccount);
      expect(updated.account).toEqual(newAccount);
      expect(updated.hasChanged).toBe(false);
      expect(updated.previousAccount).toBeNull();
    });

    it("detects address change", () => {
      const account1: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const state = { ...createWalletAccountState(), account: account1 };

      const account2: WalletAccount = {
        address: "0x5678",
        chainId: "1",
        timestamp: 200,
      };

      const updated = updateWalletAccount(state, account2);
      expect(updated.account).toEqual(account2);
      expect(updated.hasChanged).toBe(true);
      expect(updated.previousAccount).toEqual(account1);
    });

    it("detects chain change", () => {
      const account1: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const state = { ...createWalletAccountState(), account: account1 };

      const account2: WalletAccount = {
        address: "0x1234",
        chainId: "137",
        timestamp: 200,
      };

      const updated = updateWalletAccount(state, account2);
      expect(updated.account).toEqual(account2);
      expect(updated.hasChanged).toBe(true);
      expect(updated.previousAccount).toEqual(account1);
    });

    it("does not mark as changed for same account", () => {
      const account: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const state = { ...createWalletAccountState(), account };

      const updated = updateWalletAccount(state, {
        ...account,
        timestamp: 200,
      });
      expect(updated.account).toEqual(account);
      expect(updated.hasChanged).toBe(false);
      expect(updated.previousAccount).toBeNull();
    });

    it("clears account and state when set to null", () => {
      const account: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const state = {
        account,
        hasChanged: true,
        previousAccount: account,
      };

      const updated = updateWalletAccount(state, null);
      expect(updated.account).toBeNull();
      expect(updated.hasChanged).toBe(false);
      expect(updated.previousAccount).toBeNull();
    });

    it("preserves previous account when change is detected", () => {
      const account1: WalletAccount = {
        address: "0x1111",
        chainId: "1",
        timestamp: 100,
      };
      const account2: WalletAccount = {
        address: "0x2222",
        chainId: "1",
        timestamp: 200,
      };
      const state = {
        ...createWalletAccountState(),
        account: account1,
      };

      const updated = updateWalletAccount(state, account2);
      const updated2 = updateWalletAccount(updated, {
        address: "0x3333",
        chainId: "1",
        timestamp: 300,
      });

      expect(updated2.previousAccount).toEqual(account2);
    });
  });

  describe("acknowledgeWalletAccountChange", () => {
    it("clears changed flag and previous account", () => {
      const account1: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const account2: WalletAccount = {
        address: "0x5678",
        chainId: "1",
        timestamp: 200,
      };
      const state = {
        account: account2,
        hasChanged: true,
        previousAccount: account1,
      };

      const acknowledged = acknowledgeWalletAccountChange(state);
      expect(acknowledged.account).toEqual(account2);
      expect(acknowledged.hasChanged).toBe(false);
      expect(acknowledged.previousAccount).toBeNull();
    });

    it("preserves current account", () => {
      const account: WalletAccount = {
        address: "0x1234",
        chainId: "1",
        timestamp: 100,
      };
      const state = { account, hasChanged: false, previousAccount: null };

      const acknowledged = acknowledgeWalletAccountChange(state);
      expect(acknowledged.account).toEqual(account);
    });
  });
});
