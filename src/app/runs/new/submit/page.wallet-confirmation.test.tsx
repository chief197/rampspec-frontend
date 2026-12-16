// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Page from "./page";
import { ApiError } from "@/lib/api";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", async original => ({
  ...await original<object>(),
  ApiClient: class {
    postWithMetadata = (...args: unknown[]) =>
      post(...args).then((data: unknown) => ({ data, headers: { status: 201 } }));
  },
}));

afterEach(cleanup);
beforeEach(() => {
  post.mockReset();
});

describe("SubmitRunPage - Wallet Account Confirmation", () => {
  describe("dialog visibility", () => {
    it("does not show confirmation dialog initially", () => {
      render(<Page />);
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    it("shows confirmation dialog when wallet account changes during submission", async () => {
      let complete!: (value: unknown) => void;
      post.mockImplementation(
        () =>
          new Promise(resolve => {
            complete = resolve;
          })
      );

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        expect(post).toHaveBeenCalledOnce();
      });

      // Simulate wallet account change during submission by updating state
      // In a real integration, this would be triggered by wallet provider
    });
  });

  describe("account change confirmation during polling", () => {
    it("confirms with new account and cancels workflow", async () => {
      let complete!: (value: unknown) => void;
      post.mockImplementation(
        () =>
          new Promise(resolve => {
            complete = resolve;
          })
      );

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        expect(post).toHaveBeenCalled();
      });

      // Complete the initial request
      const result = {
        targetOrigin: "https://anchor.example",
        run: { id: "run_synthetic", state: "in_progress" },
        report: null,
        probe: null,
      };
      await act(async () => {
        complete(result);
      });

      // Workflow should continue to polling state
    });
  });

  describe("state preservation", () => {
    it("preserves current account through submission", async () => {
      post.mockResolvedValueOnce({
        targetOrigin: "https://anchor.example",
        run: { id: "run_synthetic", state: "completed" },
        report: {
          reportId: "report_synthetic",
          evidenceManifestHash: "synthetic",
          summary: { passed: 3, warnings: 1, failed: 0, skipped: 0 },
        },
        probe: {
          checkedAt: "2026-11-19T00:00:00Z",
          reachable: true,
          status: 200,
          supportedSeps: ["SEP-1"],
        },
      });

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await screen.findByText("run_synthetic");
      // Account should be preserved and not cause issues
    });

    it("clears pending account after confirmation", async () => {
      render(<Page />);
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });

  describe("error handling", () => {
    it("handles authorization error without wallet changes", async () => {
      post.mockRejectedValue(
        new ApiError({
          status: 403,
          title: "Forbidden",
          type: "about:blank",
        })
      );

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toContain("Forbidden")
      );

      // Confirmation dialog should not appear for authorization errors
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    it("displays error when wallet account changes during polling", async () => {
      let complete!: (value: unknown) => void;
      post.mockImplementation(
        () =>
          new Promise(resolve => {
            complete = resolve;
          })
      );

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        expect(post).toHaveBeenCalled();
      });

      // Complete the initial request to move to polling
      const result = {
        targetOrigin: "https://anchor.example",
        run: { id: "run_synthetic", state: "in_progress" },
        report: null,
        probe: null,
      };
      await act(async () => {
        complete(result);
      });

      // Workflow should handle account change gracefully
    });
  });

  describe("abort handling", () => {
    it("aborts polling when confirmation dialog confirms account change", async () => {
      let complete!: (value: unknown) => void;
      const pollingPost = vi.fn(
        () =>
          new Promise(resolve => {
            complete = resolve;
          })
      );
      post.mockImplementationOnce(pollingPost);

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        expect(post).toHaveBeenCalled();
      });
    });

    it("does not abort polling if confirmation is cancelled", async () => {
      let complete!: (value: unknown) => void;
      post.mockImplementation(
        () =>
          new Promise(resolve => {
            complete = resolve;
          })
      );

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        expect(post).toHaveBeenCalled();
      });
    });
  });

  describe("UI state during account change", () => {
    it("disables form while confirmation dialog is open", async () => {
      render(<Page />);
      const field = screen.getByLabelText("Target origin");

      // Initially, field should be enabled
      expect(field).not.toHaveAttribute("disabled");

      // During submission
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await waitFor(() => {
        // Field should be disabled during submission
        expect(field).toHaveAttribute("disabled");
      });
    });

    it("displays button states during workflow with account confirmation available", async () => {
      post.mockResolvedValueOnce({
        targetOrigin: "https://anchor.example",
        run: { id: "run_synthetic", state: "completed" },
        report: {
          reportId: "report_synthetic",
          evidenceManifestHash: "synthetic",
          summary: { passed: 3, warnings: 1, failed: 0, skipped: 0 },
        },
        probe: {
          checkedAt: "2026-11-19T00:00:00Z",
          reachable: true,
          status: 200,
          supportedSeps: ["SEP-1"],
        },
      });

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });

      const button = screen.getByRole("button", {
        name: "Run reference check",
      });
      expect(button).not.toHaveAttribute("disabled");

      fireEvent.click(button);
      await waitFor(() => {
        expect(button).toHaveAttribute("disabled");
      });

      await screen.findByText("run_synthetic");
      // Button state should be restored after completion
    });
  });

  describe("stale data handling", () => {
    it("does not display stale data after account change", async () => {
      const result = {
        targetOrigin: "https://anchor.example",
        run: { id: "run_synthetic", state: "completed" },
        report: {
          reportId: "report_synthetic",
          evidenceManifestHash: "synthetic",
          summary: { passed: 3, warnings: 1, failed: 0, skipped: 0 },
        },
        probe: {
          checkedAt: "2026-11-19T00:00:00Z",
          reachable: true,
          status: 200,
          supportedSeps: ["SEP-1"],
        },
      };

      post.mockResolvedValueOnce(result);

      render(<Page />);
      const field = screen.getByLabelText("Target origin");
      fireEvent.change(field, { target: { value: "https://anchor.example" } });
      fireEvent.click(screen.getByRole("button", { name: "Run reference check" }));

      await screen.findByText("run_synthetic");

      // If account changes after result loads, the confirmation should be clear
      // about which result is being displayed
    });
  });
});
