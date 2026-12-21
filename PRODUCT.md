# Comodín web

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personas hispanohablantes (y hablantes de otros idiomas) que aprenden inglés a partir de lo que ya ven, leen y viven cada día. La landing mantiene soporte bilingüe en español (`/es/`) e inglés (`/`), tema oscuro principal y tema claro. El uso cotidiano combina el teléfono junto a la tele o en momentos cortos de 5 minutos y el navegador de escritorio en PC.

## Product Purpose

Ayudar a que una persona hable inglés con confianza practicando con SUS propias palabras, no con un curso genérico. El ciclo completo es: **capturar** palabras y frases reales donde aparezcan → guardarlas con contexto en **tu mazo** → **practicar** hasta que salgan solas al hablar.

## Operating Context

La aplicación (organizada en 5 pestañas: **Hoy · Capturar · Practicar · Mazos · Perfil**) incluye:
- **Capturar:**
  - **Ver tu serie:** el teléfono acompaña lo que ves en la tele; tocas «¿Qué dijo?» para rescatar las últimas frases y guardar palabras o *phrasal verbs*, o cargas tu archivo `.srt`/`.vtt` sincronizado localmente por audio, o tomas una **foto del subtítulo** en pantalla.
  - **YouTube con subtítulos dobles:** pegas un enlace de YouTube (con modo Cine), eliges inglés y español en **Visible / Borroso / Oculto**, tocas cualquier palabra o expresión subrayada y la tarjeta guarda el enlace al segundo exacto («Ver en el video»).
  - **Libros completos:** catálogo de 20 libros graduados (A2/B1/B2) y clásicos, lector por capítulos con audio normal/lento y diccionario al tocar, subir EPUB/TXT/PDF y libros compartidos por la comunidad.
  - **Lecturas con tus palabras:** textos cortos generados con tu mazo o pegados por ti, con diccionario al tocar y preguntas.
  - **Foto de textos:** fotografía un libro impreso, menú o cartel y elige qué expresiones guardar.
  - **Escribir una palabra (IA):** genera definición, fonética IPA, traducción y ejemplos reales.
  - **Extensión de navegador (PC):** guarda palabras y expresiones desde cualquier web y activa subtítulos dobles + dictado en **YouTube, Netflix, Disney+ y HBO Max** en la misma cuenta.
- **Practicar con tu mazo:**
  - **Pronunciación:** escuchas el modelo, te grabas en voz alta y ves qué palabras se entendieron bien, tu puntaje y un consejo corto en español.
  - **Dictado:** el video pausa tras cada frase, escribes lo que oíste y compara palabra por palabra.
  - **4 Juegos cortos:** Parejas, Completa la frase, Escucha y elige, Ordena la frase (con récords).
  - **Repaso espaciado (SRS):** tarjetas con audio, fonética, ejemplos y enlace al momento del video; las difíciles vuelven antes.
  - **Reto con IA:** escribes una frase real usando tu palabra y recibes puntuación del 1 al 10 más una forma más natural de decirlo.
- **Comunidad:** explorar, dar «Me gusta», importar y compartir mazos y libros (con herramientas de Reportar y Bloquear).

## Capabilities and Constraints

- Acceso principal confirmado hoy: la aplicación web en Cloudflare (`https://comodin.roiner123.workers.dev/`).
- Google Play y App Store están en preparación (próximamente); la web incluye las páginas legales bilingües (`/privacy`, `/terms`, `/delete-account`).
- Las funciones de IA tienen límites diarios consultables en Perfil › «IA y uso». La disponibilidad de subtítulos depende del video y del dispositivo. El audio no se guarda; los archivos `.srt`/`.vtt` permanecen en el dispositivo.
- Las demostraciones en la landing funcionan localmente en el navegador sin requerir cuenta ni guardar datos en servidor.

## Brand Commitments

- **Marca:** Comodín. Logo vigente: tarjeta menta (`#5EEAD4`) inclinada `-8°` con una **C itálica gruesa** en tinta (`#24104F`) y tres trazos violetas (`#8B5CF6`) sobre fondo tinta `#24104F`.
- **Paleta Variante B:** oscuro principal (`#100E17` fondo, `#1B1825` superficie, `#2A2633` elevada, `#24104F` tinta de marca, `#5EEAD4` menta, `#8B5CF6` violeta, `#F5C542` sol para racha en poca dosis, `#FB7185` error) y claro compuesto aparte (`#F6F5F8`, `#FFFFFF`, `#17141F`, `#6D3FE0`, `#0B7A6A`).
- **Personalidad:** directa, audaz ("boss"), tuteo natural, sin cifras inventadas, sin testimonios falsos ni promesas exageradas.
- **Reglas estrictas de diseño:** sin bordes ni franjas laterales/superiores de color de acento en tarjetas o paneles; sin degradados decorativos ni resplandores (glow); sobrio y nítido.
