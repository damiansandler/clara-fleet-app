# Guía de diseño y mapa del portal de Clara

Fecha: 28 de diciembre de 2026. Es un documento aparte del PRD, que es el que manda.

## 1. Lo principal

1. **Clara ya tiene una demo pública de Clara Fleet**, además de la demo general: https://www.clara.com/pt-br/fleet/demo. Se entra sin cuenta y está en portugués. Dentro de la demo el producto aparece como "Mobility".
2. **Recomendación:** usar el estilo de esa demo como base del prototipo. Es el producto más parecido al nuestro. La sección 3 trae las variables listas para Tailwind y shadcn/ui.
3. **Diferencia con lo que propone el PRD:** la demo muestra una "Compra recusada" (compra rechazada) en la actividad del vehículo, pero ahí no vi el motivo ni la estación. Tampoco vi odómetro, precio negociado, tanques propios ni el cruce entre pago, comprobante y factura. Esto habla de la demo, no de todo el producto de Clara.

### Cómo leer los valores

- **Medido:** leído del CSS o del elemento en la página.
- **Estimado:** calculado a ojo sobre la pantalla. Siempre está marcado.
- **Propuesta:** decisión mía para el prototipo, no es de Clara.

Los componentes se construyen desde cero con estos valores. No se copia código, ilustraciones ni textos de Clara. El logo se usa, con el aviso de que no es un producto oficial.

### Clara usa más de un estilo

| Dónde | Letra | Color principal | Uso para nosotros |
|---|---|---|---|
| **Demo de Clara Fleet (Mobility)** | DM Sans | Verde `#86ea63`, texto petróleo `#003436` | **Base recomendada** |
| Pantallas de la plataforma, dentro de la demo general | DM Sans | Azul `#335894` | Referencia para estados y tablas |
| Página "Analista financiero" | DM Sans | Azul `#0853b6` | Referencia, parece un estilo más nuevo (suposición) |
| Marco de la demo general | Geist | Azul `#124f9a` | No usar |

---

## 2. Guía de diseño (base: Clara Fleet)

### Colores

| Uso | Valor | Nota |
|---|---|---|
| Fondo y tarjetas | `#ffffff` | |
| Fondo secundario | `#f2f7f6` | Etiqueta de patente, badge neutro |
| Fondo de acento suave | `#eef8f8` | Ícono de vehículo, control segmentado, filtro elegido |
| Texto principal | `#003436` | Títulos, valores y texto |
| Texto secundario | `#44585a` | Etiquetas y encabezados de tabla |
| Texto suave | `#566d70` | Aclaraciones |
| Acción principal | `#86ea63` | Texto encima: `#00081c`. Al pasar el mouse: `#00cf60` |
| Enlaces, pestaña activa, gráficos | `#007c80` | |
| Bordes | `#003436` al 11% | Sobre blanco equivale a `#e3e9e9` |
| Borde fuerte | `#003436` al 20% | Equivale a `#ccd6d7` |
| Borde de campos | `#7f9293` | Al pasar el mouse: `#5f7475` |
| Foco de teclado | `#003436` | |
| Menú lateral | `#001a1a` | Texto blanco, ítem activo con blanco al 12% |

**Cuidado:** el verde `#86ea63` nunca va como texto ni como ícono sobre blanco. Su contraste es 1,5 y no se lee. Para texto con color se usa `#007c80`.

### Estados

| Estado | Texto | Fondo | Sobre blanco equivale a |
|---|---|---|---|
| Correcto | `#007336` | `#86ea63` al 18% | `#e9fbe3` |
| Aviso | `#6f6946` | `#edd876` al 20% | `#fbf7e4` |
| Error o bloqueo | `#994242` | `#c40326` al 14% | `#f7dce1` |
| Información | `#003f41` | `#005255` al 14% | `#dbe7e7` |
| Neutro | `#566d70` | `#f2f7f6` | `#f2f7f6` |

**Propuesta para nuestras cargas:**

| Situación del PRD | Estado visual | Ícono sugerido (Lucide) |
|---|---|---|
| Aprobada | Correcto | `check` |
| Aprobada con aviso al Admin | Aviso | `triangle-alert` |
| Bloqueada | Error | `ban` |
| Esperando comprobante, factura o señal | Neutro | `clock` |
| En revisión | Información | `eye` |

El estado siempre lleva texto. El color solo no alcanza. En la demo de Clara, la compra rechazada usa un badge neutro y el importe tachado. Propongo rojo para "Bloqueada", porque en nuestro producto es lo que el Admin tiene que encontrar rápido.

### Contraste calculado

