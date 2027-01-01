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

- 🏘️ **Retos de Navidad de 5.º** (`#/retos`, `retos.js`): un pueblo con ocho casas, una por tema dado, y un reto final. Dan diez pegatinas de la
  libreta (`RETOS_NAV` en `libreta.js`). Las preguntas están en `RN_BANCO`: para añadir una, se copia una línea del mismo tipo. Al superar los nueve sale
  la gran fiesta (`rnFiesta`) con diploma. Los dibujos están en `figuras/retos/`. Cada reto terminado da un
  sobre sorpresa (`elegirSobre`, `rnPack`) con pegatinas de `CROMOS`, en `figuras/cromos/`.

**Para el profe** (modo profe)
- Subir archivos, carpetas y juegos; añadir enlaces y vídeos de YouTube.
- ✏️ Cambiar, 📌 Destacar, 🔄 Nueva versión y 🗑️ Borrar (con ↩️ Deshacer).
- 📌 Tablón de avisos (para todo el cole o para un curso, con fecha de caducidad).
- ⚙️ Ajustes: nombre de la web, asignaturas (añadir, cambiar, ordenar, quitar), colores de los cursos y resumen.


## Exámenes e información

- **📅 Exámenes** (`examenes.json`): cualquier profe apunta fechas de examen; cada uno cambia o quita los suyos y el profe principal, todos. Salen en la portada, en el curso y en la asignatura con cuenta atrás, y desaparecen solos al pasar la fecha. Las familias pueden pulsar 📅 para añadirlos a su calendario (con aviso el día antes).
- **ℹ️ Información** (`info.json`): apartados fijos (horario, contacto, material…) para todo el cole o para un curso. Solo el profe principal los cambia.

## Sala de profes y pizarra (solo profes)

- **🗄️ Sala de profes** (`#/sala`): documentos privados de los profes. **No se guardan en esta web** (que es pública), sino en el repositorio **privado** `elcolemola/sala-de-profes`. Solo pueden verlos quienes tienen una llave con acceso a ese repositorio.
  - Guardar archivos (también los que empiezan por «_»: exámenes, soluciones…), notas de texto, carpetas y una nota para los demás profes.
  - Abrir, descargar, editar las notas, cambiar el nombre, subir una versión nueva (la anterior queda en el historial) y borrar con «Deshacer».
  - **🌐 Publicar**: pone una copia en la web, en el curso y asignatura que elijas (con revisión del profe principal si está activada). Los archivos que empiezan por «_» no se pueden publicar.
  - Cada profe cambia lo suyo; el profe principal, todo.
- **🖍️ Pizarra** (`#/pizarra`): tiza, subrayador, borrador, líneas, flechas, rectángulos, círculos y texto; colores, grosores, fondos (verde, negra, blanca, cuadros, rayas, puntos, milimetrado, pauta de caligrafía, pentagrama, recta numérica, reloj) y una imagen o foto de fondo, varias páginas, deshacer y pantalla completa. Funciona con ratón, dedo o lápiz (con presión y sin que pinte la palma). Se puede descargar como imagen y **💾 guardar en la sala** para seguir otro día. Si se cierra sin guardar, al volver ofrece recuperarla.
- **Para que funcione**, cada llave (la del profe principal y la de cada profe) debe incluir los dos repositorios, `elcolemola.github.io` y `sala-de-profes`, con *Contents: Read and write*. Se cambia en GitHub → Settings → Personal access tokens → la llave → Edit → Repository access.

## 🧰 Zona del profe (solo profes)

Se entra con el botón **🧰 Zona del profe** (`#/profe`). La portada enseña «Hoy»: tus clases, lo del tablón y tus reservas del día. Todo lo que se guarda va a la sala privada (`sala-de-profes`), nunca a esta web.

