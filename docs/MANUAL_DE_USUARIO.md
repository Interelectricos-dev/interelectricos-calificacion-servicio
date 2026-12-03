# Manual de Usuario | Sistema de Calificación de Servicio al Cliente
**Intereléctricos**  
*Documento de Operación y Administración de Servicio al Cliente*

---

## 1. Introducción y Propósito

El **Sistema de Calificación de Servicio al Cliente** es una solución corporativa concebida para capturar de forma inmediata, transparente y sin fricción la percepción del cliente presencial en los puntos de atención de Intereléctricos: **Asesores Comerciales en Mostrador** y **Ventanilla de Entregas**.

A través de fichas o pegatinas con códigos QR ubicadas en cada puesto de atención y en ventanilla, el cliente evalúa desde su celular el nivel de servicio recibido mediante una escala de 1 a 5 niveles ("Rayos de Energía"), etiquetas rápidas de un toque y comentarios opcionales, además de contar con una encuesta corta de experiencia (opcional en Paso 2 o directa en `/encuesta`).

Este manual guía a administradores, supervisores de sede y líderes de calidad en la operación diaria del sistema.

---

## 2. Flujo del Cliente (Mostrador, Ventanilla y Encuesta)

El proceso del cliente ha sido diseñado para completarse en pocos segundos sin requerir descarga de aplicaciones ni creación de cuentas:

### 2.1. Paso 1: Calificación Rápida (`/calificar`)
1. **Escaneo del Código QR:**
   Al finalizar la atención con un asesor en mostrador o al retirar su pedido en ventanilla, el cliente enfoca la cámara de su celular hacia el código QR correspondiente.
2. **Despliegue del Formulario Móvil:**
   El navegador carga la interfaz corporativa con el avatar o ícono de entrega, nombre y cargo del asesor o punto de atención evaluado.
3. **Selección de Rayos (1 a 5):**
   El cliente pulsa la cantidad de rayos correspondiente a su experiencia (*1 Malo* a *5 ¡Excelente!*).
4. **Etiquetas Rápidas de 1 Toque (Opcional):**
   Al elegir una nota, aparecen automáticamente chips adaptados al área (Asesor vs. Ventanilla) y al puntaje (positivos para 4–5 rayos, oportunidades de mejora para 1–3 rayos).
5. **Comentario Opcional:**
   Campo de texto abierto (máximo 500 caracteres) para observaciones adicionales.
6. **Confirmación y Bloqueo Temporal (3 horas):**
   Al presionar **Enviar calificación**, el voto se guarda inmediatamente y se activa una ventana de protección de 3 horas por asesor/punto en ese dispositivo (un mismo cliente puede calificar a su asesor en mostrador y luego a Ventanilla el mismo día sin bloqueo).

### 2.2. Paso 2 Opcional y Encuesta Independiente (`/encuesta`)
1. **Invitación Discreta (Paso 2):**
   Al finalizar el Paso 1, el sistema puede mostrar la invitación opcional *"¿Tienes 15 segundos más?"* con la encuesta corta de Gerencia. Cuenta con **memoria inteligente de 15 días** por dispositivo para evitar repetirla si el cliente ya la respondió o la omitió recientemente.
2. **Enlace / QR Directo (`/encuesta`):**
   También puede escanearse directamente desde un QR independiente (*¡Tu opinión nos importa!*) o abrirse desde enlaces compartidos por WhatsApp o factura, con la misma protección anti-duplicados de 15 días.
3. **Preguntas de la Encuesta:**
   * **¿Por qué elegiste comprar en Intereléctricos?** *(Obligatoria — chips: Atención, Precios, Variedad, Calidad, Ubicación, Recomendación y Otro con texto).*
   * **¿Hubo algún producto que necesitabas y no encontraste?** *(Obligatoria — No, encontré todo / Sí, faltó alguno con detalle).*
   * **Del 1 al 10, ¿qué tan probable es que nos recomiendes?** *(Obligatoria — escala NPS 1 a 10).*
   * **¿Alguna sugerencia o algo que podamos mejorar?** *(Opcional — máximo 500 caracteres).*

---

## 3. Acceso al Panel Administrativo

El panel de gestión y analítica se encuentra restringido mediante credenciales institucionales.

1. **Ingreso:** Acceda a la raíz del sitio web (`/`).
2. **Autenticación:** Ingrese el PIN numérico o contraseña administrativa configurada para la empresa.
3. **Navegación:** El encabezado superior cuenta con cuatro rutas independientes: **Métricas** (`/`), **Asesores** (`/asesores`), **Buzón** (`/buzon`) y **Fichas QR** (`/qr`).
4. **Cierre de Sesión:** Pulse **Salir** en la esquina superior derecha al finalizar su turno.

---

## 4. Dashboard Ejecutivo de Calidad (`/`)

En la vista principal **Métricas** se despliegan filtros multidimensionales (**Año**, **Mes**, **Área**, **Asesor / Punto** y **Rayos**) con actualización instantánea:

1. **Cuatro Tarjetas KPI:**
   * **Promedio de Servicio:** Media aritmética de las calificaciones filtradas (escala 1.0 a 5.0).
   * **Total Evaluaciones:** Volumen acumulado de respuestas en el filtro activo.
   * **Satisfacción CSAT (%):** Proporción porcentual de votos positivos (4 y 5 rayos).
   * **Tasa de Sugerencias (%):** Porcentaje de evaluaciones que incluyeron comentario escrito.
2. **Distribución de Calificaciones y Tendencias:**
   Gráfico de barras por nivel (1 a 5 rayos) junto con el día de mayor afluencia, franja horaria pico y compromiso cualitativo.