El mínimo recomendado (WCAG AA) es 4,5 para texto normal y 3 para bordes de campos.

| Combinación | Contraste |
|---|---|
| Texto `#003436` sobre blanco | 13,6 |
| Texto `#44585a` sobre blanco | 7,5 |
| Texto `#566d70` sobre blanco | 5,5 |
| Enlace `#007c80` sobre blanco | 5,0 |
| Texto `#00081c` sobre botón verde | 13,3 |
| Badge correcto | 5,5 |
| Badge de aviso | 5,1 |
| Badge de error | 5,0 |
| Borde de campo sobre blanco | 3,3 |

### Letra

**DM Sans**, en todos los textos.

| Elemento | Tamaño / alto de línea | Peso |
|---|---|---|
| Título de página | 24 / 32 px | 600 |
| Título de gráfico | 16 px | 600 |
| Título de tarjeta | 14 px | 600 |
| Texto y celdas de tabla | 14 / 20 px | 400 |
| Número principal de un indicador | 28 px | 700 |
| Número secundario de un indicador | 20 px (estimado) | 700 |
| Etiqueta de un indicador | 13 px | 500 |
| Variación contra el período anterior | 12 px | 500 |
| Pestañas | 13 px | 600 si está activa |
| Encabezado de tabla | 12 px | 600 |
| Badge y patente | 12 px | 600 |

### Medidas y espacios

| Elemento | Medida |
|---|---|
| Menú lateral | 240 px de ancho |
| Barra superior | 64 px de alto |
| Margen del contenido | 28 px arriba, 24 px a los lados, 72 px abajo |
| Tarjeta | Relleno de 20 px, borde de 1 px |
| Fila de tabla | 64 px. Encabezado de 45 px. Relleno de celda de 10 × 12 px |
| Ítem del menú | 38 px de alto |
| Ícono dentro de una fila | Cuadro de 40 × 40 px |
| Avatar | 28 px, con iniciales |

La mayoría de los espacios son múltiplos de 4 px. Para el prototipo alcanza con 4, 8, 12, 16, 20, 24 y 32.

### Bordes redondeados

| Elemento | Radio |
|---|---|
| Etiqueta de patente | 8 px |
| Campos, botones chicos e ítems del menú | 12 px |
| Indicadores, cuadros de ícono y avisos | 16 px |
| Tarjetas | 20 px |
| Ventanas emergentes | 24 px |
| Badges, filtros y botones secundarios | Totalmente redondeados |

### Sombras y movimiento

| Uso | Valor |
|---|---|
| Tarjeta | `0 12px 32px -12px` de `#032257` al 18% |
| Ventana emergente | `0 40px 80px -24px` de `#010c27` al 60% |
| Menú desplegable | `0 24px 48px -20px #010c27`, más una línea de 1 px de `#003436` al 8% |
| Pasar el mouse | 0,15 s |
| Presionar | 0,1 s |
| Abrir paneles | 0,25 s, curva `cubic-bezier(.16, 1, .3, 1)` |

La página respeta la opción del sistema para reducir el movimiento.

### Botones

| Tipo | Valores |
|---|---|
| Principal | Fondo `#86ea63`, texto `#00081c`, 40 px de alto, radio 12 px (alto y radio estimados) |
| Secundario | Fondo blanco, borde `#7f9293`, 36 px de alto, 14 px peso 600, relleno lateral de 14 px, totalmente redondeado |
| Chico | 32 px de alto, 13 px peso 600, relleno lateral de 12 px, radio 12 px |
| Peligro | Fondo rosa suave, texto `#994242` (estimado) |
| Solo ícono | 34 a 36 px, redondo |

Regla de uso: un solo botón verde por pantalla o panel. El resto son secundarios.

### Formularios

- Campo de 38 px de alto, letra de 13 px, radio 12 px y borde `#7f9293`.
- **Propuesta para el celular:** 48 px de alto y letra de 16 px. Con menos de 16 px, Safari en iPhone suele acercar la pantalla al tocar un campo.
- Las opciones excluyentes se muestran como tarjetas con una marca de selección, no como círculos sueltos.
- Los formularios largos ocupan toda la pantalla: datos a la izquierda, vista previa a la derecha y los botones Cancelar y Guardar fijos abajo.
- Si un dato no se puede cambiar, el campo queda bloqueado y explica por qué. En la demo pasa con la patente cuando hay una tarjeta vinculada.

### Tablas y filtros

