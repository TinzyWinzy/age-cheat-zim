# AgeTrust Zimbabwe — Design System Specification

## Purpose

Define the visual language once. Use it everywhere. Every screen, component, and state inherits from these tokens. No hardcoded values in screens. No one-off colors. No magic numbers.

## 1. Color Tokens

### Brand
- color/brand/primary: #0B1F3A (deep navy, headers, sidebars, primary text)
- color/brand/secondary: #1E3A5F (gradient end, secondary surfaces)
- color/brand/accent: #22C55E (success, eligible, pass, install badge)

### Semantic (meaning is fixed across all screens)
- color/semantic/success: #22C55E (eligible, valid, pass, online)
- color/semantic/success-bg: #F0FDF4
- color/semantic/success-border: #BBF7D0
- color/semantic/error: #EF4444 (revoked, ineligible, fraud, blocked)
- color/semantic/error-bg: #FEF2F2
- color/semantic/error-border: #FECACA
- color/semantic/warning: #F59E0B (stale, pending, grey zone, caution)
- color/semantic/warning-bg: #FFFBEB
- color/semantic/warning-border: #FDE68A
- color/semantic/info: #3B82F6 (navigation, links, primary actions)
- color/semantic/info-bg: #DBEAFE
- color/semantic/info-border: #BFDBFE

### Neutral
- color/neutral/900: #0F172A (primary text)
- color/neutral/700: #334155 (secondary text)
- color/neutral/500: #64748B (muted text, labels)
- color/neutral/300: #CBD5E1 (borders, dividers)
- color/neutral/100: #F1F5F9 (page background)
- color/neutral/50: #F8FAFC (card background)
- color/neutral/0: #FFFFFF (white)

