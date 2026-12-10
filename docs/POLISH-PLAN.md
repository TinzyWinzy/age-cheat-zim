# AgeTrust Zimbabwe — UI Polish Plan

## Goal

Make every screen feel polished, intentional, and obvious to a first-time user. Remove friction. Clarify what matters. Elevate visual quality without adding noise.

## Three Lenses

### Lens 1: Polished and Intentional

**Hierarchy**
- Every screen has one primary action. It is the largest, highest-contrast element.
- Secondary actions are smaller, lower contrast, or text-only.
- Tertiary actions (help, settings) are in navigation or footer.
- No screen has two competing primary actions.

**Spacing**
- Consistent 8px grid. All margins and padding are multiples of 4 or 8.
- Card padding: 16px mobile, 20px tablet, 24px desktop.
- Section gaps: 14px mobile, 16px tablet, 20px desktop.
- Element gaps within cards: 8px.
- Page padding: 18px 20px mobile, 20px 24px tablet/desktop.

**Typography**
- Headings: extrabold (800), tight line height, negative letter spacing.
- Body: regular (400), normal line height.
- Labels: semibold (600), uppercase, wide letter spacing (0.6px), muted color.
- Numbers: black (900), tabular figures, negative letter spacing.
- Never use more than 3 font sizes on one screen.

**Responsive Behavior**
- Mobile: 390px, single column, bottom nav, 16px card radius.
- Tablet: 1024px, sidebar + content, 14px card radius.
- Desktop: 1280px, sidebar + content, wider tables, 4-column stats.
- No horizontal scrolling. Ever.
- Touch targets: minimum 44px on mobile.

**Interaction States**
- Default: full opacity, normal weight.
- Hover: slight background change, cursor pointer.
- Active/pressed: scale 0.98, darker background.
- Disabled: 50% opacity, no cursor, no hover.
- Focus: 2px solid info border, offset 2px.
- Loading: skeleton placeholders with shimmer.
- Error: red border, error bg, error text below input.

### Lens 2: First-Time User

**Friction Removal**
- Remove any step that does not add value.
- Combine related inputs (name + ID on same screen).
- Auto-advance when input is complete (DID format detected).
- Pre-fill known values (school, season from registrar scope).
- Never ask the user to re-enter data they already provided.

**Clarity**
- Every screen answers: what is this, what do I do here, what happens next.
- Page title is a verb or noun phrase, not a label.
- Primary button text is an action verb: "Verify eligibility", "Capture ID", "Issue credential".
- Secondary actions are clearly secondary: text links, ghost buttons.
- Empty states explain what will appear and how to get there.

**Key Action Obvious**
- Primary button is the largest, highest-contrast element.
- Primary button uses the brand gradient (blue for actions, green for success).
- One primary button per screen. If two are needed, one is secondary.
- Primary button is at the bottom of the flow, after all inputs.
- On mobile, primary button is full width.

**Accessibility**
- All inputs have visible labels (not just placeholders).
- All buttons have aria-label or visible text.
- Color is never the only indicator (icon + text always).
- Focus rings on all interactive elements.
- Screen reader announcements for state changes.
- Minimum contrast ratio 4.5:1 for text, 3:1 for large text.

**State Testing**
- Every screen tested in: default, loading, empty, error, offline, stale.
- Every form tested in: empty, partial, complete, invalid, submitting.
- Every list tested in: empty, single item, many items, paginated.

### Lens 3: Elevated Visual Quality

**Alignment**
- All elements align to the 8px grid.
- Text baselines align across columns.
- Icons align with text (vertically centered).
- Card content has consistent left padding.
- Form labels align with input left edge.

**Consistency**
- Same component, same appearance, everywhere.
- Same spacing between same elements, everywhere.
- Same color for same meaning, everywhere.
- Same border radius for same element type, everywhere.
- Same font size for same hierarchy level, everywhere.

**Empty States**
- Icon: 48px, muted color, centered.
- Title: 15px, bold, centered.
- Description: 12px, muted, centered, max 2 lines.
- CTA: primary button, centered, below description.
- Never show a blank screen or raw "no data" text.

**Loading States**
- Skeleton placeholders match the shape of loaded content.
- Shimmer animation: left to right, 1.5s duration, infinite.
- Show loading for any operation over 300ms.
- Never show a spinner alone. Always with text: "Loading dashboard..."

**Error States**
- Icon: 48px, muted or error color, centered.
- Title: 16px, bold, centered.
- Description: 12px, muted, centered, explains what happened.
- Recovery action: primary button, centered.
- Never show raw error messages or stack traces.

**Small-Screen Layouts**
- Single column. No side-by-side on mobile.
- Bottom nav fixed, content scrolls above.
- Cards full width with 16px horizontal margin.
- Touch targets minimum 44px.
- Text minimum 12px.
- No horizontal scrolling.
- Inputs full width.

## Screen-by-Screen Improvements

### High Priority (core user journeys)