- Solo líneas horizontales, sin líneas verticales.
- La primera columna junta ícono, nombre y dato secundario.
- Una fila que necesita atención tiene fondo `#edd876` al 12% y muestra la acción ahí mismo, por ejemplo "Asignar conductor".
- Las columnas se pueden ordenar.
- Los filtros rápidos muestran la cantidad de resultados. Miden 36 px de alto con letra de 13 px. El elegido tiene fondo `#eef8f8` y borde `#003436`.
- El resto de los filtros va detrás de "Agregar filtro".

### Avisos

Medidos en el aviso de tarjeta congelada:

- Fondo `#edd876` al 20%, texto `#6f6946`, radio 16 px, relleno de 14 × 16 px y una línea más gruesa a la izquierda (3 px, estimado).
- Tiene tres partes: qué pasa, qué consecuencia tiene y qué hacer.
- Los mensajes cortos aparecen abajo a la derecha.

### Navegación

- Menú lateral oscuro con un indicador petróleo a la izquierda del ítem activo.
- Barra superior con nombre de la empresa, idioma, notificaciones, tema, ayuda y perfil.
- Ruta de páginas arriba del título en los detalles.
- Pestañas con subrayado `#007c80`.
- El detalle rápido abre un panel a la derecha de unos 480 px (estimado). La información más larga tiene página propia.

### Gráficos

- Línea `#007c80` con área clara debajo. El período anterior va en línea punteada.
- Ranking con barras horizontales de 8 px de alto.
- Período elegido con un control segmentado: 32 px de alto, opción de 26 px, la elegida en blanco con una marca.

### Íconos

Líneas finas de 1,5 px, a 18 px en el menú (medido). **Propuesta:** Lucide, que es la opción habitual de shadcn/ui, con grosor de 1,5.

### Celular (medido a 375 px)

- El menú lateral pasa a un panel que se abre con el botón de tres líneas.
- El nombre de la empresa queda en iniciales y la barra superior muestra solo íconos.
- Los indicadores se apilan en una columna.
- Cada fila de la tabla se convierte en una tarjeta, con relleno de 14 × 16 px y radio 20 px.
- El margen lateral es de unos 16 px (estimado).
- No hay desplazamiento horizontal.

**Propuesta para el Conductor:** una sola columna, un botón principal ancho fijo abajo y zonas de toque de 44 px o más. No vi en Clara una pantalla equivalente a la del Conductor, así que esta parte se diseña con las mismas variables.

### Tono de los textos

- Frases cortas, de segunda persona, con el verbo adelante en los botones.
- Cada título tiene una línea que explica para qué sirve la pantalla.
- Los errores dicen qué pasó y qué hacer.
- Importes como `R$ 14.916,93`. Fechas recientes como "Ayer" o "hace 2 días".

**Ejemplo propio para nuestro bloqueo:** "Carga bloqueada. Este vehículo usa diésel y se pidió nafta. Cambiá el combustible o avisale al Admin."

### Tema oscuro

La demo lo tiene. **Propuesta:** dejarlo afuera del MVP. Valores principales por si se usa después: fondo `#001a1a`, texto blanco, acción `#86ea63`, enlaces y gráficos `#00adb1`, correcto `#00b856`, aviso `#edd876`, error `#f77b79`.

---

## 3. Variables para Tailwind y shadcn/ui

Escritas para Tailwind 4 con los nombres habituales de shadcn/ui. Los valores salen de la guía de arriba. No las probé en un proyecto, porque el prototipo está en espera.

```css
:root {
  --radius: 0.75rem; /* 12px */

  --background: #ffffff;
  --foreground: #003436;
  --card: #ffffff;
  --card-foreground: #003436;
  --popover: #ffffff;
  --popover-foreground: #003436;

  --primary: #86ea63;
  --primary-hover: #00cf60;
  --primary-foreground: #00081c;
  --secondary: #ffffff;
  --secondary-foreground: #003436;
  --muted: #f2f7f6;
  --muted-foreground: #44585a;
  --subtle-foreground: #566d70;
  --accent: #eef8f8;
  --accent-foreground: #003436;
  --link: #007c80;

  --border: rgb(0 52 54 / 0.11);
  --border-strong: rgb(0 52 54 / 0.2);
  --input: #7f9293;
  --ring: #003436;

  --success: #007336;
  --success-bg: rgb(134 234 99 / 0.18);
  --warning: #6f6946;
  --warning-bg: rgb(237 216 118 / 0.2);
  --destructive: #994242;
  --destructive-bg: rgb(196 3 38 / 0.14);
  --info: #003f41;
  --info-bg: rgb(0 82 85 / 0.14);
  --neutral: #566d70;
  --neutral-bg: #f2f7f6;

  --sidebar: #001a1a;
  --sidebar-foreground: #ffffff;
  --sidebar-primary: #86ea63;
  --sidebar-primary-foreground: #00081c;
  --sidebar-accent: rgb(255 255 255 / 0.12);
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: rgb(255 255 255 / 0.08);
  --sidebar-ring: #ffffff;

  /* chart-1 es de Clara Fleet; el resto sale de la página del Analista */
  --chart-1: #007c80;
  --chart-2: #0853b6;
  --chart-3: #be8213;
  --chart-4: #8b40e8;
  --chart-5: #d35a5a;
}

@theme inline {
  --font-sans: "DM Sans Variable", "DM Sans", system-ui, sans-serif;

  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-2xl: 24px;

  --shadow-card: 0 12px 32px -12px rgb(3 34 87 / 0.18);
  --shadow-overlay: 0 40px 80px -24px rgb(1 12 39 / 0.6);

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-subtle-foreground: var(--subtle-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-link: var(--link);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-success: var(--success);
  --color-success-bg: var(--success-bg);
  --color-warning: var(--warning);
  --color-warning-bg: var(--warning-bg);
  --color-destructive: var(--destructive);
  --color-destructive-bg: var(--destructive-bg);
  --color-info: var(--info);
  --color-info-bg: var(--info-bg);
  --color-neutral: var(--neutral);
  --color-neutral-bg: var(--neutral-bg);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
}
```

