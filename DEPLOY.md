# Guía de publicación con HTTPS (Netlify y Vercel)

> **Importante:** Android (Chrome) e iOS (Safari) **bloquean el GPS y la instalación PWA** si la página se abre desde `http://` normal o con doble clic (`file://`). Publicarla en Netlify o Vercel te da **HTTPS automático y gratuito** en menos de 2 minutos.

---

## Opción 1: Netlify (la más rápida, sin consola)

### Método A — Arrastrar y soltar (Netlify Drop)
1. Entra a [https://app.netlify.com/drop](https://app.netlify.com/drop) e inicia sesión gratis.
2. Arrastra la carpeta completa `pwa-levantamiento-gps` dentro del recuadro del navegador.
3. En unos segundos recibirás una URL segura `https://nombre-aleatorio.netlify.app`.
4. (Opcional) En **Site configuration → Change site name** puedes cambiar el subdominio, por ejemplo: `https://campogps-implan.netlify.app`.

### Método B — Conectada a GitHub (actualizaciones automáticas)
1. Sube esta carpeta a un repositorio en GitHub:
   ```bash
   git init
   git add .
   git commit -m "Primera version PWA CampoGPS"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/campo-gps.git
   git push -u origin main
   ```
2. En Netlify, pulsa **Add new site → Import an existing project → GitHub** y selecciona el repositorio.
3. Deja vacíos *Build command* y *Publish directory* (es un sitio estático; usa `.`).
4. Pulsa **Deploy site**. Cada `git push` actualizará la app automáticamente.

---

## Opción 2: Vercel

### Método A — Desde GitHub
1. Entra a [https://vercel.com](https://vercel.com) e inicia sesión con GitHub.
2. Pulsa **Add New… → Project** y elige tu repositorio `campo-gps`.
3. En **Framework Preset**, selecciona **Other**.
4. Pulsa **Deploy**. Obtendrás una URL `https://campo-gps.vercel.app`.

### Método B — Desde la terminal (CLI)
Dentro de la carpeta `pwa-levantamiento-gps`:
```bash
npx vercel --prod
```
Sigue las indicaciones en pantalla para confirmar el despliegue.

---

## Cómo instalarla en el celular para trabajo en campo

### En Android (Chrome / Edge)
1. Abre la URL `https://...` en el teléfono.
2. Pulsa el botón **Instalar** de la esquina superior derecha (o menú `⋮` → *Instalar aplicación*).
3. Acepta y abre **CampoGPS** desde el ícono en tu pantalla de inicio.

### En iPhone / iPad (Safari)
1. Abre la URL `https://...` en **Safari** (no en Chrome para instalar).
2. Toca el botón **Compartir** (cuadro con flecha hacia arriba).
3. Elige **Añadir a pantalla de inicio** → **Añadir**.

---

## Recomendaciones antes de salir a campo sin señal
1. Abre la app **una vez con Wi-Fi o datos** para que el Service Worker guarde en caché el código y la librería de mapas.
2. Desplázate por la zona de trabajo en el mapa (nivel de zoom cercano) para que las teselas queden cacheadas offline (hasta 300 teselas).
3. Al volver a la oficina, abre **Puntos → Exportar GeoJSON** (para QGIS/ArcGIS) o **Exportar CSV** (para Excel).
