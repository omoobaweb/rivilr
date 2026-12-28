# RIVILR — Design system foundation

**Status:** Baseline conventions for shared UI work.

## Product character

RIVILR should feel like a calm, capable research workspace: clear, precise, welcoming and data-focused. Use the existing modern cards-and-pills direction without sacrificing information density or accessibility.

## Visual tokens

| Token | Baseline | Use |
|---|---|---|
| Ink | #18213A | Primary text |
| Muted | #8790A4 | Secondary text |
| Canvas | #F7F8FB | Application background |
| Surface | #FFFFFF | Cards, menus and panels |
| Border | #EDF0F5 | Dividers and component outlines |
| Primary | #5668D8 | Primary actions and selected states |
| Navy | #24345D | Dark AI/insight surfaces |
| Success | #4BA17E | Confirmed successful state |
| Warning | #D99B45 | Caution and incomplete state |
| Danger | #C95E65 | Errors and destructive actions |

These values document the current visual language and are not a substitute for contrast testing.

## Component rules

- Cards group related information; avoid nesting cards without a clear hierarchy.
- Pills are for compact filters, statuses and metadata—not long instructions.
- Buttons use clear action verbs and have default, hover, focus, disabled and loading states.
- Forms use visible labels, inline validation and keyboard-operable controls.
- Tables provide responsive overflow, semantic headers, empty states and bounded pagination.
- Dialogs manage focus, support Escape where safe and return focus to the trigger.
- Toasts supplement, but never replace, persistent error text or accessible status announcements.
- Navigation exposes the current location semantically and remains keyboard accessible.

## Accessibility baseline

- Meet WCAG 2.2 AA as the target.
- Maintain visible focus and logical keyboard order.
- Use semantic landmarks, headings, labels and buttons.
- Never communicate status through colour alone.
- Provide text/table equivalents and meaningful summaries for charts.
- Respect reduced-motion and contrast preferences.
- Ensure touch targets are comfortably usable on mobile.
- Announce async progress and errors through accessible live regions where appropriate.

## Feature status language

Use consistent, honest labels: **Available**, **Beta**, **Planned** and **Unavailable**. Do not present demo content as live customer data. Do not display a green operational status unless backed by a real health signal.