### Surface
- color/surface/page: #F1F5F9
- color/surface/card: #FFFFFF
- color/surface/sidebar: #0B1F3A
- color/surface/header: linear-gradient(135deg, #0B1F3A, #1E3A5F)

### Role Colors (user type identification)
- color/role/athlete: #3B82F6 (blue)
- color/role/guardian: #7C3AED (purple)
- color/role/field-operator: #22C55E (green)
- color/role/registrar: #F59E0B (amber)
- color/role/adjudicator: #EF4444 (red)
- color/role/spectator: #64748B (grey)
- color/role/admin: #1D4ED8 (dark blue)
- color/role/dha: #4B5563 (dark grey)

## 2. Typography Tokens

### Font Family
- font/family/primary: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif
- font/family/mono: ui-monospace, "SF Mono", "Cascadia Code", monospace

### Font Sizes
- font/size/xs: 10px (badges, captions, timestamps)
- font/size/sm: 11px (secondary labels, helper text)
- font/size/md: 12px (body small, table cells, card labels)
- font/size/base: 13px (body, input text)
- font/size/lg: 14px (card titles, section headers)
- font/size/xl: 16px (page section titles, result titles)
- font/size/2xl: 18px (page titles)
- font/size/3xl: 20px (hero names, large stats)
- font/size/4xl: 24px (dashboard titles)
- font/size/5xl: 26px (stat values)
- font/size/6xl: 36px (risk scores)
- font/size/7xl: 42px (large risk scores)

### Font Weights
- font/weight/regular: 400
- font/weight/medium: 500
- font/weight/semibold: 600
- font/weight/bold: 700
- font/weight/extrabold: 800
- font/weight/black: 900

### Line Heights
- font/line-height/tight: 1.2 (headings)
- font/line-height/normal: 1.5 (body)
- font/line-height/relaxed: 1.6 (long text)

## 3. Spacing Tokens

- space/0: 0px
- space/1: 4px
- space/2: 8px
- space/3: 12px
- space/4: 16px
- space/5: 20px
- space/6: 24px
- space/8: 32px
- space/10: 40px
- space/12: 48px

## 4. Border Radius Tokens

- radius/sm: 6px (badges, tags, small buttons)
- radius/md: 8px (inputs, small cards, steps)
- radius/lg: 10px (buttons, banners, alerts)
- radius/xl: 12px (cards, modals, inputs)
- radius/2xl: 14px (large cards, verify button)
- radius/3xl: 16px (mobile cards)
- radius/4xl: 18px (result cards)
- radius/full: 999px (pills, avatars, dots)

## 5. Shadow Tokens

- shadow/sm: 0 1px 3px rgba(15,23,42,0.06)
- shadow/md: 0 1px 3px rgba(15,23,42,0.06), 0 4px 12px rgba(15,23,42,0.04)
- shadow/lg: 0 6px 16px rgba(37,99,235,0.3) (primary button)
- shadow/xl: 0 8px 24px rgba(0,0,0,0.25) (avatars)

## 6. Component Tokens

### Buttons
- button/primary: gradient(info, info-dark), white text, radius/lg, shadow/lg
- button/success: gradient(success, success-dark), white text, radius/lg
- button/danger: solid(error), white text, radius/lg
- button/ghost: solid(neutral-100), neutral-700 text, radius/lg
- button/disabled: solid(neutral-300), neutral-500 text, opacity 0.5

### Cards
- card/default: white bg, radius/xl, shadow/md, border neutral-300
- card/success: success-bg, success-border, radius/xl
- card/error: error-bg, error-border, radius/xl
- card/warning: warning-bg, warning-border, radius/xl
- card/info: info-bg, info-border, radius/xl

### Badges
- badge/success: success-bg, success text, radius/sm
- badge/error: error-bg, error text, radius/sm
- badge/warning: warning-bg, warning text, radius/sm
- badge/info: info-bg, info text, radius/sm
- badge/neutral: neutral-100, neutral-700, radius/sm

### Inputs
- input/default: white bg, neutral-300 border, radius/xl, 14px text
- input/focus: info border, shadow info
- input/error: error border, error-bg
- input/disabled: neutral-100 bg, neutral-300 text

### Navigation
- nav/mobile: bottom bar, white bg, neutral-300 top border, flex-shrink 0
- nav/desktop: sidebar, brand-primary bg, white text, 220px width
- nav/item: neutral-500 text, 10px (mobile) / 12px (desktop)
- nav/item/active: info text (mobile) / white with blue bg (desktop)

### Status Indicators
- status/eligible: success bg, white text, radius/full
- status/ineligible: error bg, white text, radius/full
- status/revoked: error bg, white text, radius/full
- status/stale: warning bg, white text, radius/full
- status/offline: neutral-500 bg, white text, radius/full

## 7. Screen Layout Patterns

### Mobile (390px width)
- Header: gradient brand, 18px 20px padding, 24px bottom radius
- Content: flex:1, overflow:auto, 18px 20px padding
- Bottom nav: flex-shrink:0, white bg, top border
- Card margin: 14px bottom
- No absolute positioning. Ever.

### Tablet (1024px width)
- Sidebar: 220px, brand-primary bg
- Main: flex:1, column layout
- Topbar: white bg, bottom border, 16px 24px padding
- Content: flex:1, overflow:auto, 20px 24px padding
- Cards: 12px bottom margin

### Desktop (1280px width)
- Same as tablet but with wider content area
- Tables: full width, striped rows
- Stats: 4-column grid
- Two-column layouts: 2fr 1fr or 1fr 1fr

## 8. State Patterns

### Empty State
- Centered icon (48px), title (15px bold), description (12px muted), optional CTA button
- Background: white card, centered content

### Loading State
- Skeleton placeholders with shimmer animation
- Same layout as loaded content, grey rectangles

### Error State
- Centered icon (48px), title (16px bold), description (12px muted), recovery action button
- Color: neutral-500 for network, error for server errors

### Offline State
- Banner at top: neutral-300 bg, neutral-700 text
- Camera disabled with explanation
- Cached records only, clearly marked

## 9. Interaction Patterns

### Progressive Disclosure
- Field operator: one button (verify)
- Registrar: multi-step wizard (7 steps)
- Adjudicator: evidence first, decision second
- Admin: dashboard overview, drill down

### Color Means One Thing
- Green: eligible, valid, pass, online, success
- Red: revoked, ineligible, fraud, blocked, error
- Amber: stale, pending, warning, grey zone
- Blue: information, navigation, primary action
- Grey: disabled, offline, neutral

### Feedback Timing
- Verification: under 300ms target
- Registration: 3 to 6 minutes per athlete
- Adjudication: time-boxed, 7 day auto-escalate
- Sync: automatic on reconnect

## 10. Accessibility Requirements

- All interactive elements have focus states
- Color is never the only indicator (icons + text always)
- Minimum touch target: 44px (mobile)
- Screen reader labels on all inputs and buttons
- Offline states clearly communicated
- Stale records visibly marked with timestamp

## Implementation Notes

### Figma
- Create variable collections for colors, typography, spacing, radius, shadows
- Create component sets for buttons, badges, cards, inputs, nav items
- Bind variables to all component properties
- Use auto-layout for all components
- Create variants for states (default, hover, disabled, error)

### Code
- Export tokens as CSS custom properties
- Use Tailwind or CSS modules with token references
- No hardcoded values in components
- All colors reference semantic tokens, not raw hex

### Maintenance
- Token changes propagate to all screens automatically
- Component changes update all instances
- Version control for token changes
- Changelog for breaking changes