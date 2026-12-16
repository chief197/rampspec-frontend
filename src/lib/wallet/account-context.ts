export type WalletAccount = {
  address: string;
  chainId: string;
  timestamp: number;
};

export type WalletAccountState = {
  account: WalletAccount | null;
  hasChanged: boolean;
  previousAccount: WalletAccount | null;
};

export function createWalletAccountState(): WalletAccountState {
  return {
    account: null,
    hasChanged: false,
    previousAccount: null,
  };
}

export function updateWalletAccount(
  state: WalletAccountState,
  newAccount: WalletAccount | null,
): WalletAccountState {
  if (newAccount === null) {
    return {
      account: null,
      hasChanged: false,
      previousAccount: null,
    };
  }

  const hasChanged =
    state.account !== null &&
    (state.account.address !== newAccount.address ||
      state.account.chainId !== newAccount.chainId);

  return {
    account: newAccount,
    hasChanged,
    previousAccount: hasChanged ? state.account : state.previousAccount,
  };
}

export function acknowledgeWalletAccountChange(
  state: WalletAccountState,
): WalletAccountState {
  return {
    ...state,
    hasChanged: false,
    previousAccount: null,
  };
}
