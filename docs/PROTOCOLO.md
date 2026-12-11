# Protocolo Bluetooth de la pantalla BK-Light ACT1033 (64x16)

Fuentes (MIT): [ACT1033_LED](https://github.com/WowkDigital/ACT1033_LED) (docs/PROTOCOL.md),
[ha-bk-light-panel](https://github.com/gatekeeper8/ha-bk-light-panel) (protocol.py, probado con un ACT1033 real),
[Bk-Light-AppBypass](https://github.com/Pupariaa/Bk-Light-AppBypass) (NATIVE_TEXT_SCROLL_PROTOCOL.md).

## Dispositivo
- Nombre BLE: `LED_BLE_xxxxxxxx`. Solo acepta **una** conexión: cerrar la app oficial antes.
- Servicio `0xFA00`
  - Escritura: `0000fa02-0000-1000-8000-00805f9b34fb` (write / write without response)
  - Avisos: `0000fa03-0000-1000-8000-00805f9b34fb` (notify). La suscripción (CCCD) debe hacerse **con respuesta** o la pantalla no avisa.
- También expone `0xAE00` (ae01/ae02), no se usa.
- MTU 512: escribir en trozos de 509 bytes (write without response), ~10 ms entre trozos. Si falla, bajar a 182 o 20.
- Nota de la app: en Android, el plugin responde «Characteristic not found» cuando se escribe con el enlace ya caído.

## Saludo (una vez por conexión)
1. Enviar `08 00 01 80 HH MM SS 00` (hora actual; también vale `0E 06 32 00`).
   Responde `0B 00 01 80 83 ...` (`0B` = 64x16; `0C` = 32x32).
2. Enviar `04 00 05 80` → responde `08 00 05 80 0E 02 07 04` (algunas versiones no responden: seguir).

## Cabecera de datos (15 bytes + datos)
| bytes | contenido |
|---|---|
| 0-1 | longitud del paquete = len(datos)+15 (LE) |
| 2 | tipo: `0x02` PNG, `0x03` GIF, `0x00` texto nativo |
| 3 | `0x00` |
| 4 | `0x00` primer segmento / único, `0x02` segmentos siguientes |
| 5-8 | longitud del archivo COMPLETO (LE) |
| 9-12 | CRC32 del archivo COMPLETO (LE) |
| 13 | `0x00` |
| 14 | `0x65` (obligatorio; otro valor = imagen congelada o blanca) |
| 15- | datos |

## GIF (animación guardada en la pantalla, sigue sin móvil)
- Segmentos de 4096 bytes, cada uno con su cabecera (longitud del segmento en 0-1; total y CRC del archivo entero en 5-12).
- Respuestas: `05 00 03 00 01` = segmento recibido; `05 00 03 00 03` = GIF completo. Esperar respuesta tras cada segmento (hasta 2 s).
- Un GIF nuevo sustituye al anterior; tarda ~2 s en cambiar.
- Nunca enviar dos veces un archivo idéntico (estropea la animación): añadir 4 bytes aleatorios tras el `0x3B` final.
- Formato: 64x16, una paleta global de 16 colores, sin paletas locales (si no, se congela en el primer cuadro). Tiempos por cuadro de 10 ms a 1 s o más. Cuadros completos o recortados, ambos valen.
- Probado hasta ~424 KB. Un paquete sin segmentar >12 KB borra la animación.

## PNG (imagen en directo, no se guarda: visualizador, marcador)
- Tipo `0x02`, un solo paquete. Respuesta `05 00 02 00 03`.
- Probado: PNG RGB 8 bits y PNG indexado de 1 bit, con deflate «stored». ~3-11 imágenes/s según tamaño e intervalo de conexión (prioridad alta ayuda).
- Tras un streaming puede quedarse el indicador azul de carga: se arregla enviando un GIF.

## Otros comandos (responden `05 00 <cmd> 80 01`)
- Brillo: `05 00 04 80 NN` (0-100).
- Lista de reproducción de huecos guardados: `LL LL 08 80 NN NN h1 h2 ...`.
- Guardar GIF en un hueco (según ha-bk-light-panel): byte 13 = `0x02`, byte 14 = hueco (1-99); `0x65` = imagen en directo.
- No enviar `05 00 00 01 00` periódicamente: hace que se vean un momento las animaciones de la app oficial.

## Texto nativo (opcional)
Saludo, `05 00 12 80 07`, `07 00 08 80 01 00 CH`, y luego un paquete tipo `00 01` con el registro de texto
(longitud, 00, 01 01, efecto 0 fijo/1 izq/2 der/5 parpadeo/6 respiración/7 nieve/8 láser, 50 00, colores, glifos).
Detalle en NATIVE_TEXT_SCROLL_PROTOCOL.md de Bk-Light-AppBypass.

## Pendiente de confirmar
- Imágenes PNG por segundo reales en directo.
- GIF con cuadros de 10 s (reloj) y miles de cuadros.
- Límite real de tamaño de un GIF guardado.