Tres cuidados al armarlo:

1. La variante `link` del botón de shadcn/ui usa `text-primary`. Hay que cambiarla a `text-link`, porque el verde sobre blanco no se lee.
2. Los radios de esta lista reemplazan los de Tailwind. `rounded-md` pasa a ser 12 px y `rounded-xl`, 20 px.
3. La letra se puede instalar con `@fontsource-variable/dm-sans`, para que no dependa de internet.

---

## 4. Mapa de páginas y funciones

- **Vista:** la abrí y usé sus controles, sin confirmar nada.
- **A medias:** vi la pantalla, pero una parte no respondía o no la abrí.
- **Sin acceso:** no pude verla.

### Demo de Clara Fleet (Mobility)

| Página o función | Estado | Qué tiene, o por qué no se vio |
|---|---|---|
| Vehículos: resumen | Vista | Períodos de 7, 30 y 90 días. Cuatro indicadores contra el período anterior, gasto acumulado o por día, y ranking de cinco |
| Período personalizado | A medias | Lo toqué y no apareció ningún selector de fechas visible |
| Vehículos: tabla y búsqueda | Vista | Situación, tarjeta y conductor, transacciones, última carga y gasto |
| Vehículos: filtros | A medias | Situación, conductor, combustible y período. No abrí las opciones de cada uno |
| Agregar vehículos | A medias | Uno solo, archivo CSV en tres pasos o desde tarjetas. Vi los formularios sin guardar ni subir archivos |
| Detalle del vehículo | Vista | Indicadores, tarjetas y conductores, tarjetas anteriores, actividad y datos del vehículo |
| Editar vehículo | A medias | Formulario con vista previa. No guardé cambios |
| Desactivar vehículo | A medias | Vi el botón y no lo presioné |
| Conductores: lista | Vista | Filtros con cantidad: todos, con vehículo y sin vehículo |
| Conductores: panel de detalle | Vista | Gasto, límite usado, vehículo, vencimiento de la licencia y transacciones |
| Editar conductor | Sin acceso | No la abrí |
| Informes | A medias | Exportación con período y formato, y once columnas fijas. No descargué el archivo |
| Ver todas las transacciones | Sin acceso | La página avisa que no es parte de la demo |
| Idioma, notificaciones y tema oscuro | Vista | Portugués, inglés y español. No había notificaciones |
| Ayuda | Sin acceso | La página avisa que no es parte de la demo |
| Perfil | Vista | Solo muestra un mensaje con el usuario y su rol |
| Restablecer datos de la demo | A medias | Vi el botón y no lo presioné |
| Calculadora de combustible | A medias | Es una página pública aparte: calcula el reembolso por km. No completé datos ni abrí las otras calculadoras |
| Versión en celular | Vista | A 375 px de ancho |
| Demo en español | Sin acceso | [Pide correo, teléfono y aceptar términos](https://www.clara.com/es-mx/fleet/demo). No completé el formulario |
| Demo de Fleet en inglés | Sin acceso | No la abrí. Recorrí la versión en portugués |

### Demo general

Dirección base: https://www.clara.com/en-br/demo/. Muchas páginas son **capturas fijas de la plataforma**: se leen, pero sus botones y pestañas internas no funcionan. Por eso figuran a medias.

| Página | Estado | Qué tiene, o por qué no se vio |
|---|---|---|
| Resumen (`resumo`) | Vista | Línea de crédito, actividad, agrupar por persona, grupo, lugar, comercio o categoría |
| Transacciones (`transacoes`) y su detalle | Vista | Compra al lado de su comprobante. Vi "Marcar como revisada" y no la presioné |
| Analista financiero (`analista-financeiro`) | A medias | Chat con preguntas sugeridas e informes. Abrí una pregunta. Las respuestas parecen preparadas |
| Tareas (`tarefas`) | A medias | Captura fija. Aprobaciones por tipo, con días de espera |
| Tarjetas (`cartoes`) | A medias | Captura fija. Tipo, límite y frecuencia, saldo usado y estado |
| Reembolsos (`reembolsos`) | A medias | Captura fija. Estados y filtros |
| Equipo (`equipe`) | A medias | Captura fija. Usuarios, grupos y lugares |
| Empresa (`empresa`) | A medias | Captura fija. Pagos, resúmenes y débito automático |
| Actividad (`atividade`) | A medias | Captura fija. Quién hizo qué, sobre quién y cuándo |
| Cuenta digital, Pix y ajustes (`conta-digital`, `area-pix`, `ajustes`) | A medias | Capturas fijas. Incluye límites de día y de noche |
| Bandeja de entrada y pagos (`caixa-de-entrada`, `pagamentos`) | A medias | Capturas fijas. Facturas recibidas por correo, con "Faltan datos" |
| Puntos e invitaciones (`pontos`, `indicacoes`) | A medias | Capturas fijas. No sirven para nuestro caso |
| Políticas (`politicas`) | A medias | Captura fija. Flujos de aprobación y política de gastos |
| Integraciones (`integracoes`) | A medias | Captura fija. SAP, TOTVS, Oracle, Omie, Sankhya y otras |
| Cierre (`fim`) | A medias | Formulario para registrarse. No lo completé |
| Socios, Perfil de la empresa, Mejorar el plan, Ayuda y Mi perfil | Sin acceso | La página avisa que no son parte de la demo |

**Por rol, en la demo general:** Admin y Contador ven todo. Al Gerente le faltan Cuenta digital y Cuentas a pagar. El Empleado ve solo su parte, sin línea de crédito ni botón de revisión.

**En el celular:** las páginas interactivas se adaptan. Las capturas fijas solo se achican y no se pueden leer.

---

## 5. Funciones que podrían servir

Es una propuesta del 28 de diciembre, anterior al PRD actual. El esfuerzo es una estimación.

| # | Función vista en Clara | Dónde iría en nuestro prototipo | Esfuerzo | Propuesta |
|---|---|---|---|---|
| 1 | Aviso de tarjeta congelada: qué pasa, consecuencia y qué hacer | Bloqueos del Admin y respuesta al Conductor | Bajo | **Sumar** |
| 2 | Lista de lo que necesita atención, con días de espera | Cargas y Cierre | Bajo | **Sumar** |
| 3 | Compra al lado de su comprobante, con marca de revisada | Detalle de una carga | Medio | **Sumar.** El PRD ya va en esa dirección |
| 4 | Importación por pasos, con plantilla y errores por fila | Subir datos | Medio | **Sumar** la parte de errores por fila |
| 5 | Indicadores comparados con el período anterior | Costos | Bajo | Sumar si los datos alcanzan |
| 6 | Panel lateral de conductor o vehículo, con límite usado | Flota | Medio | Si queda tiempo |
| 7 | Exportación lista para Excel | Asientos | Bajo | Si queda tiempo |
| 8 | Registro de quién cambió qué | Admin | Medio | Para después |
| 9 | Chat de análisis y tema oscuro | Todo el portal | Alto | Dejar afuera |

---

## 6. Límites de este recorrido

- Es una foto del 28 de diciembre de 2026. Las páginas pueden cambiar.
- Vi demos con datos de ejemplo, no una cuenta real.
- No creé, aprobé, envié ni descargué nada. Solo cambié de rol y de tema, y abrí una pregunta sugerida del chat. Los cambios de rol y de tema los dejé como estaban.
- No copié nombres de personas ni de empresas que aparecían en las pantallas.

**Fuentes:** [demo de Clara Fleet](https://www.clara.com/pt-br/fleet/demo), [demo general](https://www.clara.com/en-br/demo/resumo), [página de Clara Fleet](https://www.clara.com/pt-br/fleet), [página de Clara Veículos](https://www.clara.com/en-br/products/clara-veiculos) y [calculadora por km](https://www.clara.com/pt-br/ferramentas/calculadora-km-rodado).
