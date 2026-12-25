---
name: Harflex
description: Local-first control room for SDD-oriented agentic development
colors:
  frame: "#0b0c0c"
  canvas: "#161817"
  surface-1: "#1f2221"
  surface-2: "#292d2b"
  hairline: "#262a28"
  border: "#343937"
  paper: "#f1f3f2"
  text-2: "#bcc1be"
  muted: "#969c99"
  primary: "#f1f3f2"
  on-primary: "#121413"
  mint: "#6ee7ab"
  mint-fill: "#5fe0a0"
  on-mint: "#0b1a12"
  cyan: "#8ab8ff"
  amber: "#ecca63"
  danger: "#f58282"
  stage-discovery: "#7fb2ff"
  stage-spec: "#b3a5fb"
  stage-brainstorm: "#f09cc4"
  stage-plan: "#e8c75c"
  stage-code: "#f59f64"
  stage-eval: "#5fd0dc"
  stage-prs: "#5fe0a0"
typography:
  headline:
    fontFamily: "'Geist Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: "28px"
  title:
    fontFamily: "'Geist Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "24px"
  body:
    fontFamily: "'Geist Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "'Geist Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
  mono:
    fontFamily: "'Geist Mono Variable', ui-monospace, SFMono-Regular, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
rounded:
  control: "12px"
  panel: "20px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
  button-advance:
    backgroundColor: "{colors.mint-fill}"
    textColor: "{colors.on-mint}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "44px"
  nav-current:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
  chip:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-2}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
---

# Design System: Harflex

## Overview

**Creative North Star: "Auditable Control Room"**

Harflex stays legible during long runs. A dark frame holds one quiet sheet; color appears only where something means something: the stage of a work, what runs, what waits for the person, what failed. The pipeline, the evidence and the current state are understood before any decorative detail.

**Key Characteristics:**

- One rounded sheet inside a darker frame, with regions separated by tone and hairlines.
- Neutral grays; the seven stages are the only places with their own colors, and each one has its own shape too.
- Progress, risk and evidence visually distinct.
- Motion used to explain state changes.
- Familiar controls, generous type, few boxes.

## Colors

The canonical values are in `frontend/src/styles/tokens.css`, for the dark and the light theme.

- **Frame, canvas, surface-1, surface-2**: from the window's frame to the selected item. A region is told apart by its tone. `--field` is the tone of a text field: one step away from whatever holds it.
- **Paper, text-2, muted**: primary, secondary and metadata text.
- **Primary** (white on dark, black on light): creating, opening, sending.
- **Mint**: only what moves the work to its next stage (`advance-button`), and what went well.
- **Cyan**: something running, and links to evidence.
- **Amber**: something waits for the person. Never decorative.
- **Danger**: failures, denials and removed lines.
- **Stage colors**: one per stage, always together with the stage's shape (`StageSeal`).

**The Button Says What It Does Rule.** White creates or sends, mint advances the work, gray is any other action. A screen has at most one white or mint button competing for attention in each region.

**The Seal Is A Shape First Rule.** A stage is recognized by its shape (circle, square, flower, hexagon, diamond, shield, arch), then by its color, then by its name. Color is never the only sign of anything.

## Typography

Geist for the interface and Geist Mono for paths, commands and diffs, both packaged with the app (`@fontsource-variable/geist`, `@fontsource-variable/geist-mono`), with the system stacks behind them. Page titles are 22/28, section titles 17/24, text 14 to 15, secondary text 13; nothing readable is under 12. The conversation limits lines to 72ch and breaks long content.

**The Numbers Stay Still Rule.** Metrics, tokens, durations, costs, paths and logs use tabular numerals; dynamic values must not shift the composition.

## Layout

The window has three parts: the frame, with the **rail** of six spaces (Conversas, Pipelines, Projetos, Automação, Contexto, Sistema); and the sheet, with a **pane** on the left, the **work area**, and the **side panel** (activity and terminal) on the right. The six spaces hold the eighteen destinations; each space opens where the person left it. `components/navigation.ts` is the only list of them.

- **The pane** is what stands beside the work: the chats, the project's works, the folders, or the pages of the space. The Casual/Professional switch and the open project sit at its foot.
- **From 1024 px** the pane is a column. From 768 px the rail is a column and the pane's pages become a row on top of the sheet; lists open over the work. Below 768 px the rail is a bar under the work.
- **The side panel** opens by itself beside the conversation and the pipelines when the window has 1280 px or more; the other pages open without it, one click away.