- **✳️ Crear con Claude** (`#/claude`, y una caja en la zona de subida de cada asignatura): el profe elige una de **sus materias**, escribe qué quiere y «Abrir Claude» abre claude.ai con el curso y el área ya puestos. Lo que da Claude se descarga y se arrastra a la zona de subida, o se pega su texto y se convierte en una página lista para imprimir. Claude no escribe en la web: se sube con la firma del profe y solo donde tiene permiso (el robot vigilante lo comprueba).
- **🗓️ Mi agenda** (`#/agenda`): horario fijo de cada profe y qué das en cada clase cada semana, con notas, copiar la semana anterior e imprimir. **Se guarda solo en el dispositivo del profe** (es personal); la copia de seguridad cifrada del cuaderno la incluye. Si un profe la tenía en la sala, al abrirla se copia a su dispositivo y se le ofrece borrarla de la web. Todo lo demás (programaciones, rúbricas, preguntas, actividades, plantillas, tablón, reservas, documentos y pizarras) sigue en la sala como base común.
- **📘 Programaciones** (`#/programaciones`): situaciones de aprendizaje con el currículo oficial de Asturias (Decreto 57/2022, `curriculo-asturias.json`): competencias, criterios y saberes por ciclo, actividades, metodología, evaluación y atención a la diversidad. Imprimir, Word o guardar en la sala.
- **🧩 Banco de actividades** (`#/actividades`): actividades compartidas entre los profes, con buscador y «Copiar a lo mío».
- **🖨️ Generador de fichas** (`#/fichas`): cuentas, tablas, problemas, series, sopas de letras, crucigramas, caligrafía y completar palabras, con hoja de soluciones.
- **📝 Generador de exámenes** (`#/preguntas`): banco de preguntas (abierta, test, verdadero/falso, huecos, unir), versiones A y B y solucionario.
- **📏 Rúbricas y listas de cotejo** (`#/rubricas`): con los criterios del currículo y frases por nivel.
- **⏱️ Herramientas de clase** (`#/aula`): temporizador, cronómetro, semáforo de ruido (el micrófono no graba ni envía nada), ¿quién sale? sin repetir, grupos al azar y dados. **Las listas de alumnos se guardan solo en el dispositivo**, nunca en Internet.
- **📋 Tablón de profes** (`#/tablon-profes`): guardias, sustituciones, recordatorios, reuniones y mensajes, con respuestas.
- **🏫 Reservas** (`#/reservas`): aulas y materiales por horas, también semanales; avisa si alguien ya lo ha reservado.
- **📄 Plantillas** (`#/plantillas`): acta, convocatoria, comunicado, autorización de salida y solicitud, más plantillas propias con huecos `{{así}}`.

Las soluciones y solucionarios se guardan en la sala con «_» delante, así que nunca se pueden publicar.

## Varios profes

