# Mi cole · web de clase

La web del cole con todos los cursos de Primaria, sus asignaturas y los materiales.
Cualquiera puede verla; solo el profe puede cambiarla.

- **La web:** https://elcolemola.github.io/
- **Para hacer cambios:** botón **🔐 Soy el profe** (arriba a la derecha) → tu contraseña.
  Entra en una asignatura y arrastra los archivos al recuadro «Sube materiales». En cada material tienes ✏️ Cambiar y 🗑️ Borrar.

## Cómo funciona

- Es una página (`index.html`, `cole.js`, `nube.js`, `cole.css`) publicada con **GitHub Pages**.
- Cursos, asignaturas, colores e iconos: `cole.json`. La lista de materiales: `materiales.json`. Los archivos: `archivos/`.
- Cada cambio desde la web se guarda directamente en este repositorio (una versión por cambio; se pueden recuperar en el historial).
  GitHub tarda 1–2 minutos en mostrarlo.
- Desde el Mac también se puede subir: archivos en `Colegios/Publicar/contenido/<curso>/<asignatura>/` y doble clic en
  `Publicar/Subir web.command`. Solo añade o actualiza; no borra lo que hayas cambiado en la web.

## La contraseña del profe

- **La primera vez** (o si la olvidas) la web pide una **llave de GitHub** y después eliges tu contraseña.
  La llave se guarda en `llave.json` **cifrada con tu contraseña** (PBKDF2 + AES-GCM): sin la contraseña no sirve para nada.
- Para cambiarla: entra y pulsa **🔑 Contraseña**.
- La llave es una *fine-grained personal access token* con acceso solo al repositorio `elcolemola.github.io` de la organización **elcolemola**,
  **Contents: Read and write** y **Pages: Read-only**. Si caduca, la web pide una nueva y vuelves a poner tu contraseña.

## A tener en cuenta

- **Todo es público:** la web y este repositorio los puede ver cualquiera. No subas exámenes, soluciones ni datos de alumnos.
  Lo que empieza por `_` o `.` no se sube nunca.
- Límites: archivos de hasta 25 MB (los vídeos grandes, mejor en YouTube) y 1 GB en total.