**A Drag Strip Is Not A Toolbar Rule.** The desktop app hides the native title bar and treats the top 50 px as a drag strip (`InvisibleTitleBarHeight`): no interactive control may sit in that strip. It only names the app, the project and the state of the backend. On macOS the traffic lights float over its corner, so its text starts after them (`html[data-platform="mac"]`).

**One Sheet, Not Frames.** Never a box inside a box. A list is rows on the sheet, separated by hairlines; what creates or edits an item stands in one panel beside the list (`page-inspector`), or above it where there is no room for two columns. Pages lay themselves out by the width they have (`@container work`), not by the window's.

The sheet fills the window exactly: the pane, the work and the side panel scroll on their own, and the frame never does. Each destination opens at its top. The conversation is a centered reading column of at most 780 px; the composer stays at its foot.

Touch targets are 44 px; a mouse in a wide window gets 36 px (`--control`).

## Elevation & Depth

Flat by default. Depth comes from tone; shadows appear only on what moves above something else: menus, dialogs, drawers, and the approval bar that floats over what is being reviewed. No frosted glass, ambient glow or halo.

## Shapes

Buttons, chips, filters and segmented controls are pills. Fields use 12 px, cards and panels 18 to 22 px, dialogs 28 px. An agent is an octagon with its initial; a stage is its seal.

## Components

**Dialogs** open with an icon tile, a title and one or two lines that say what will happen; amber when the choice deserves a second look. Closing is a text button, the action is the filled one.

**Conversation.** The person's messages are bubbles on the right; the agent's read as plain text beside the seal of who speaks. A tool call is one row that opens its output on click; a failure shows its explanation already open. Approval separates the risk, the target, **what will be done** and the decision, and stays above the composer. The permissions and the model are chips inside the composer's box. Agent responses use Markdown rendered as elements (no raw HTML); a narrow table scrolls instead of breaking words.

**Pipelines.** The space has three views: one work, every work, and who runs each stage. The stage bar holds the seven stages in three groups (Preparação, Execução, Entrega) and reshapes itself by the width it has: with room, each stage says its name and status; without it, only the current one does. The current stage has `aria-current="step"`; a skipped stage is struck through, with its reason in `title` and the accessible name. Clicking a stage opens it. In the conversation's header the bar is the seals alone.

**Benches.** Code, QA and PRs say what the stage does and where it works, then show the work: the files and the diff; the checks as a CI line that opens each output; the path to the merge and the history of the review. What is decided sits in the bar that floats at the bottom.

**Brainstorm.** The design leads on the right (tabs per screen, Desktop/Mobile frame width, open at full size), each screen in an `<iframe sandbox="">` whose document starts with a content security policy that loads nothing from outside; the flow (the Mermaid text read by Mermaid, laid out with dagre and drawn as React Flow nodes; labels are text, never markup) and the adjustment conversation share the left column. Without screens the design goes away and a short note says why. A stale Brainstorm shows a banner with **Update the Brainstorm** and keeps approval blocked.

**Worktrees.** Each row says the branch, a short path and its facts, then the verdict written out with its reasons, then what can be done. Git-ignored items appear in a danger block with explicit confirmation before any deletion.

**Switches** (`role="switch"`) are for what is on or off by itself: a schedule, a skill, the watch over a review. The label names the thing; the state is `aria-checked`.

Transitions last 120 to 180 ms. `prefers-reduced-motion: reduce` removes transitions and animations and fixes automatic scrolling.

## Do's and Don'ts

### Do:

- **Do** keep the pipeline and the current state identifiable at a glance.
- **Do** use color for operational meaning and preserve large neutral areas.
- **Do** reveal details progressively.
- **Do** show loading, empty, error, permission, execution, pause, bypass and completion as complete states.
- **Do** check both themes, and 390, 900 and 1440 px, before calling a screen done.

### Don't:

- **Don't** copy the brand, icons, texts or composition of the products that inspired this one.
- **Don't** use glassmorphism, ornamental gradients, neon halos, or a box inside a box.
- **Don't** hide risk, cost, permissions or failures behind vague language.
- **Don't** reduce the experience to a generic chat with a decorative sidebar.