- **Profe principal (👑):** lo controla todo: subir, cambiar y borrar cualquier cosa, avisos, Ajustes y la lista de profes.
- **⬇️ Descargar:** cualquier profe puede descargar cualquier material de la web (botón ⬇️ en cada uno, o «Descargar todo en un .zip» en cada asignatura) y cualquier documento o pizarra de la sala (uno a uno o en un .zip, según el filtro o la carpeta). Las actividades del banco se pueden bajar en Word.
- **🛡️ Robot vigilante de la sala:** los cambios de la sala también van firmados por cada profe (prefijo `elcolemola-sala-v1`). `Publicar/guardian-sala.mjs` (copiado en `.github/workflows/guardian.yml` de la sala por `crear-guardian.mjs`) deshace cualquier cambio en lo de otro profe: documentos, pizarras, programaciones, rúbricas, preguntas, actividades, plantillas, tablón, reservas y agendas. El profe principal y el Mac pueden con todo.
- **Otros profes:** entran eligiendo su nombre y su contraseña. Suben materiales y enlaces, y ponen **📌 avisos y ℹ️ información** para los cursos en los que tienen alguna materia («Todo el cole» solo si tienen «Para todos» o todas las materias). Solo pueden cambiar o borrar lo suyo. No pueden tocar Ajustes, el diseño, los cursos ni las asignaturas: el robot vigilante deshace cualquier intento.
- **🎯 Materias de cada profe:** en ⚙️ Ajustes → Profes, el botón 🎯 Materias marca en qué cursos y asignaturas puede subir, cambiar, borrar, apuntar exámenes y publicar desde la sala cada profe. En el resto solo puede mirar. Se guarda en `cole.json` (`permisos`); un profe sin lista puede en todas. Al añadir un profe nuevo se piden sus materias. Es un límite de la web: la llave de GitHub de cada profe sigue pudiendo escribir en todo el repositorio.
- **✨ Asistente IA** (`ia.js`, en la Zona del profe): crea fichas, exámenes con solucionario, rúbricas, situaciones de aprendizaje, lecturas y adaptaciones con el currículo de Asturias, usando el plan **gratuito** de Google Gemini. Cada profe pone su propia clave gratuita, que se guarda solo en su dispositivo. También ayuda al profe (comunicados a familias, actas, convivencia, planificar, dudas de normativa), guarda lo que crea en Rúbricas, Programaciones o el Generador de exámenes, y tiene un botón ✨ flotante en todas las páginas para preguntarle, que conoce cómo funciona la web. En el cuaderno, redacta el comentario del boletín sin enviar el nombre del alumno.
- **📒 Cuaderno del profe** (`cuaderno.js`, en la Zona del profe): grupos con notas (número, iconos o letras, rúbricas, columnas calculadas y «no calificadas»), medias por categorías, deshacer, buscar, ordenar y filtrar, importar alumnos de Excel; asistencia; diario de clase como horario de colegio (días × horas, con ＋ en cada hueco) y recordatorios; resumen con estadísticas y comparación de alumnos; competencias (criterios del currículo de Asturias); fichas de alumno con foto y evolución; observaciones; varios planos (también para pasar lista); azar y grupos; informes para imprimir o PDF (boletines, notas, asistencia, diario, plano). **Todo se guarda solo en el dispositivo del profe** (son datos de alumnos), nunca en GitHub. Para no perderlo o cambiar de dispositivo: copia de seguridad en un archivo `.cuaderno` cifrado con contraseña.
- **🛡️ Robot vigilante en GitHub** (`.github/workflows/guardian.yml`): todas las llaves de GitHub son del mismo usuario, así que cada cambio lleva una **firma**: la de un profe (su clave de firma está cifrada con su contraseña en `llave.json`; la parte pública, en `pub`) o la del Mac (clave en `~/Library/Application Support/elcolemola/firma-mac.pem`, puesta por el hook `commit-msg`). Después de cada cambio, el robot comprueba la firma y que el profe solo haya tocado lo suyo y en sus materias (ni `cole.json`, ni el código, ni lo de otros, ni saltarse la revisión). Si no, **lo deshace al momento** y abre un aviso (issue). Los profes no pueden tocar el robot (sus llaves no tienen permiso para `.github/workflows`).
  - Al entrar por primera vez con contraseña, cada profe crea su firma (en Ajustes → Profes se ve «🔏 Firma lista»).
  - Lo que se cambie a mano en la web de GitHub no lleva firma y el robot lo deshace: cambia las cosas desde la web del cole o desde el Mac.
  - El robot se genera desde `Publicar/guardian.mjs` con `node Publicar/crear-guardian.mjs`. Si el profe principal olvida su contraseña: `Publicar/Reiniciar firma.command`, «Push origin» en GitHub Desktop y entrar con la llave.
- **🤖 Robot revisor** (`.github/workflows/revisor.yml`, se genera desde `Publicar/revisor.mjs` con `node Publicar/crear-guardian.mjs`): después de cada subida, y una vez al día, lee los materiales nuevos o cambiados y apunta en `revision.json` si son educativos. Lo que claramente no lo es deja de salir en la lista (🤖 Apartado) hasta que el profe principal pulse «✅ Es educativo» o lo borre en ⚙️ Ajustes; en las dudas se sigue viendo y solo se avisa. Lo del profe principal nunca se aparta. Lo lee una IA abierta (Gemma) que corre dentro de GitHub Actions, gratis y sin clave; antes de usarla tiene que aprobar un examen de ejemplo y, si no, quedan solo reglas para lo muy claro. Opcional: con el secreto `GEMINI_API_KEY` usa la IA de Google.
- **Revisión:** desactivada desde el 14-12-2026: lo que sube un profe en sus materias se publica al momento. Si se activa (⚙️ Ajustes → Profes), lo que suben los demás queda «⏳ Por revisar» y solo se publica cuando el profe principal pulsa ✅ Aprobar.
- **Cada profe tiene su propia llave de GitHub**, guardada cifrada con su contraseña en `llave.json`. Para quitar a un profe: 🚫 Quitar en Ajustes y borrar su llave en GitHub (Settings → Personal access tokens).
- En Ajustes → Últimos cambios se ve quién ha hecho cada cambio.

## Cómo funciona

