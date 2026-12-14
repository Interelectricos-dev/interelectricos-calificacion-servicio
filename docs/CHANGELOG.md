# Historial de Cambios y Registro de Versiones (Changelog)
**Intereléctricos | Sistema de Calificación de Servicio al Cliente**

Todos los cambios notables, mejoras y correcciones realizadas en este proyecto están documentados en este archivo siguiendo los principios de [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y versionado semántico formal.

---

## [2.7.0] - 2026-12-14
### Agregado
* **Caché Compartida en Memoria y Deduplicación de Peticiones (`src/lib/cache/admin-data-store.ts`):**
  * Almacén cliente con TTL de 60 segundos y deduplicación de promesas en vuelo para evitar re-consultas repetidas a Supabase al navegar entre `Métricas` (`/`), `Asesores` (`/asesores`), `Buzón` (`/buzon`) y `Fichas QR` (`/qr`), con invalidación automática tras crear, editar o cambiar el estado de un asesor.
* **Indicadores de Carga, Botón de Actualización Manual y Reintento en Error:**
  * Incorporación de estados explícitos `isLoading`, `isRefreshing`, botón *Actualizar* y banner de error con botón *Reintentar* en `/`, `/asesores`, `/buzon` y `/qr`, eliminando pantallas aparentemente vacías o "pegadas" ante arranques en frío de Supabase o cortes de red.

### Corregido
* **Estabilidad de Navegación entre Menús en Vercel (`next.config.ts`):**
  * Eliminación de la bandera experimental `partialPrefetching: true` para prevenir errores de fragmentos (*chunks*) obsoletos al navegar entre pestañas tras un despliegue nuevo en producción.

---

## [2.6.0] - 2026-12-03
### Agregado
* **Código QR Independiente para Encuesta de Experiencia (`/encuesta`) en `/qr`:**
  * Inclusión del ítem *Encuesta de Experiencia* en el Centro de Fichas QR con el encabezado *"¡Tu opinión nos importa!"*, compatible con Ficha Carta (`9 × 11 cm`), Pegatina Térmica con logo B/N (`62 × 100 mm`), Pegatina Solo QR (`62 × 66 mm`), impresión directa y exportación PNG/ZIP.
* **Control Anti-Duplicados Bidireccional en `/encuesta`:**
  * Validación automática contra la memoria de 15 días (`ie_gerencia_survey_cd`) en la ruta directa `/encuesta` para impedir envíos repetidos tanto si el cliente ya respondió desde `/encuesta` como desde el Paso 2 de `/calificar`, reservando el parámetro `?mode=test` para pruebas internas desde el panel administrativo.

### Mejorado
* **Pegatina Térmica 62 mm Compacta (`Solo Pregunta + QR · 62 × 76 mm`) y Selector de 3 Estilos:**
  * Nuevo estilo minimalista predeterminado para rollo térmico de 62 mm (`6,2 × 7,6 cm` / `732 × 898 px` a 300 DPI) compuesto únicamente por la pregunta principal en gran formato y el código QR de `55 × 55 mm` (`level="M"`), eliminando logotipo, subtítulo e identificador `ID` para ajustarse exactamente a las plantillas cortas de bodega (`6,2 × 7` / `6,2 × 8 cm`).
  * Selector de 3 estilos en `/qr` y en el modal rápido: *Solo Pregunta + QR (`6.2 × 7.6 cm`)*, *Completa con Logo B/N (`6.2 × 10 cm`)* y *Solo QR + ID (`6.2 × 6.6 cm`)*.
* **Tipografía Unificada (`Geist`) y Legibilidad del Panel Administrativo:**
  * Conexión de `--font-geist-sans` y `--font-geist-mono` en `globals.css` para garantizar una tipografía idéntica entre Windows, Android, Huawei e iOS.
  * Ajuste tipográfico moderado (+1 a +2 px) en filtros, tablas, tarjetas, comentarios del Buzón, sugerencias y controles del panel administrativo, y simplificación del encabezado superior (`AdminHeader.tsx`) eliminando el subtítulo redundante y los contadores numéricos del menú.
* **Pegatina Térmica 62 mm Ampliada y Contorno Exterior:**
  * Ampliación del encabezado de la pregunta en 2 líneas y subtítulo a `62 × 100 mm` (`732 × 1181 px` a 300 DPI) y adición de delineado sutil exterior de 4 px al logotipo monocromático (`logo-interelectricos-bw.png`) para mayor definición sobre fondo blanco.
* **Selección Limpia por Defecto en `/qr`:**
  * Todos los registros inician desmarcados para imprimir o descargar exclusivamente los códigos QR requeridos (manteniendo la opción de *Seleccionar Todos* en un clic).

### Documentación
* Actualización integral de `README.md`, `docs/MANUAL_DE_USUARIO.md`, `docs/MANUAL_TECNICO.md` y `docs/GUIA_DE_DESPLIEGUE.md` para alinearlos con todas las capacidades vigentes hasta la versión `2.6.0`.

---

## [2.5.0] - 2026-12-02
### Agregado
* **Modo Pegatina Térmica 62 mm (`Logo B/N + Pregunta + QR` o `Solo QR`) en `/qr` y Modal Rápido:**
  * Selector de formato dual (*Ficha Completa 9 × 11 cm · Carta* vs *Pegatina Térmica · Rollo 62 mm*) diseñado para rollo continuo adhesivo de 62 mm (referencia 205 / compatible DK-2205).
  * Creación de versión monocromática de alto contraste del logotipo (`public/images/logo-interelectricos-bw.png`, sustituyendo el amarillo por blanco puro) para máxima nitidez en impresoras térmicas.
  * Opción configurable *Incluir logo B/N y pregunta* (`62 × 95 mm` / `732 × 1122 px` a 300 DPI, activada por defecto) o *Solo QR + ID* (`62 × 66 mm` / `732 × 780 px`), manteniendo siempre el código QR a tamaño completo de `54 × 54 mm` (`level="M"`), texto en negro puro `#000000`, regla `@page` dinámica y exportación individual PNG o por lotes ZIP.

---

## [2.4.0] - 2026-12-02
### Agregado
* **Encuesta en 2 Pasos (*Progressive Disclosure*) y Analítica de Gerencia:**
  * Migración retrocompatible `supabase/migration_encuesta_experiencia.sql`: adición de columna `etiquetas TEXT[]` en `calificaciones` y nueva tabla `encuestas_experiencia` con políticas RLS de inserción pública y lectura administrativa.
  * **Paso 1 mejorado (`/calificar`):** Etiquetas rápidas de 1 toque diferenciadas automáticamente según el área (*Asesor Comercial* vs *Ventanilla / Punto*) y el nivel de calificación (*4–5 rayos* vs *1–3 rayos*).
  * **Paso 2 opcional con Memoria Inteligente (`PostRatingSurveyCard.tsx`):** Invitación no invasiva al finalizar el Paso 1 con 3 preguntas ejecutivas (motivos de elección unificados, reporte de producto faltante en inventario y escala NPS 1–10), regulada por un periodo de enfriamiento de 15 días por dispositivo para evitar repetición entre Mostrador y Ventanilla.
  * **Ruta independiente `/encuesta`:** Enlace directo de encuesta de experiencia listo para compartir por WhatsApp o facturas electrónicas.
  * **Sección Gerencial en Dashboard (`ExperienceInsightsSection.tsx`):** Cálculo en tiempo real de Net Promoter Score (Promotores, Pasivos, Detractores), ranking consolidado de motivos de elección (con agrupación automática de todos los `Otro: ...` en una única barra `Otro` y normalización a las etiquetas oficiales), Radar de Productos Faltantes y Sugerencias con exportación dedicada a CSV y enlace directo al detalle en Buzón.
  * **Buzón Unificado con Pestañas (`/buzon`):** Pestaña de *Calificaciones* (con etiquetas rápidas, búsqueda y columna `Etiquetas` en CSV) y nueva pestaña *Encuestas de Experiencia* (`EncuestasBuzonTab.tsx`) con filtros por área, nivel NPS, fechas y contenido (`faltantes`, `"Otro"`, `sugerencias`), extracción de términos repetidos y exportación completa a CSV.

### Mejorado
* **Accesibilidad Tipográfica Móvil y Transición Unificada de Agradecimiento (`/calificar` y `/encuesta`):**
  * Ajuste de toda la escala tipográfica y áreas táctiles al estándar móvil (WCAG / iOS / Material): preguntas en `15–16 px`, campos de texto en `16 px` (previniendo el auto-zoom en Safari iOS), chips en `14 px` y botones de escala NPS 1–10 en cuadrícula amplia de 5 columnas con altura táctil mínima de `44 px`.
  * Estandarización visual de los encabezados de la encuesta mediante badges de ícono corporativo alineados (sin numeración) e incorporación del campo opcional `sugerencia` (cubriendo expectativas y sugerencias de mejora para la empresa con exportación CSV en el Dashboard).
  * Eliminación del doble mensaje de agradecimiento al completar el Paso 2 mediante una transición de estado unificada (encabezado compacto mientras se responde y un único cierre de confirmación al enviar).

### Documentación
* Actualización de `docs/MANUAL_TECNICO.md` con la tabla `encuestas_experiencia`, la columna `etiquetas` y la regla de negocio `RN-11`.

---

## [2.3.0] - 2026-12-02
### Agregado
* **Exportación de Fichas QR en PNG de Alta Resolución (300 DPI) y Lotes ZIP:**
  * Generador cliente en HTML5 Canvas (`src/lib/utils/qr-export.ts`) que produce imágenes PNG nítidas de `1063 × 1300 px` (equivalentes a `9 × 11 cm` a 300 DPI) con opción de incluir u omitir el borde punteado de corte.
  * Empaquetador `.zip` estándar sin dependencias externas (`src/lib/utils/zip.ts`) para descargar múltiples fichas seleccionadas como imágenes PNG individuales dentro de un único archivo comprimido.
  * Botón de descarga individual PNG en cada tarjeta de `/qr` y dentro del modal rápido en `/asesores`.

### Mejorado
* **Estandarización de Impresión Vertical de Fichas QR (`9 × 11 cm`):**
  * Configuración fija de hoja vertical (`@page { size: letter portrait; margin: 10mm; }`) con tamaño físico único (`90 × 110 mm`, QR de `66 × 66 mm`) y paginación estricta de máximo 4 fichas por hoja (2 × 2), garantizando uniformidad exacta entre impresiones individuales y grupales.

---

## [2.2.0] - 2026-12-02
### Agregado
* **Soporte para Puntos de Atención y Ventanilla de Entregas:**
  * Incorporación de la columna clasificadora `tipo` (`'asesor'` | `'punto_atencion'`) en la tabla `asesores` mediante migración retrocompatible (`supabase/migration_puntos_atencion.sql`), sin afectar registros ni códigos QR existentes.
  * Bloque independiente `ServicePointsSummary` en el Dashboard Ejecutivo (`/`) para monitorear promedio, CSAT, volumen y comentarios de Ventanilla sin mezclarlos en el Ranking de Asesores Comerciales.
  * Filtro dimensional por Área (*Todas las áreas*, *Asesores (Mostrador)*, *Ventanilla / Puntos*) en el Dashboard (`/`), Gestión de Asesores (`/asesores`) y Buzón de Opiniones (`/buzon`), junto con agrupación visual en selectores y columna `Área` en la exportación CSV.
  * Selector de tipo de registro (*Asesor Comercial* vs *Ventanilla / Punto*) en los modales de creación y edición.
  * Adaptación automática del formulario móvil del cliente (`/calificar`) y las fichas imprimibles (`/qr`) cuando el QR corresponde a un punto de atención (ícono operativo y textos orientados a la entrega de pedidos).

### Mejorado
* **Optimización de Impresión de Fichas QR (`/qr` y Modal Rápido):**
  * Eliminación del bloque inferior de nombre/cargo en la versión impresa (conservando `ID: [slug]` en mayor contraste justo debajo del QR).
  * Reducción sustancial de márgenes internos y eliminación de la restricción `aspect-square` sobredimensionada para que el borde punteado se ajuste al contenido y el código QR resulte más grande y fácil de escanear.
  * Fondo blanco garantizado al imprimir (`print:bg-white`).

### Documentación
* Actualización de `docs/MANUAL_TECNICO.md` con el esquema actualizado de la tabla `asesores` y la regla de negocio formal `RN-10`.

---

## [2.1.0] - 2026-11-13
### Agregado
* **Filtros Avanzados en Buzón (`/buzon`):**
  * Selector para filtrar opiniones por asesor específico.
  * Selectores de fecha nativos con rango configurable (*Desde* y *Hasta*).
  * Contador dinámico en el botón de exportación CSV reflejando la cantidad exacta de registros filtrados.
* **Script de Pruebas Semanal:**
  * Generación de set de datos realista con 54 calificaciones distribuidas en horario laboral continuo (8:00 AM a 5:00 PM) para los 7 asesores activos.
  * Configuración en `.gitignore` para salvaguardar scripts de testing SQL exclusivamente en entorno local.

### Corregido
* **Cálculo de Iniciales en Avatares (`getInitials`):**
  * Corrección en el Dashboard y Buzón para extraer la inicial del primer nombre y la del último apellido (ej. *Francisco Barroso* $\rightarrow$ `FB`, *Cesar Ballesteros* $\rightarrow$ `CB`).

---

## [2.0.0] - 2026-11-13
### Arquitectura y Desacoplamiento
* **Transición de Monolito a Arquitectura Multipágina (Next.js App Router):**
  * Reducción del componente central `page.tsx` de más de 1.000 líneas a 130 líneas altamente legibles y desacopladas.
  * Creación de rutas dedicadas e independientes:
    * `/` — Dashboard Ejecutivo y Analítica Avanzada.
    * `/asesores` — Gestión de Personal de Mostrador y Estados.
    * `/buzon` — Auditoría y Lectura de Opiniones.
    * `/qr` — Centro de Impresión y Selección de Fichas.

### Agregado
* **Dashboard Ejecutivo de Calidad y Analítica Multidimensional:**
  * Motor analítico en memoria (`analitica.service.ts`) con 0 ms de retraso.
  * Barra de filtros combinables por Año, Mes, Asesor y Calificación (1 a 5 Rayos).
  * Gráfico de distribución de calificaciones mediante barras de progreso CSS nativas ultra livianas.
  * Cuadro de tendencias y comportamiento: día de mayor afluencia en tienda, franja horaria pico (mañana, mediodía, tarde) y tasa de comentarios escritos.
  * Ranking de desempeño de asesores (Leaderboard) con medallas institucionales y cálculo individual de CSAT.

### Documentación
* Creación del directorio especializado `docs/`:
  * `docs/MANUAL_DE_USUARIO.md` (Operación, flujo del cliente y gestión administrativa).
  * `docs/MANUAL_TECNICO.md` (Arquitectura por capas, modelo DDL de Supabase y formalización de las 9 reglas de negocio RN-01 a RN-09).
  * `docs/GUIA_DE_DESPLIEGUE.md` (Variables de entorno y despliegue continuo en Vercel).

---

## [1.2.0] - 2026-11-12
### Mejoras de Identidad y Experiencia de Usuario
* **Identidad Visual Corporativa:**
  * Reemplazo e integración del logotipo oficial en alta resolución (1080 × 204 px) de Intereléctricos, renderizado de forma nativa sin fondos ni recortes.
  * Unificación de la paleta de colores corporativa: amarillo eléctrico `#F2E205`, carbón `#111827` y slate oscuro `#020617`.
* **Aislamiento de Impresión de Fichas QR:**
  * Adición de reglas `@media print` para ocultar tablas y elementos de fondo del dashboard al imprimir fichas individuales desde el modal.
  * Corrección del espaciado interno de las fichas para dar mayor protagonismo al código QR sin desbordar el marco de corte.
  * Adición del selector de formato de hoja: *1 Ficha por Hoja (Grande centrada)*, *2 Fichas por Hoja (Horizontal lado a lado)* y *4 Fichas por Hoja (2x2 para adhesivos)*.
* **Seguridad y Control de Pruebas:**
  * Aislamiento del botón de reinicio de formulario bajo el parámetro protegido `&mode=test`.
  * Simplificación del acceso administrativo con validación centralizada mediante `NEXT_PUBLIC_ADMIN_PIN`.

---

## [1.1.0] - 2026-11-12
### Agregado
* **Gestión de Personal en Mostrador:**
  * Modal para edición de nombre y cargo de asesores preservando la inmutabilidad de su código QR (`codigo_slug`).
  * Sistema de retiro operativo y reactivación (*Soft Delete* vía `activo = false/true`) para conservar la trazabilidad histórica de auditoría.
  * Formulario rápido de visualización e impresión de QR individual.

### Corregido
* **Resiliencia de Métricas:**
  * Manejo seguro de estado cero en `metricas.service.ts` para evitar divisiones por cero (`NaN`) cuando la base de datos se encuentra vacía.

---

## [1.0.0] - 2026-11-12
### Versión Inicial de Producción
* **Núcleo y Dominio (Single Responsibility Principle - SRP):**
  * Configuración del cliente Supabase y validación centralizada de entorno (`src/config/env.ts`).
  * Módulo `asesores`: Repositorios desacoplados, interfaces abstractas y generación de slugs normalizados (NFD).
  * Módulo `calificaciones`: Registro de evaluaciones de 1 a 5 rayos, sanitización de comentarios y limitador de frecuencia (*cooldown*) de 3 horas por asesor y dispositivo (`DeviceRateLimiterService`).
  * Formulario móvil táctil para clientes (`/calificar`) con estrellas de energía y confeti reactivo.
  * Panel administrativo inicial protegido por clave con métricas generales y tabla de colaboradores.
  * Esquema relacional PostgreSQL con políticas de seguridad a nivel de fila (Row Level Security - RLS).

