# PIXELFORGE BOARD — Tablero Retro Colaborativo para Raidborn

Tablero virtual ambientado en **Pixel Art Retro**, personalizado para el flujo de diseño y QA de **Raidborn** entre 2 desarrolladores, con **servidor propio (Node.js + WebSockets + almacenamiento en disco)** listo para desplegar en **Coolify** sin cuentas externas.

## Qué incluye
1. **Pizarrón Interconectado + Panel `+ ADD CARD` + Tarjetita "Hazte estas preguntas"**
   - Apartados: **Escenario**, **Historia / Lore**, **Personaje / NPC** (*¿Por qué está ahí?*, *¿Qué hace?*, *Historia*), **Jefe / Mecánica**, **Bug / Reporte** y **Error de Diseño**.
   - Pega capturas directo con **`Ctrl+V`** o sube imágenes.
   - Botones rápidos **`+Historia`**, **`+NPC`** y **`+Escenario`** para ramificar ideas conectadas, más flechas con **etiqueta editable**.
2. **Registro de Bugs y Errores de Diseño (`BUGS / DISEÑO`)**
   - Reporta bugs o errores de diseño con captura y guarda en base de datos el mensaje exacto de **cómo se arregló** al marcarlo solucionado, listo para copiar a la IA.
3. **Exportador para IA (`EXPORTAR IA`)**
   - Modos: **GDD / Escenarios**, **Historia y NPCs**, **Bugs & QA (BD)**, **JSON Raidborn (`content/*.json`)** y **Programar**.
4. **Galería Compartida + Armador 2D Pixel-Art + Visor 3D Retro / HD-2D**
   - Sube sprites, capturas y modelos `.glb/.gltf` (se guardan en `/data/uploads`), arma pantallas 2D por capas y previsualiza escenarios 3D con filtro pixel-art.

---

## Desplegar en Coolify (3 pasos — sin Supabase)
1. En **Coolify**, crea un nuevo recurso apuntando a este repositorio con **Build Pack: Dockerfile**.
2. En **Ports Exposes**, pon **`3000`** y asigna tu dominio (ej. `https://board.tudominio.com`).
3. En **Storages → Persistent Storage**, agrega un volumen montado en:
   - **Destination Path:** `/data`
   *(Esto asegura que todas las salas, bugs solucionados, imágenes y modelos `.glb` se conserven al 100% entre redeploys).*
4. Haz clic en **Deploy**. Cuando abra el link, ambos entran con el mismo **Código de Sala** y **Clave Secreta**, ¡y todo se guarda y sincroniza en tiempo real por WebSockets!

---

## Arrancar en local (con servidor real + WebSockets)
```bash
npm install
npm run build
npm start
```
Luego abre `http://localhost:3000`.
*(O en desarrollo: `npm run server` en una terminal y `npm run dev` en otra).*