- Es una página (`index.html`, `cole.js`, `nube.js`, `cole.css`) publicada con **GitHub Pages**.
- Cursos, asignaturas, colores e iconos: `cole.json`. Materiales: `materiales.json`. Avisos: `avisos.json`. Los archivos: `archivos/`.
- `qr.js` hace los códigos QR; `sw.js` y `manifest.webmanifest` permiten instalarla como app.
- **Decorado según la fecha** (`fiestas.js`): Navidad, Día de la Paz, Carnaval, Día del Libro, vuelta al cole, Día de Asturias, Halloween, amagüestu y las cuatro estaciones, con una «sorpresa del día». Cambia solo. En Navidad (`navidad.js`) hay además personajes, un árbol gigante con una luz por cada día de diciembre (se enciende a las 9:30, también con la web abierta), nieve que se acumula hasta que pasa una quitanieves (`?nieve=rapida` para verlo deprisa), Papá Noel el 25, fuegos artificiales el 31 y el 1, y los Reyes Magos el 6 de enero. Las figuras de `figuras/` salen para todos en Navidad (lista `NV_FIGURAS`). Para ver otro día: `?dia=2027-02-05` en la dirección. Se quita con «🎈 Quitar decoración», al pie.
- **Fiestas del curso** (`epocas.js`; fechas en `fiestas.js`): Día de la Paz, Año Nuevo chino, Antroxu, Niña en la Ciencia, Día de la Mujer, Güevos Pintos, Día del Libro, Lletres Asturianes, Medio Ambiente, fin de curso, vuelta al cole, Día de Asturias, Halloween, amagüestu, Infancia, Santa Cecilia y las estaciones. Cada una tiene colores, una tira dibujada y una escena a pantalla completa que sale sola una vez (en las estaciones, solo al pulsarla). Las fechas del Año Nuevo chino están puestas hasta 2035.
- **🎄 Navidad y fiestas** (`#/fiestas`, solo profes): desde el 8 de enero los alumnos dejan de ver los retos, el buzón y los materiales que llevan «Navidad», «villancico», «belén», «Reyes Magos» o «Papá Noel» en el título o la carpeta; los profes lo tienen todo aquí, y pueden ensayar cualquier fiesta. Vuelve solo el 1 de diciembre.
- **🖼️ Mis dibujos** (al pie): reparte por la página figuras del propio dispositivo (les quita el fondo liso; las cuatro con ⭐ van junto al título), como la pantalla de clase. No se publican.
- **Guardado de los juegos** (`almacen.js`): los juegos se abren aislados y el navegador no les deja usar `localStorage`. Al subirlos (desde la web o el Mac) se les añade `almacen.js`, que guarda el progreso en ese dispositivo y por separado para cada juego.
- Las herramientas del profe (`sala.js`, `profe.js`, `cuaderno.js`, `ia.js`…) solo se descargan al entrar como profe (`cargarZona` en `cole.js`).
- La web recuerda el último curso abierto y entra directamente en él; «🔀 Otro curso» y «🎒 Mi cole» llevan a la portada.
- Cada cambio desde la web se guarda directamente en este repositorio (una versión por cambio; se pueden recuperar en el historial).
  GitHub tarda 1–2 minutos en mostrarlo.
- Desde el Mac también se puede subir: archivos en `Colegios/Publicar/contenido/<curso>/<asignatura>/` y doble clic en
  `Publicar/Subir web.command`. Solo añade o actualiza; no borra lo que hayas cambiado en la web.

## La contraseña del profe

- **La primera vez** (o si la olvidas) la web pide una **llave de GitHub** y después eliges tu contraseña.
  La llave se guarda en `llave.json` **cifrada con tu contraseña** (PBKDF2 + AES-GCM): sin la contraseña no sirve para nada.
- Para cambiarla: entra y pulsa **🔑 Contraseña**.
- Tras **una hora sin tocar nada** la web pide otra vez la contraseña y se sigue donde se estaba. No cuenta mientras se proyecta algo.
  «Recordarme» dura 7 días y es solo para el dispositivo propio.
- La llave es una *fine-grained personal access token* con acceso solo al repositorio `elcolemola.github.io` de la organización **elcolemola**,
  **Contents: Read and write** (y, si quieres que la web avise cuando ya está publicado, **Pages: Read-only**). Si caduca, la web pide una nueva al entrar y la contraseña sigue siendo la misma.
- El profe principal puede cambiar la llave de cualquiera en Ajustes, con **🔑 Cambiar llave**, sin saber ni cambiar su contraseña.

## A tener en cuenta

- **Todo es público:** la web y este repositorio los puede ver cualquiera. No subas exámenes, soluciones ni datos de alumnos.
  Lo que empieza por `_` o `.` no se sube nunca.
- Límites: archivos de hasta 25 MB (los vídeos grandes, mejor en YouTube) y 1 GB en total.

**Al cambiar el código:** subir el número `?v=` de `index.html` y el de `CACHE` en `sw.js` (el mismo). Así el navegador no mezcla archivos viejos y nuevos.
