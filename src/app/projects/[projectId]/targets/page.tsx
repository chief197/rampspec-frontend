"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { TargetArchivalImpact } from "@/components/target-archival-impact";
import { ErrorState, LoadingState } from "@/components/feedback-state";
import type { Target } from "@/lib/domain/types";
import { targets as fixtureTargets } from "@/lib/domain/fixtures";

const PAGE_SIZE = 6;

export default function TargetsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const [projectId, setProjectId] = useState<string>("");
  const [targets, setTargets] = useState<Target[]>([]);
  const [currentCursor, setCurrentCursor] = useState<string | undefined>();
  const [previousCursors, setPreviousCursors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(false);
  const [archivalDialogOpen, setArchivalDialogOpen] = useState(false);
  const [targetToArchive, setTargetToArchive] = useState<Target | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | undefined>();

  // Extract projectId from params
  useEffect(() => {
    params.then(({ projectId: id }) => {
      setProjectId(id);
    });
  }, [params]);

  // Load targets for current page
  useEffect(() => {
    if (!projectId) return;

    const loadTargets = async () => {
      setIsLoading(true);
      setError(undefined);

      try {
        // Simulate paginated API call with fixtures
        const allTargets = fixtureTargets.filter((t) => t.projectId === projectId);

        let paginatedTargets = allTargets;
        let nextCursor: string | undefined;

        // Apply cursor-based pagination if cursor is set
        if (currentCursor) {
          const startIndex = parseInt(currentCursor, 10);
          paginatedTargets = allTargets.slice(startIndex);
        }

        // Check if there are more items
        if (paginatedTargets.length > PAGE_SIZE) {
          nextCursor = String(
            (parseInt(currentCursor || "0", 10) + PAGE_SIZE)
          );
          paginatedTargets = paginatedTargets.slice(0, PAGE_SIZE);
        }

        setTargets(paginatedTargets);
        setHasMore(!!nextCursor);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load targets"
        );
        setTargets([]);
        setHasMore(false);
      } finally {
        setIsLoading(false);
      }
    };

    loadTargets();
  }, [projectId, currentCursor]);

  const handleNext = useCallback(() => {
    const nextIndex = (parseInt(currentCursor || "0", 10) + PAGE_SIZE).toString();
    setPreviousCursors([...previousCursors, currentCursor || "0"]);
    setCurrentCursor(nextIndex);
  }, [currentCursor, previousCursors]);

  const handlePrevious = useCallback(() => {
    if (previousCursors.length === 0) return;
    const newPreviousCursors = [...previousCursors];
    const prevCursor = newPreviousCursors.pop();
    setPreviousCursors(newPreviousCursors);
    setCurrentCursor(prevCursor === "0" ? undefined : prevCursor);
  }, [previousCursors]);

  const handleArchiveClick = useCallback((target: Target) => {
    setTargetToArchive(target);
    setArchivalDialogOpen(true);
    setArchiveError(undefined);
  }, []);

  const handleArchiveConfirm = useCallback(async () => {
    if (!targetToArchive) return;

    setIsArchiving(true);
    setArchiveError(undefined);

    try {
      // Simulate API call to archive target
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Update the target status to archived
      setTargets((prevTargets) =>
        prevTargets.map((t) =>
          t.id === targetToArchive.id ? { ...t, status: "archived" as any } : t
        )
      );

      setArchivalDialogOpen(false);
      setTargetToArchive(null);
    } catch (err) {
      setArchiveError(
        err instanceof Error ? err.message : "Failed to archive target"
      );
    } finally {
      setIsArchiving(false);
    }
  }, [targetToArchive]);

  const handleArchiveCancel = useCallback(() => {
    setArchivalDialogOpen(false);
    setTargetToArchive(null);
    setArchiveError(undefined);
  }, []);

  if (!projectId) {
    return (
      <AppShell title="Target configuration" description="Review endpoints and their verification readiness.">
        <div>Loading...</div>
      </AppShell>
    );
  }

  const hasPrevious = previousCursors.length > 0;

  return (
    <AppShell title="Target configuration" description="Review endpoints and their verification readiness.">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted">{targets.length} targets on this page</p>
        <button className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white">
          Add target
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {targets.length === 0 && !isLoading ? (
        <div className="rounded-lg border border-line bg-surface p-8 text-center">
          <p className="text-muted">No targets configured</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {targets.map((target) => (
              <article
                key={target.id}
                className="rounded-lg border border-line bg-surface p-5 shadow-panel"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{target.name}</h2>
                    <p className="mt-1 break-all text-sm text-muted">{target.url}</p>
                  </div>
                  <StatusBadge
                    status={target.status === "active" ? "success" : "neutral"}
                  >
                    {target.status}
                  </StatusBadge>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-muted">Kind</dt>
                    <dd className="mt-1 capitalize font-medium">{target.kind}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Ownership</dt>
                    <dd className="mt-1 capitalize font-medium">{target.ownership}</dd>
                  </div>
                </dl>
                <div className="mt-5 flex gap-2">
                  <button className="rounded-md border border-line px-3 py-2 text-sm font-semibold hover:bg-canvas">
                    Edit
                  </button>
                  <a
                    className="rounded-md border border-line px-3 py-2 text-sm font-semibold hover:bg-canvas"
                    href={`/projects/${projectId}/discovery?target=${target.id}`}
                  >
                    Discover
                  </a>
                  {target.status === "active" && (
                    <button
                      onClick={() => handleArchiveClick(target)}
                      className="rounded-md border border-warning px-3 py-2 text-sm font-semibold text-warning hover:bg-yellow-50"
                    >
                      Archive
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {(targets.length > 0 || hasPrevious) && (
            <PaginationControls
              hasPrevious={hasPrevious}
              hasNext={hasMore}
              onPrevious={handlePrevious}
              onNext={handleNext}
              isLoading={isLoading}
            />
          )}
        </>
      )}

      <ConfirmationDialog
        open={archivalDialogOpen}
        title="Archive target?"
        description={
          targetToArchive ? (
            <div className="space-y-4">
              <TargetArchivalImpact target={targetToArchive} />
              {archiveError && (
                <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
                  {archiveError}
                </div>
              )}
            </div>
          ) : (
            "Loading..."
          )
        }
        confirmLabel="Archive target"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={isArchiving}
        onConfirm={handleArchiveConfirm}
        onCancel={handleArchiveCancel}
      />
    </AppShell>
  );
}
