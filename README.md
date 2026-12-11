# Pantalla LED

App Android para la pantalla flexible **B.K.Licht ACT1033** (64×16 píxeles, Bluetooth `LED_BLE_…`, vendida en Action). Sustituye a la app oficial.

## Funciones
- **Reloj**: grande, con fecha o con segundos. Se guarda en la pantalla para 1–12 h.
- **Pomodoro**: estudio/descanso con tomate y taza, ciclos y descanso largo.
- **Temporizador**: cuenta atrás, «hasta las HH:MM» y cronómetro (hasta 2 h).
- **El tiempo**: iconos animados, temperatura, máx/mín, próximas horas y mañana (Open-Meteo).
- **Música**: visualizador en directo con 5 estilos y 5 paletas. En la app lee lo que suena en el móvil; en el navegador, el micrófono.
- **Texto**: desplazar, fijo, parpadeo o escribir; arcoíris, degradado, iconos, tildes y ñ.
- **Dibujar**: editor de píxeles con animación por cuadros y dibujos guardados.
- **Imagen / GIF**: cualquier foto o GIF animado, ajustado a 64×16.
- **Marcador**: dos equipos con colores, en directo.
- **Ajustes**: brillo de la pantalla, giro 180°, color de la app.

## Instalar
Cada vez que se sube un cambio a `main`, GitHub compila el APK solo (pestaña *Actions*) y lo publica en *Releases* como `PantallaLED.apk`.

## Desarrollo
```
npm ci
npm run sync        # empaqueta src/ en www/app.js y copia a android/
```
`src/panel.js` es el protocolo Bluetooth, `src/escenas.js` los dibujos, `src/app.js` la interfaz y
`android/app/src/main/java/.../AudioVizPlugin.java` el lector de audio del móvil.

## Créditos
Protocolo y fuente basados en proyectos MIT: [ACT1033_LED](https://github.com/WowkDigital/ACT1033_LED),
[ha-bk-light-panel](https://github.com/gatekeeper8/ha-bk-light-panel) y [Bk-Light-AppBypass](https://github.com/Pupariaa/Bk-Light-AppBypass).
