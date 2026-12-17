import { AlertTriangle } from "lucide-react";
import type { Target } from "@/lib/domain/types";

interface TargetArchivalImpactProps {
  target: Target;
}

export function TargetArchivalImpact({ target }: TargetArchivalImpactProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-yellow-50 p-4 ring-1 ring-yellow-200">
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 shrink-0 text-yellow-600" size={20} />
          <div>
            <h3 className="font-semibold text-yellow-900">
              Archiving will affect active operations
            </h3>
            <p className="mt-1 text-sm text-yellow-800">
              <strong>{target.name}</strong> will be marked as archived and
              cannot be used for new verification runs.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-line bg-canvas p-4">
          <h4 className="text-sm font-semibold">Scheduled runs</h4>
          <p className="mt-2 text-sm text-muted">
            Any scheduled verification runs targeting this endpoint will be
            skipped. Schedules remain configured but will not trigger new runs
            until a target is active.
          </p>
        </div>

        <div className="rounded-lg border border-line bg-canvas p-4">
          <h4 className="text-sm font-semibold">In-progress runs</h4>
          <p className="mt-2 text-sm text-muted">
            Runs already in progress will continue to completion. Results will
            be recorded as normal. Only new run initiation is prevented.
          </p>
        </div>

        <div className="rounded-lg border border-line bg-canvas p-4">
          <h4 className="text-sm font-semibold">Historical data</h4>
          <p className="mt-2 text-sm text-muted">
            All previous verification runs, reports, and evidence remain
            available for review. Archival does not delete historical data.
          </p>
        </div>
      </div>

      <p className="text-xs text-muted">
        You can reactivate the target at any time from the target configuration
        page.
      </p>
    </div>
  );
}
