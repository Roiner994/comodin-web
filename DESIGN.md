---
name: Flashcardia web
description: Habla inglés con tus propias palabras — landing scroll-first bilingüe con identidad Variante B, escenas ilustradas abiertas y recorrido completo de captura y práctica sin pestañas ocultas.
colors:
  bg: "#100e17"
  surface: "#1b1825"
  raised: "#262233"
  ink: "#24104f"
  border: "#2e2a3c"
  border-strong: "#46405b"
  hairline: "#242031"
  mint: "#5eead4"
  mint-hover: "#7df2e0"
  mint-ink: "#1a0b3b"
  mint-text-light: "#0d6b63"
  violet: "#8b5cf6"
  violet-fill: "#6d3fe0"
  violet-hover: "#5b2fcb"
  violet-ink: "#ffffff"
  sun: "#f5c542"
  sun-ink: "#1a0b3b"
  coral: "#fb7185"
  coral-bg: "#2c1520"
  text: "#f5f4f8"
  muted: "#b4afc4"
  ink-muted: "#d5cee6"
  ink-ipa: "#c8c1dd"
  bg-light: "#f6f5f8"
  surface-light: "#ffffff"
  raised-light: "#efedf5"
  border-light: "#dfdbe8"
  border-strong-light: "#c2bbd4"
  hairline-light: "#e4e0ee"
  text-light: "#17141f"
  muted-light: "#565168"
  coral-light: "#c91843"
  coral-bg-light: "#fdecef"
typography:
  display:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(3.4rem, 7vw, 6.2rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(2.35rem, 4.4vw, 3.7rem)"
    fontWeight: 900
    lineHeight: 0.96
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.2vw, 2.85rem)"
    fontWeight: 900
    lineHeight: 0.98
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Golos Text Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "0.78rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.04em"
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "18px"
  pill: "50%"
spacing:
  tight: "8px"
  row: "14px"
  panel: "24px"
  spread: "48px"
  chapter: "96px"
components:
  button-primary:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.mint-ink}"
    rounded: "{rounded.sm}"
    padding: "15px 26px"
  button-primary-hover:
    backgroundColor: "{colors.mint-hover}"
  button-violet:
    backgroundColor: "{colors.violet-fill}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.sm}"
    padding: "9px 15px"
  button-violet-hover:
    backgroundColor: "{colors.violet-hover}"
  specimen-card:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "16px 22px"
---

# Design System: Flashcardia web

## Overview

**Creative North Star: "Tu inglés real, en escena"**

La landing de Flashcardia traduce la identidad Variante B de la app a un recorrido editorial **scroll-first**: al entrar y bajar suavemente, cualquier persona entiende al instante qué hace Flashcardia sin tener que navegar por pestañas ocultas ni muros de botones. Combina titulares condensados contundentes, escenas ilustradas abiertas sin encajonar, portadas reales de libros y los cinco modos de práctica desplegados abiertamente con micro-interacciones táctiles puntuales.

Rechaza de forma explícita los degradados decorativos, los resplandores neón, las franjas laterales de acento en tarjetas, los *eyebrows* encima de titulares y cualquier métrica o testimonio inventado. La ruta paralela `/sesion/` (`/es/sesion/`) conserva la variante alternativa del tablero de sesión accesible discretamente desde el pie de página.

**Key Characteristics:**

- Recorrido completo al hacer scroll: Hero ilustrado → Ver tu serie / YouTube / Extensión PC → 20 Libros + Foto + Palabra IA → 5 modos de práctica visibles (Pronunciación, Dictado, 4 Juegos, Repaso SRS, Reto IA) → Flujo de 5 pestañas + Comunidad y Privacidad + FAQ → Cierre en tinta `#24104f`.
- Mínimo ruido de controles: un único botón principal por sección crítica y micro-interacciones naturales dentro del contenido (subtítulo borroso al tocar, portadas seleccionables, juego en línea de 1 toque, tarjeta SRS volteable).
- Tema oscuro principal (`#100e17`) y tema claro dedicado (`#f6f5f8`), con contraste WCAG AA verificado en ambos modos.
- Bloques cromáticos planos de marca (Menta `#5eead4`, Verde menta oscuro `#0d6b63` para texto en claro, Violeta hondo `#6d3fe0`, Sol `#f5c542`, Tinta `#24104f`) sin degradados ni brillos.

## Colors

