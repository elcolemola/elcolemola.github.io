# Webs de la clase

Una app para publicar webs de clase en Internet, como Netlify pero tuya.
Cualquiera puede verlas desde cualquier sitio. Solo el profe puede crear, cambiar o borrar.

- **Las webs:** https://pablindiazrodriguez-sudo.github.io/webs-de-clase/
- **Panel del profe:** la misma dirección → botón **«Soy el profe»** → pega tu llave de GitHub.

## Cómo funciona

- La app es una página web (`index.html`, `app.js`, `gh.js`, `styles.css`) publicada con **GitHub Pages**.
- Cada web se guarda en `s/<nombre-de-la-web>/` y la lista de webs en `webs.json`.
- Al publicar, la app guarda los archivos directamente en este repositorio con la API de GitHub.
  Cada cambio es una versión: en la pestaña **Versiones** puedes volver a cualquiera.
- GitHub Pages tarda entre medio minuto y dos minutos en mostrar cada cambio.

## Tu contraseña de profe

Para cambiar algo entras con **tu propia contraseña** (botón «Soy el profe» en `…/webs-de-clase/webs/`).

- **La primera vez** (o si la olvidas) la app te pide una **llave de GitHub** y después eliges la contraseña.
  La llave se guarda en `llave.json` **cifrada con tu contraseña** (PBKDF2 + AES-GCM, en el navegador):
  sin la contraseña no sirve para nada. Usa una contraseña larga (mínimo 10 caracteres; mejor una frase).
- Para cambiarla: entra y pulsa 🔑.
- La llave de GitHub es una *fine-grained personal access token* con acceso solo a `webs-de-clase`,
  **Contents: Read and write** y **Pages: Read-only**. Si caduca, la app te pide una nueva y vuelves a poner tu contraseña.

## A tener en cuenta

- **Todo es público:** el repositorio y las webs los puede ver cualquiera. No subas exámenes, soluciones ni datos personales.
- Límites de GitHub Pages: 1 GB en total, archivos de hasta 25 MB en esta app, uso no comercial.
- Dentro de una web, escribe los enlaces sin barra inicial (`planetas.html`, no `/planetas.html`).
- Las direcciones sin `.html` funcionan (`…/planetas` abre `planetas.html`). Un `404.html` dentro de una web se usa como su página de error.
