# Mi cole · web de clase

La web del cole con todos los cursos de Primaria, sus asignaturas y los materiales.
Cualquiera puede verla; solo el profe puede cambiarla.

- **La web:** https://elcolemola.github.io/
- **Para hacer cambios:** botón **🔐 Soy el profe** (arriba a la derecha) → tu contraseña.
  Entra en una asignatura y arrastra los archivos al recuadro «Sube materiales». En cada material tienes ✏️ Cambiar y 🗑️ Borrar.

## Qué tiene

**Para alumnos y familias**
- Visor: los PDF, fotos, vídeos, audios, juegos, presentaciones y vídeos de YouTube se abren dentro de la web, con ◀ ▶ para pasar
  al siguiente, descargar, abrir aparte y pantalla completa (para proyectar en clase).
- ⭐ Favoritos y «lo que has abierto hace poco» (se guardan en cada dispositivo).
- Buscador en la portada (con filtro por curso) y dentro de cada asignatura (por tipo y orden).
- 🔗 Compartir con enlace y **código QR** de cualquier material, curso o asignatura.
- Etiqueta «¡Nuevo!» para lo subido en las 2 últimas semanas.
- 🌙 Modo noche, 🔠 letra grande y 📲 instalar como app en tablets y móviles (sigue viendo lo ya abierto sin conexión).

**Para el profe** (modo profe)
- Subir archivos, carpetas y juegos; añadir enlaces y vídeos de YouTube.
- ✏️ Cambiar, 📌 Destacar, 🔄 Nueva versión y 🗑️ Borrar (con ↩️ Deshacer).
- 📌 Tablón de avisos (para todo el cole o para un curso, con fecha de caducidad).
- ⚙️ Ajustes: nombre de la web, asignaturas (añadir, cambiar, ordenar, quitar), colores de los cursos y resumen.


## Exámenes e información

- **📅 Exámenes** (`examenes.json`): cualquier profe apunta fechas de examen; cada uno cambia o quita los suyos y el profe principal, todos. Salen en la portada, en el curso y en la asignatura con cuenta atrás, y desaparecen solos al pasar la fecha. Las familias pueden pulsar 📅 para añadirlos a su calendario (con aviso el día antes).
- **ℹ️ Información** (`info.json`): apartados fijos (horario, contacto, material…) para todo el cole o para un curso. Solo el profe principal los cambia.

## Varios profes

- **Profe principal (👑):** lo controla todo: subir, cambiar y borrar cualquier cosa, avisos, Ajustes y la lista de profes.
- **Otros profes:** entran eligiendo su nombre y su contraseña. Suben materiales y enlaces y solo pueden cambiar o borrar lo suyo.
- **Revisión:** si está activada (⚙️ Ajustes → Profes), lo que suben los demás queda «⏳ Por revisar» y solo se publica cuando el profe principal pulsa ✅ Aprobar.
- **Cada profe tiene su propia llave de GitHub**, guardada cifrada con su contraseña en `llave.json`. Para quitar a un profe: 🚫 Quitar en Ajustes y borrar su llave en GitHub (Settings → Personal access tokens).
- En Ajustes → Últimos cambios se ve quién ha hecho cada cambio.

## Cómo funciona

- Es una página (`index.html`, `cole.js`, `nube.js`, `cole.css`) publicada con **GitHub Pages**.
- Cursos, asignaturas, colores e iconos: `cole.json`. Materiales: `materiales.json`. Avisos: `avisos.json`. Los archivos: `archivos/`.
- `qr.js` hace los códigos QR; `sw.js` y `manifest.webmanifest` permiten instalarla como app.
- Cada cambio desde la web se guarda directamente en este repositorio (una versión por cambio; se pueden recuperar en el historial).
  GitHub tarda 1–2 minutos en mostrarlo.
- Desde el Mac también se puede subir: archivos en `Colegios/Publicar/contenido/<curso>/<asignatura>/` y doble clic en
  `Publicar/Subir web.command`. Solo añade o actualiza; no borra lo que hayas cambiado en la web.

## La contraseña del profe

- **La primera vez** (o si la olvidas) la web pide una **llave de GitHub** y después eliges tu contraseña.
  La llave se guarda en `llave.json` **cifrada con tu contraseña** (PBKDF2 + AES-GCM): sin la contraseña no sirve para nada.
- Para cambiarla: entra y pulsa **🔑 Contraseña**.
- La llave es una *fine-grained personal access token* con acceso solo al repositorio `elcolemola.github.io` de la organización **elcolemola**,
  **Contents: Read and write** (y, si quieres que la web avise cuando ya está publicado, **Pages: Read-only**). Si caduca, la web pide una nueva y vuelves a poner tu contraseña.

## A tener en cuenta

- **Todo es público:** la web y este repositorio los puede ver cualquiera. No subas exámenes, soluciones ni datos de alumnos.
  Lo que empieza por `_` o `.` no se sube nunca.
- Límites: archivos de hasta 25 MB (los vídeos grandes, mejor en YouTube) y 1 GB en total.