### Primary
- **Menta de Acción** (`#5eead4`, hover `#7df2e0`, tinta `#1a0b3b`): CTA principal, palabra destacada en oscuro, aciertos y selección de texto (`::selection`).
- **Menta de Texto Claro** (`#0d6b63`, contraste 6,1:1 sobre `#ffffff`): subrayados, palabras destacadas e íconos de acento en tema claro.
- **Tinta Flashcardia** (`#24104f`): fondo del logotipo, ficha de vocabulario destacada en portada, tarjeta SRS interactiva y banda de cierre final.

### Secondary
- **Violeta Hondo AA** (`#6d3fe0`, hover `#5b2fcb`, texto `#ffffff`, contraste 6,1:1): botón compacto de cabecera y palabra de acento en portada en tema claro.
- **Violeta de Apoyo** (`#8b5cf6`): reservado para trazos de marca (nunca fondo de texto blanco pequeño).

### Tertiary
- **Sol de Racha** (`#f5c542`, tinta `#1a0b3b` / sobre `#24104f`): insignia de puntaje del Reto IA (`8 / 10`).
- **Coral de Corrección** (`#fb7185` oscuro / `#c91843` claro, fondos `#2c1520` / `#fdecef`): palabras por repetir en pronunciación, errores tachados en dictado y respuesta incorrecta en el mini-juego.

### Neutral
- **Noche Base / Claro Papel** (`#100e17` / `#f6f5f8`): fondo continuo de la historia.
- **Superficie Elevada** (`#1b1825` / `#ffffff`) y **Control Elevado** (`#262233` / `#efedf5`): escenarios focales (cine, lectura, pronunciación, dictado) y controles discretos.
- **Bordes y Líneas** (`#2e2a3c`, `#46405b`, `#242031` oscuro; `#dfdbe8`, `#c2bbd4`, `#e4e0ee` claro): separación limpia entre capítulos y columnas editoriales abiertas.

### Named Rules

**The Deep Violet Text Rule.** Toda superficie violeta con texto blanco usa `#6d3fe0` (≥6,0:1), nunca `#8b5cf6`.

**The Light-Mode Mint Rule.** Sobre fondo claro (`#ffffff` / `#f6f5f8`), el texto e íconos menta usan `#0d6b63` (≥5,6:1), reservando `#5eead4` para botones rellenos con tinta `#1a0b3b`.

**The Flat Brand Surface Rule.** Cero degradados decorativos, cero resplandores (`glow`) y cero franjas de color en bordes de tarjetas o paneles.

## Typography

- **Display:** `Barlow Condensed` (700/800/900) para titulares de portada y capítulos (`clamp(3.4rem, 7vw, 6.2rem)` en H1, `clamp(2.35rem, 4.4vw, 3.7rem)` en H2).
- **Body:** `Golos Text Variable` para narrativa bilingüe, subtítulos y pasajes de lectura.
- **Mono:** `JetBrains Mono Variable` con `tabular-nums` para IPA, timestamps (`00:14:22`), niveles (`A2`/`B1`/`B2`) y puntajes.

**The No-Eyebrow Rule.** Ningún encabezado lleva rótulo o *kicker* encima; el titular sostiene su propia jerarquía.

## Layout & Elevation

- Contenedor centrado `min(1180px, calc(100% - 40px))` dividido en capítulos amplios separados por líneas de `1px` (`--hairline`).
- Alternancia visual asimétrica: portada (`1.04fr / 0.96fr`), serie/streaming (visual izquierda `1.12fr / 0.88fr`), libros/foto/IA (narrativa izquierda `0.84fr / 1.16fr`), práctica en dos niveles (2 paneles focales `1.18fr / 0.82fr` + 3 columnas abiertas separadas por líneas verticales sin cajas), flujo de 5 pestañas en barra horizontal de 5 columnas y cierre full-bleed `#24104f`.
- **The Open Column Rule.** Los tríos de práctica, las capturas extra y las 5 pestañas del ciclo viven sobre el fondo base separados por líneas `1px`, nunca encerrados en cuadrículas repetitivas de tarjetas idénticas ni tarjetas anidadas.

## Do's and Don'ts

### Do:
- **Do** mostrar todas las capacidades principales al hacer scroll sin esconder contenido detrás de pestañas obligatorias.
- **Do** mantener contraste WCAG AA (≥4,5:1) en tema oscuro y claro.
- **Do** mostrar las portadas reales de libros en relación `5:7` (`object-position: top center`) con el nivel fuera de la imagen.

### Don't:
- **Don't** llenar la página de botones secundarios, barras de comparación fijas o muros de pastillas.
- **Don't** usar degradados decorativos, resplandores, bordes laterales de color ni emojis como iconos de interfaz.
- **Don't** inventar métricas, descargas, valoraciones o testimonios.
