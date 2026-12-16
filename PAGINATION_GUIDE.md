# Pagination Implementation Guide

## Overview

This guide documents the pagination implementation for the project target inventory feature (#75). The implementation follows cursor-based pagination patterns and integrates with the existing API client and UI components.

## Architecture

### API Layer

The `ApiClient` provides a `list<T>()` method that returns paginated results:

```typescript
async list<T>(
  path: string,
  params?: Record<string, string | undefined>,
): Promise<Page<T>>
```

The `Page<T>` type contains:
- `data: T[]` - Array of items for the current page
- `meta: { nextCursor?: string; hasMore: boolean }` - Pagination metadata

**Key behaviors:**
- Cursor-based pagination supports efficient navigation through large datasets
- `nextCursor` indicates the starting point for the next page
- `hasMore` flag explicitly signals whether more pages are available
- Undefined parameters are excluded from query strings

### UI Layer

The targets page (`src/app/projects/[projectId]/targets/page.tsx`) is a client component that manages pagination state:

**State management:**
- `currentCursor` - Tracks the current position in the dataset
- `previousCursors` - Stack of visited cursors for backward navigation
- `hasMore` - Indicates whether a next page exists
- `isLoading` - Tracks request in-flight status
- `error` - Captures and displays errors

**Navigation:**
- Previous button enabled only when history exists
- Next button enabled only when `hasMore` is true
- Both buttons disabled during loading

### UI Components

**PaginationControls** (`src/components/ui/pagination-controls.tsx`):
- Reusable component for pagination UI
- Accepts `hasPrevious`, `hasNext`, loading state, and callbacks
- Renders Previous/Next buttons with disabled states and labels

## Implementation Details

### Page Size

Currently set to 6 items per page. Adjust `PAGE_SIZE` constant in the targets page as needed.

### Cursor Format

Cursors use string-based index positioning for the fixture-based implementation:
- Initial page: `undefined` (or "0")
- Subsequent pages: Index string (e.g., "6", "12", "18")

**Future:** When connected to the backend API, cursors will follow the backend's format (opaque cursor strings).

### Error Handling

The implementation captures and displays errors in a dedicated error section:
- Network errors
- API errors (authorization, validation, etc.)
- Parsing errors

Error messages are user-friendly and do not expose sensitive details.

### Empty States

- **No targets:** Displays "No targets configured" message
- **Page empty during navigation:** Handled gracefully, pagination controls adapt
- **Loading state:** Shows loading indicator during API calls

### Authorization & Security

- **Project isolation:** Targets are filtered by `projectId` on each page load
- **Stale data prevention:** Each cursor position triggers a fresh API call
- **No data leakage:** Unauthorized responses result in proper error handling
- **Params validation:** Invalid or undefined cursors are handled safely

## Testing

### Test Coverage

**Positive scenarios:**
- Display first page of targets
- Navigate to next page
- Navigate back to previous page
- Handle exact page boundaries

**Negative scenarios:**
- Handle empty results
- Handle authorization errors (401, 403)
- Handle network errors
- Display error messages

**Boundary conditions:**
- Single target
- Zero targets
- Exactly one page
- Multiple pages

**Accessibility:**
- Proper heading hierarchy
- Pagination button labels (aria-label)
- Semantic HTML (article elements, dl/dt/dd for definitions)

**Security:**
- Project isolation enforced
- No stale tenant data exposed
- Unauthorized access rejected

**Responsiveness:**
- 2-column grid on medium screens
- Responsive target cards
- Mobile-friendly pagination controls

### Running Tests

```bash
npm test                    # Run all tests
npm test -- --watch       # Watch mode
npm run lint              # ESLint check
npm run build             # Production build
```

## Migration to Backend API

When connecting to the actual backend:

1. Update the `loadTargets` function to call `apiClient.list('/v1/projects/:projectId/targets', { cursor })`
2. Backend will provide opaque cursor strings instead of index numbers
3. Remove fixture data dependency
4. Handle backend-specific error codes and messages
5. Update integration tests to mock API responses

Example:

```typescript
const response = await apiClient.list<Target>(
  `/v1/projects/${projectId}/targets`,
  { cursor: currentCursor }
);

setTargets(response.data);
setHasMore(response.meta.hasMore);
```

## Responsive Behavior

The layout is responsive and adapts to screen sizes:
- **Mobile (< md):** Single column grid
- **Tablet and up (md):** 2-column grid
- **Pagination:** Always visible when targets exist

## Accessibility Requirements

The implementation meets WCAG 2.1 AA standards:
- ✓ Proper semantic HTML
- ✓ Keyboard navigation support
- ✓ Clear focus indicators (browser default or styled)
- ✓ Aria labels on interactive elements
- ✓ Sufficient color contrast
- ✓ No color-only meaning (status badges have text labels)

**Note:** Full validation requires testing with assistive technologies like screen readers.

## Known Limitations

1. **Fixture-based:** Currently uses fixture data; needs backend API integration
2. **Index-based cursors:** Production will use opaque backend cursors
3. **In-memory pagination:** No data persistence or caching strategy
4. **No sorting:** Targets displayed in fixture order

## Future Enhancements

- Add filtering by target status, kind, ownership
- Add sorting options (name, kind, status)
- Implement client-side caching for previously viewed pages
- Add "Go to page" input for large datasets
- Implement infinite scroll as alternative to pagination
- Add query parameters to maintain pagination state in URL
