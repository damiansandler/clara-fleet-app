# Estilo azul de Clara: variables y contraste

29 de diciembre de 2026. Es el estilo que usa la app. Reemplaza los colores y las formas de la [guía de diseño](05_Guia_de_diseno_Clara.md), que describe el verde anterior.

Origen: https://www.clara.com/es-mx/fleet/demo/mobility/vehicles. Los valores están leídos del CSS, salvo los marcados como ajuste nuestro.

| Uso | Verde (anterior) | Azul | Contraste del azul |
|---|---|---|---|
| Fondo de página | `#ffffff` | `#f9fafc` | |
| Texto principal | `#003436` | `#13171c` | 17,2 |
| Texto secundario | `#44585a` | `#3e4349` | 9,6 |
| Texto suave | `#566d70` | `#6b6f74` (ajuste nuestro; Clara usa `#71757a`, con 4,4) | 4,8 |
| Botón principal | `#86ea63`, texto oscuro | `#0853b6`, texto blanco | 7,2 |
| Botón al pasar el mouse | `#00cf60` | `#00449d` | |
| Enlaces | `#007c80` | `#0853b6` | 6,9 |
| Bordes | `#003436` al 11% | `#dde0e4` | |
| Borde de campos | `#7f9293` | `#888c91` (ajuste nuestro; Clara usa `#b9bcc1`, con 1,9) | 3,4 |
| Menú lateral | `#001a1a` | `#011131`, texto blanco | 18,7 |
| Marca del menú activo | `#00adb1` | `#a4eb71` | |
| Correcto | `#007336` | `#125800` sobre `#cff1cf` | 7,1 |
| Aviso | `#6f6946` | `#6b3b00` sobre `#fff5d0` | 8,5 |
| Error | `#994242` | `#890619` sobre `#ffdbdb` | 7,8 |
| Información | `#003f41` | `#004f77` sobre `#caeaff` | 7,0 |

Otras diferencias: botones y campos con radio de 8 px, tarjetas de 12 px, sin sombra, menú de 200 px y títulos de 28 px. La letra es la misma, DM Sans. La app todavía usa el menú de 240 px y los títulos de 24 px.

Los gráficos no van en azul: van en el verde azulado de Mobility, `#007c80` (variable `--chart-1`).

El verde anterior está en el historial del repo: el cambio al azul es uno solo y se puede deshacer.
