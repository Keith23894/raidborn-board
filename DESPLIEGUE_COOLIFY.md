# Despliegue en Coolify — Raidborn Board (PixelForge Board)

Stack listo para desplegar en Coolify siguiendo el mismo estándar de producción (Docker Compose + Traefik + volumen persistente + red `coolify`), **sin base de datos externa requerida**.

## Arquitectura

```
Internet → Coolify (Traefik + Let's Encrypt) → app:3000
                                                └── node:24-bookworm-slim (Express + WebSockets /ws + frontend estático)
Volumen Docker `raidborn-board-data` ← /data (salas JSON, historial de bugs solucionados, imágenes y modelos .glb)
```

## Configuración en Coolify (3 minutos)

1. Crear nueva **Application → Public Repository**:
   - **Repository:** `https://github.com/Keith23894/raidborn-board`
   - **Branch:** `main`
   - **Build Pack:** **Docker Compose**
   - **Base Directory:** `/`
   - **Docker Compose Location:** `/docker-compose.yml`
2. **Network destination:** `coolify` (ya declarada como externa en `docker-compose.yml`).
3. **Dominio:** Lo gestiona Coolify automáticamente con `SERVICE_FQDN_APP_3000` (HTTPS + WSS automático para WebSockets en puerto interno `3000`).
4. **Variables de entorno obligatorias:** Ninguna (todo viene configurado en `docker-compose.yml`).
   - *Opcional:* si en algún momento quisieran usar Supabase en vez del servidor propio, pueden agregar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. Clic en **Deploy**.

## Persistencia

| Volumen | Ruta en contenedor | Contenido |
| --- | --- | --- |
| `raidborn-board-data` | `/data` | Salas (`/data/rooms/*.json`), bugs solucionados y archivos subidos (`/data/uploads/*`). |

Sobrevive a todos los redeploys. Solo se pierde si se borra manualmente el volumen en Coolify.

## Verificación post-deploy

- Salud: `GET https://<tu-dominio>/api/health` → debe devolver `{"ok":true,"mode":"server","storage":"disk","realtime":"ws"}`.
- Al abrir la web, la pantalla de inicio mostrará en verde: **`SERVIDOR PROPIO CONECTADO (SYNC EN VIVO)`**.
- Ambos desarrolladores entran con el mismo **Código de Sala** y **Clave Secreta**.
