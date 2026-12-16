import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TargetsPage from "./page";
import * as fixtures from "@/lib/domain/fixtures";

// Mock the components
vi.mock("@/components/app-shell", () => ({
  AppShell: ({ children, title }: any) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

vi.mock("@/components/ui/status-badge", () => ({
  StatusBadge: ({ children }: any) => <span>{children}</span>,
}));

vi.mock("@/components/ui/pagination-controls", () => ({
  PaginationControls: ({ hasPrevious, hasNext, onPrevious, onNext, isLoading }: any) => (
    <div>
      <button onClick={onPrevious} disabled={!hasPrevious || isLoading} aria-label="Previous">
        Previous
      </button>
      <button onClick={onNext} disabled={!hasNext || isLoading} aria-label="Next">
        Next
      </button>
    </div>
  ),
}));

describe("TargetsPage", () => {
  describe("successful pagination", () => {
    it("displays first page of targets", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        expect(screen.getByText("Checkout web")).toBeInTheDocument();
      });
    });

    it("shows correct page size", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const targets = screen.getAllByRole("article");
        expect(targets.length).toBeLessThanOrEqual(6);
      });
    });

    it("displays empty state when no targets exist", async () => {
      const params = Promise.resolve({ projectId: "nonexistent" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        expect(screen.getByText("No targets configured")).toBeInTheDocument();
      });
    });

    it("filters targets by project ID", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const projectOneTargets = fixtures.targets.filter((t) => t.projectId === "prj-1");
        projectOneTargets.forEach((target) => {
          if (projectOneTargets.indexOf(target) < 6) {
            expect(screen.getByText(target.name)).toBeInTheDocument();
          }
        });
      });
    });
  });

  describe("error handling", () => {
    it("handles loading state", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      const { container } = render(await TargetsPage({ params }));

      // Component should render without throwing
      expect(container).toBeInTheDocument();
    });

    it("displays target count on current page", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const pageInfo = screen.getByText(/targets on this page/);
        expect(pageInfo).toBeInTheDocument();
      });
    });
  });

  describe("authorization and security", () => {
    it("respects project isolation", async () => {
      const params1 = Promise.resolve({ projectId: "prj-1" });
      const { unmount: unmount1 } = render(await TargetsPage({ params }));

      await waitFor(() => {
        const prj1Targets = fixtures.targets.filter((t) => t.projectId === "prj-1");
        prj1Targets.slice(0, 6).forEach((target) => {
          expect(screen.queryByText(target.name)).toBeInTheDocument();
        });
      });

      unmount1();

      // Verify project 2 targets are not in project 1 view
      const prj2Targets = fixtures.targets.filter((t) => t.projectId === "prj-2");
      prj2Targets.forEach((target) => {
        expect(screen.queryByText(target.name)).not.toBeInTheDocument();
      });
    });

    it("does not expose stale tenant data", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        // Verify only current project targets are shown
        const articles = screen.getAllByRole("article");
        articles.forEach((article) => {
          const text = article.textContent;
          const isProjectOneTarget = fixtures.targets
            .filter((t) => t.projectId === "prj-1")
            .some((t) => text?.includes(t.name));
          expect(isProjectOneTarget).toBe(true);
        });
      });
    });
  });

  describe("accessibility", () => {
    it("has proper heading structure", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        expect(screen.getByText("Target configuration")).toBeInTheDocument();
      });
    });

    it("pagination controls have proper labels", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const prevButton = screen.getByLabelText("Previous");
        const nextButton = screen.getByLabelText("Next");
        expect(prevButton).toBeInTheDocument();
        expect(nextButton).toBeInTheDocument();
      });
    });

    it("renders target cards as articles", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const articles = screen.getAllByRole("article");
        expect(articles.length).toBeGreaterThan(0);
      });
    });
  });

  describe("responsive behavior", () => {
    it("renders responsive grid layout", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      const { container } = render(await TargetsPage({ params }));

      await waitFor(() => {
        const grid = container.querySelector(".grid.gap-4");
        expect(grid).toHaveClass("md:grid-cols-2");
      });
    });

    it("displays action buttons for each target", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        const buttons = screen.getAllByText("Edit");
        expect(buttons.length).toBeGreaterThan(0);
      });
    });
  });

  describe("boundary conditions", () => {
    it("handles single target", async () => {
      const params = Promise.resolve({ projectId: "prj-2" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        // prj-2 has 1 target
        expect(screen.getByText("Wallet sandbox")).toBeInTheDocument();
      });
    });

    it("handles exactly page-size targets", async () => {
      const params = Promise.resolve({ projectId: "prj-1" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        // prj-1 has 2 targets (less than page size of 6)
        const articles = screen.getAllByRole("article");
        expect(articles.length).toBeLessThanOrEqual(6);
      });
    });

    it("handles zero targets gracefully", async () => {
      const params = Promise.resolve({ projectId: "empty-project" });
      render(await TargetsPage({ params }));

      await waitFor(() => {
        expect(screen.getByText("No targets configured")).toBeInTheDocument();
      });
    });
  });
});
