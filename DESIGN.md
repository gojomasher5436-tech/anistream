# AniStream Design System

**Tone & Purpose**: Premium anime streaming platform with creator economy. Dark mode only. Bold, modern, anime-aesthetic with Netflix/Crunchyroll-inspired layout. Energetic, tech-forward, distinctly anime-focused.

**Differentiation**: Vibrant purple/cyan accent strategy (not generic), smooth fade transitions, card-based grid with hover lift effects, refined typography hierarchy, premium restraint (no neon chaos).

## Palette

| Token             | OKLCH Values     | Usage                                        |
| :---------------- | :--------------- | :------------------------------------------- |
| Background        | 0.13 0 0         | Deep charcoal page background                |
| Foreground        | 0.94 0 0         | Primary text, high contrast                  |
| Card              | 0.165 0 0        | Video cards, content containers              |
| Primary (Purple)  | 0.63 0.25 280    | Buttons, active states, highlights           |
| Accent (Cyan)     | 0.56 0.27 200    | Interactive elements, secondary highlights   |
| Muted             | 0.21 0 0         | Disabled states, secondary UI                |
| Destructive       | 0.62 0.22 24     | Delete, error states, warnings               |
| Border            | 0.26 0 0         | Card borders, dividers                       |

## Typography

| Role    | Font              | Weight | Size   | Line Height | Use                          |
| :------ | :---------------- | :----- | :----- | :---------- | :--------------------------- |
| Display | Bricolage Grotesque | 700   | 2.5rem | 1.2        | Page titles, hero headings   |
| Heading | Bricolage Grotesque | 600   | 1.875rem | 1.3     | Section titles               |
| Body    | DM Sans           | 400   | 1rem   | 1.6        | Main content, descriptions   |
| Small   | DM Sans           | 400   | 0.875rem | 1.5      | Metadata, captions           |
| Mono    | JetBrains Mono    | 400   | 0.875rem | 1.4      | Stats, codes, debug info     |

## Elevation & Depth

- **Cards**: `shadow-subtle` (0 4px 12px, subtle black shadow)
- **Elevated**: `shadow-elevated` (0 12px 32px, purple tinted, for modals, popovers)
- **Glow**: `shadow-glow` (0 0 20px cyan, for accent highlights, sparingly)
- **Interaction**: Lift on hover via `-translate-y-1` + shadow transition

## Structural Zones

| Zone                | Background      | Border      | Shadow        | Notes                                    |
| :------------------ | :-------------- | :---------- | :------------ | :--------------------------------------- |
| Header              | card (0.165)    | border      | subtle        | Navigation, logo, search, profile       |
| Main Content        | background      | none        | none          | Video grid, main feed                   |
| Video Card          | card (0.165)    | border      | subtle        | Hover lifts and glows on accent         |
| Sidebar             | sidebar (0.165) | border      | subtle        | Creator dashboard, admin panel          |
| Footer              | muted (0.21)    | border-t    | none          | Links, copyright, minimal               |
| Modal/Popover       | popover (0.21)  | border      | elevated      | Dialogs, dropdown menus                 |
| Input/Form          | input (0.26)    | border      | none          | Text fields, search, filters            |

## Spacing & Rhythm

- **Base unit**: 4px (Tailwind default)
- **Gaps**: `gap-4` for card grids (16px), `gap-6` for sections (24px)
- **Padding**: `p-4` (16px) for cards, `p-6` (24px) for sections, `p-8` (32px) for page containers
- **Margins**: Top margins between sections via `mt-8` to `mt-12` for breathing room

## Component Patterns

- **Video Card**: `bg-card border border-border rounded-lg shadow-subtle` + `card-hover` for lift
- **Primary Button**: `bg-primary text-primary-foreground rounded-lg transition-smooth hover:opacity-90`
- **Secondary Button**: `bg-muted text-muted-foreground border border-border`
- **Search Input**: `bg-input text-foreground border border-border placeholder:text-muted-foreground focus:ring-2 focus:ring-accent`
- **Badge**: `bg-accent/20 text-accent rounded-full px-3 py-1 text-xs font-medium`

## Motion & Animation

- **Fade In**: `animate-fade-in` (0.4s ease-out, entrance for content)
- **Slide Up**: `animate-slide-up` (0.5s cubic-bezier, page transitions)
- **Transition Smooth**: `transition-smooth` (0.3s cubic-bezier for all state changes)
- **No bouncy animations**: Smooth, refined motion only

## Responsive Breakpoints

- **Mobile**: `<576px` — single-column grid, hamburger nav, compact spacing
- **Tablet**: `576px–1024px` — 2-column grid, sidebar visible
- **Desktop**: `>1024px` — 3–4 column grid, full layout

## Constraints

- **No light mode**: Dark mode only, builds anime/gaming aesthetic
- **Accent usage**: Purple primary, cyan secondary — sparingly on CTAs and highlights
- **No generic blue**: Custom purple and cyan palette designed for anime platform
- **Cards always elevated**: No flat design; depth via shadows and borders essential
- **Fonts loaded**: Bricolage Grotesque (display), DM Sans (body), JetBrains Mono (mono)

## Signature Detail

Smooth fade transitions between page sections (not hard cuts). Video cards lift subtly on hover with a soft purple-tinted shadow glow. Gradient text accent on hero titles using primary-to-accent gradient. Refined, premium feel — anime streaming as a tech luxury.
