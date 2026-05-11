---
name: Precision Glass
colors:
  surface: '#13131b'
  surface-dim: '#13131b'
  surface-bright: '#393841'
  surface-container-lowest: '#0d0d15'
  surface-container-low: '#1b1b23'
  surface-container: '#1f1f27'
  surface-container-high: '#292932'
  surface-container-highest: '#34343d'
  on-surface: '#e4e1ed'
  on-surface-variant: '#c7c4d7'
  inverse-surface: '#e4e1ed'
  inverse-on-surface: '#303038'
  outline: '#908fa0'
  outline-variant: '#464554'
  surface-tint: '#c0c1ff'
  primary: '#c0c1ff'
  on-primary: '#1000a9'
  primary-container: '#8083ff'
  on-primary-container: '#0d0096'
  inverse-primary: '#494bd6'
  secondary: '#4fdbc8'
  on-secondary: '#003731'
  secondary-container: '#04b4a2'
  on-secondary-container: '#003f38'
  tertiary: '#ffb783'
  on-tertiary: '#4f2500'
  tertiary-container: '#d97721'
  on-tertiary-container: '#452000'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#71f8e4'
  secondary-fixed-dim: '#4fdbc8'
  on-secondary-fixed: '#00201c'
  on-secondary-fixed-variant: '#005048'
  tertiary-fixed: '#ffdcc5'
  tertiary-fixed-dim: '#ffb783'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#703700'
  background: '#13131b'
  on-background: '#e4e1ed'
  surface-variant: '#34343d'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-caps:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.0'
    letterSpacing: 0.08em
  mono-data:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  2xl: 64px
  container-margin: 32px
  gutter: 20px
---

## Brand & Style

This design system is engineered for high-end fintech environments where technical precision meets a premium, editorial aesthetic. The brand personality is authoritative yet ethereal, evoking the feeling of a physical glass instrument floating in a dark, atmospheric space. 

The visual language is defined by **Glassmorphism** and **Atmospheric Depth**. It moves beyond flat surfaces by utilizing heavy backdrop blurs (20px-40px), multi-layered transparency, and light-refractive edge highlights. The user experience should feel ultra-modern and sophisticated, prioritizing clarity and "breathability" through generous whitespace and a highly structured information hierarchy.

## Colors

The palette is anchored in a deep navy-charcoal foundation (#051424) to maximize the "pop" of translucent glass layers. 

- **Primary & Secondary:** Vibrant Indigo (#6366f1) serves as the primary action color, while Teal (#14b8a6) is used for success states and financial growth indicators.
- **Surface Strategy:** Surfaces are not solid colors but translucent stacks. Use `surface_glass` with a `backdrop-filter: blur(30px)` to create the glass effect.
- **Accents:** Use liquid-like gradients that transition from Indigo to Teal for high-impact data visualizations and primary CTAs.
- **Edge Highlights:** Implement a 1px inner border using `border_highlight` to simulate light catching the edge of a glass pane.

## Typography

The typographic system balances elegance with technical utility. 

- **Plus Jakarta Sans** is used for headlines to provide a modern, friendly, yet professional tone.
- **Hanken Grotesk** serves as the primary body face, chosen for its exceptional legibility in dark environments.
- **Geist** is utilized for labels and numerical data, providing a monospaced, "developer-grade" precision required for fintech metrics.
- **Scaling:** For mobile devices, `display-lg` should scale down to 36px. Ensure tight letter-spacing on larger headings to maintain a "high-end" feel.

## Layout & Spacing

The design system employs a **Fluid-Fixed Hybrid** grid. While the overall container can stretch to fill ultra-wide displays, internal content modules follow a 12-column structure with standardized gutters.

- **Rhythm:** Use an 8px base grid for all spatial relationships.
- **Negative Space:** Emphasize generous padding within glass cards (minimum 32px) to prevent the "claustrophobic" feel often found in data-heavy tools.
- **Desktop:** 12 columns, 20px gutters, 32px-64px margins.
- **Mobile:** 4 columns, 16px gutters, 16px margins.

## Elevation & Depth

Depth is conveyed through a combination of transparency and light. 

1. **Base Layer:** The deepest layer (#051424). May contain a very subtle, fixed grain texture or a slow-moving, low-opacity liquid gradient in the corners.
2. **Glass Layer (Mid):** The standard container level. Uses `backdrop-filter: blur(24px)` and a 1px border with a linear gradient (top-left: 20% white, bottom-right: 5% white).
3. **Floating Layer (High):** Modals or active tooltips. These use a higher blur (40px) and a **multi-layered shadow**:
   - Shadow 1: `0 4px 6px rgba(0,0,0,0.3)`
   - Shadow 2: `0 20px 40px rgba(0,0,0,0.4)`
   - Shadow 3: `0 0 0 1px rgba(255,255,255,0.05)` (Outer glow)

Z-index hierarchy should be strictly enforced to ensure the blur effects stack naturally.

## Shapes

The shape language focuses on "Squircle-like" smoothness, echoing premium hardware aesthetics.

- **Containers (Cards, Modals):** Use 24px radius to feel soft and sophisticated.
- **Interactive Elements (Buttons, Inputs):** Use 12px radius to provide a distinct visual difference from the larger layout containers.
- **Decorative Elements:** Use perfectly circular shapes for soft background "blobs" of color that sit behind the glass layers to create the liquid gradient effect.

## Components

### Buttons
- **Primary:** Solid indigo gradient with a subtle 1px inner glow at the top. 12px radius.
- **Secondary (Glass):** Translucent background with a 1px white border (15% opacity). On hover, increase the background opacity and blur.

### Input Fields
- **Style:** Dark, semi-transparent base with a 1px bottom border highlight. When focused, the border transitions to the primary indigo and a soft indigo outer glow appears.
- **Typography:** Use `mono-data` for input text to emphasize precision.

### Cards
- **Construction:** `surface_glass` + 24px radius + 1px border highlight.
- **Subtle Texture:** Apply a 2% opacity "noise" grain overlay to the card background to simulate physical frosted glass.

### Icons
- **Design:** 1.5pt stroke weight, minimalist, "Linear" style. 
- **Treatment:** Apply a very soft inner glow (2px blur) of the same color as the icon to simulate a neon-glass effect.

### Data Visualization
- **Charts:** Use thin lines (2px) with "Area" fills that utilize vertical gradients from 30% opacity to 0%. All chart tooltips must be high-blur glass panes.