**Verify ID (mobile)**
Current: Good structure, camera readiness, DID input, result card.
Improvements:
- Make the verify button larger (16px, full width, 16px padding).
- Add a disabled state to the scan button when camera is blocked, with tooltip pointing to camera readiness.
- Show DID format validation inline (green check when valid format).
- Add haptic feedback on successful verification (native).
- Reduce result card padding from 16px to 14px for more content above the fold.
- Add "verified X seconds ago" instead of "14:32, today" for recency clarity.

**Team Card (mobile)**
Current: Good structure, QR code, credential details.
Improvements:
- Make the QR code larger (180px instead of 150px) for easier scanning.
- Add a "show to official" instruction below the QR with an arrow pointing up.
- Reduce hero section height by 20px to show more content above the fold.
- Add a subtle shadow to the card for depth.
- Make the status badge larger and more prominent.

**Risk Triage (tablet)**
Current: Good structure, risk score, signal list, issue/freeze actions.
Improvements:
- Make the risk score larger (48px instead of 42px).
- Add a visual risk meter (progress bar from 0 to 100 with colored zones).
- Highlight the decisive signal more prominently (red background, not just red dot).
- Make the "Send to adjudication" button full width on the right panel.
- Add a "compare documents" toggle to show document vs form side by side.

**Case File (desktop)**
Current: Good structure, two photos, match evidence, decision actions.
Improvements:
- Make the photos larger (240px instead of 200px).
- Add zoom on photo click (modal with full resolution).
- Make the match score more prominent (larger, with color coding).
- Add a "timeline" section showing enrolment history for both athletes.
- Make the rationale textarea larger (120px min height).
- Add keyboard shortcuts: Enter to submit, Escape to cancel.

**Admin Dashboard (desktop)**
Current: Good structure, stat cards, activity table, fraud alerts.
Improvements:
- Make stat cards clickable (drill down to detail).
- Add a "last updated" timestamp with auto-refresh indicator.
- Make the activity table sortable by column.
- Add a "view all" link for each section.
- Add a mini chart for verification trend (last 7 days).

### Medium Priority (supporting journeys)

**Document Capture (tablet)**
Improvements:
- Add auto-capture toggle (already designed in Auto-Capture Settings screen).
- Add a "manual upload" button that is always visible, not hidden.
- Show the quality score as a number, not just pass/fail.
- Add a "retake" button that is clearly secondary.
- Add instructions overlay on first use.

**Guardian Consent (mobile)**
Improvements:
- Make the consent text scrollable with a visible scrollbar.
- Add a "read aloud" button for accessibility.
- Make the checkboxes larger (24px instead of 18px).
- Add a "I do not consent" option that explains consequences.
- Show the consent version and effective date more prominently.

**Case List (desktop)**
Improvements:
- Add filtering: by severity, by school, by date range.
- Add sorting: by urgency, by date, by risk score.
- Make the case cards clickable (entire card, not just button).
- Add a "bulk assign" feature for panel members.
- Show the number of cases assigned to each panel member.

**Empty States (desktop)**
Improvements:
- Add illustrations instead of just icons.
- Make the CTA button more prominent (larger, primary color).
- Add a "learn more" link for first-time users.
- Show a preview of what the populated state looks like.

### Low Priority (polish)

**Color Consistency**
- Audit all screens for hardcoded hex values.
- Replace with token references.
- Ensure semantic colors are used correctly (green = success, never decoration).

**Typography Consistency**
- Audit all screens for font size inconsistencies.
- Ensure headings use the same size for the same level.
- Ensure body text uses the same size throughout.

**Spacing Consistency**
- Audit all screens for spacing inconsistencies.
- Ensure card padding is the same everywhere.
- Ensure section gaps are the same everywhere.
- Ensure element gaps within cards are the same everywhere.

**Shadow Consistency**
- Audit all screens for shadow inconsistencies.
- Ensure cards use the same shadow everywhere.
- Ensure buttons use the same shadow everywhere.

**Border Radius Consistency**
- Audit all screens for border radius inconsistencies.
- Ensure cards use radius/xl everywhere.
- Ensure buttons use radius/lg everywhere.
- Ensure badges use radius/sm everywhere.

## Implementation Order

1. Fix navigation overlap on remaining 3 screens (camera, roster, queue) — DONE
2. Apply flexbox layout to all mobile screens — DONE
3. Add interaction states (hover, active, disabled, focus) to all components
4. Add loading skeletons to all data-fetching screens
5. Add empty states to all list screens
6. Add error states to all data-fetching screens
7. Audit and fix color, typography, spacing, shadow, radius consistency
8. Add accessibility attributes (aria-labels, focus rings, screen reader text)
9. Test all screens in all states (default, loading, empty, error, offline, stale)
10. Test all screens on 3 viewport sizes (390px, 1024px, 1280px)

## Metrics for Success

- Every screen has exactly one primary action.
- Every screen works in offline mode (where applicable).
- Every form has validation feedback within 300ms.
- Every list has an empty state.
- Every data fetch has a loading state.
- Every error has a recovery action.
- Every interactive element has a focus state.
- No horizontal scrolling on any viewport.
- All touch targets are at least 44px on mobile.
- All text has a contrast ratio of at least 4.5:1.