3. **Puntos de Atención y Ventanilla de Entregas:**
   Bloque operativo independiente que muestra promedio, CSAT, votos y opiniones de Ventanilla sin mezclarla con el ranking humano.
4. **Ranking de Desempeño de Asesores:**
   Cuadro de honor exclusivo de asesores comerciales en mostrador, ordenado por promedio y volumen.
5. **Encuesta de Experiencia y Gerencia:**
   Indicador oficial **NPS** (`% Promotores - % Detractores`), barra consolidada de motivos de elección (agrupando `"Otro"` en una barra única), listado de **Productos Faltantes** con exportación CSV para Compras, listado de **Sugerencias** con exportación CSV y botón **Ver detalle** hacia el Buzón.

---

## 5. Gestión de Asesores y Puntos de Atención (`/asesores`)

Desde la pestaña **Asesores**, el supervisor administra tanto al personal comercial como a los puntos de atención (Ventanilla):

### 5.1. Registrar un Nuevo Asesor o Punto
1. Presione **+ Nuevo Asesor / Punto** en la parte superior derecha.
2. Seleccione el tipo de registro: **Asesor Comercial** (incluido en el ranking individual) o **Ventanilla / Punto** (métricas separadas del ranking).
3. Ingrese el nombre completo y el cargo o descripción operativa. El sistema generará automáticamente su identificador único (`codigo_slug`).
4. Presione **Crear** para habilitarlo de inmediato.

### 5.2. Editar, Probar o Imprimir QR Individual
* **Editar (Lápiz):** Permite actualizar nombre, cargo o tipo manteniendo intacto el `codigo_slug` para no invalidar los QRs ya impresos.
* **Ver Código QR (Ícono QR):** Abre el modal rápido con selector entre **Ficha 9×11 cm** y **Pegatina 62 mm**, botones **Descargar PNG** e **Imprimir**, y enlace de prueba.
* **Probar Formulario (Enlace externo):** Abre `/calificar?asesor=<slug>&mode=test` para pruebas internas con botón de reinicio de cooldown.

### 5.3. Retiro Operativo y Reactivación (Soft Delete)
* Presione **Dar de baja** para desactivar un QR sin borrar su historial estadístico, o **Reactivar** para habilitarlo nuevamente.
* Utilice los filtros superiores por **búsqueda**, **Área** (*Todas / Asesores / Ventanilla*) y **Estado** (*Todos / Activos / Dados de baja*).

---

## 6. Buzón de Opiniones y Encuestas (`/buzon`)

El módulo **Buzón** concentra toda la retroalimentación cualitativa en dos pestañas:

### 6.1. Pestaña Calificaciones
* Muestra cada calificación con el asesor o punto evaluado, fecha y hora (Colombia UTC-5), rayos otorgados, etiquetas rápidas seleccionadas y cita textual.
* Filtros combinables por **texto**, **Área**, **Asesor / Punto**, **Calificación (1 a 5 rayos)** y **Rango de Fechas (Desde / Hasta)**.
* Botón **Exportar CSV** con: `ID`, `Fecha y Hora`, `Área`, `Asesor / Punto`, `Rayos`, `Etiquetas`, `Comentario` y `Device ID`.

### 6.2. Pestaña Encuestas de Experiencia
* Presenta cada encuesta completa con origen, badge NPS (Promotor, Pasivo, Detractor), motivos elegidos (incluyendo el detalle de `"Otro"`), producto faltante y sugerencia.
* Incluye nube interactiva de **términos repetidos en Productos Faltantes** y **motivos escritos en "Otro"** (hacer clic sobre uno filtra automáticamente las encuestas).
* Filtros por **texto**, **Área** (*Asesores / Ventanilla / Enlace /encuesta*), **Nivel NPS**, **Contenido** (*Con producto faltante / Con motivo "Otro" / Con sugerencia*) y **Rango de Fechas**, más exportación completa a CSV.

---

## 7. Centro de Fichas QR y Pegatinas (`/qr`)

Desde la pestaña **Fichas QR**, el supervisor genera el material listo para imprimir o descargar en alta resolución (300 DPI):

1. **Selección de Códigos QR:**
   Por defecto todos los registros inician desmarcados. Abra el selector superior para marcar uno o varios asesores, **Ventanilla de Entregas**, el QR independiente **Encuesta de Experiencia (`/encuesta`)**, o usar **Seleccionar Todos**.
2. **Dos Formatos Oficiales:**
   * **Ficha Completa (`9 × 11 cm` · Hoja Carta):** Impresión vertical estandarizada con máximo 4 fichas por hoja (2 × 2), logo a color, pregunta según área, QR vectorial y borde punteado de corte (con opción para incluir o quitar el borde en PNG).
   * **Pegatina Térmica (`Rollo 62 mm`):** Optimizada para rollo continuo adhesivo de 62 mm (ref. 205 / compatible DK-2205) en blanco y negro puro (`level="M"`):
     * **Con logo B/N y pregunta** *(recomendado, `6.2 × 10 cm`)*: incluye logotipo monocromático con contorno exterior sutil, pregunta grande en 2 líneas y QR de `54 × 54 mm`.
     * **Solo QR + ID** *(`6.2 × 6.6 cm`)*: imprime únicamente el cuadro QR de `54 × 54 mm` y su identificador debajo.
3. **Impresión o Descarga:**
   * **Imprimir:** Abre el cuadro de impresión del navegador (o *Guardar como PDF* con *Escala 100%* y sin encabezados/pies de página).
   * **Descargar PNG / ZIP:** Descarga una imagen individual en alta resolución (`300 DPI`) o un archivo `.zip` con todas las imágenes seleccionadas listas para enviar por WhatsApp como *Documento* o abrir en el software de impresión de etiquetas.
