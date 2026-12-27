# Desarrollo y pruebas de ShadowClick

Clona el repositorio con `git clone https://github.com/0vas/shadowclick.git` y entra en la carpeta `shadowclick`. La rama `main` contiene la app, las guías y la página de invitación.

Usa Node.js 22.12 o posterior, npm y Go 1.26.12 o posterior. El módulo del servidor selecciona Go 1.27.5 con GOTOOLCHAIN=auto. El proceso de compilación descarga cloudflared 2026.12.0 y comprueba su SHA-256. El instalador incluye el servidor y el conector. Los usuarios finales no necesitan instalar Go.

```sh
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npm run test:e2e
npm run package
```

- Las pruebas de Electron requieren una sesión gráfica y TCP 7443 libre. La prueba de sala usa un anfitrión y nueve clientes locales en dos procesos. La prueba de selección simula la lista de ventanas y permisos. El portapapeles se sustituye en la prueba para conservar su contenido.
- Instala Chromium con `npx playwright install chromium` y ejecuta `npm run test:e2e`. Puedes indicar otro ejecutable con `CHROME_TEST` para las pruebas de las guías. El selector normal solo ofrece Aplicación y Pantalla. La opción de arranque `--shadowclick-test-deck` proporciona una ventana interna de prueba para verificar clics sin capturar ventanas personales.
- Para comprobar el instalador abre dos instancias aisladas con `node scripts/smoke.cjs "/ruta/al/ejecutable"`. El script verifica rechazo de una contraseña errónea, admisión con contraseña válida, avance, pausa y cierre usando la presentación integrada. El modo predeterminado de este script es local. Con `TEST_TUNNEL=1` abre un túnel temporal real.
- Prueba opcional en macOS con Brave instalado y ambos permisos otorgados a la app compilada. Ejecuta `node scripts/smoke-brave.cjs "/ruta/ShadowClick.app"` solo si puedes dejar el equipo libre. Mueve el puntero y prueba clics reales en una presentación ficticia con dos perfiles independientes de ShadowClick. Verifica los contadores, el bloqueo de una segunda ventana de Brave y la recuperación al regresar. Con `TEST_TUNNEL=1` usa el túnel de Internet. Con `GUEST_APP` puedes elegir otra versión para el invitado. Con `TEST_FULLSCREEN=1` comprueba la selección desde otro espacio y dos avances en pantalla completa.
- Antes de distribuir, prueba una presentación externa con permisos reales en cada plataforma y verifica la conexión entre redes diferentes. Los instaladores de desarrollo se guardan en `release/`.

## Firma local en macOS

Si configuraste la identidad local de ShadowClick, `npm run package` vuelve a firmar el paquete con ella. La clave privada reside en un llavero separado fuera del proyecto y la contraseña se recupera del llavero de inicio de sesión. Conserva ambos para las próximas compilaciones. Cuando falta el directorio de firma local se mantiene la firma ad hoc para desarrollo, que puede requerir otra autorización al actualizar. La distribución pública para macOS requiere preparar una firma Developer ID y la notarización de Apple.

Para generar también un ZIP de pruebas con la firma ad hoc de Electron antes de aplicar la identidad local, ejecuta `SHADOWCLICK_MAC_TEST_ZIP=1 npm run package` en macOS. El ZIP y el DMG de desarrollo carecen de notarización y macOS puede bloquearlos en otra Mac.

Para verificar dos compilaciones firmadas localmente ejecuta `node scripts/check-mac-signature.cjs "/ruta/previa/ShadowClick.app" "/ruta/nueva/ShadowClick.app"`. La prueba verifica la firma y la compatibilidad de los requisitos de identidad en ambos sentidos. La autorización de cada permiso corresponde al usuario en macOS.

## Actualizar ShadowClick desde Preferencias

La actualización completa se incorpora a partir de la versión 1.0.3. Para pasar desde la 1.0.0, 1.0.1 o 1.0.2, instala una vez el paquete de tu sistema. Para las versiones siguientes, termina la sala, abre **Preferencias → Buscar actualizaciones** y pulsa **Actualizar y reiniciar**. Puedes cancelar durante la descarga. Si la descarga falla o se inicia una sala, la app permanece abierta.

El trabajo `metadata` firma en `ShadowClick-ui.json` la interfaz y los tamaños y resúmenes SHA-512 de los tres paquetes probados. El proceso principal construye la URL para su plataforma y versión en GitHub Releases. `electron-updater` comprueba el archivo antes de instalar. En macOS se usa el ZIP generado después de notarizar la app. El DMG sigue disponible para instalar por primera vez. Windows usa NSIS y Linux necesita ejecutar la AppImage.

Para publicar solo la interfaz, establece `uiOnlyVersion` en la versión exacta de `package.json` y conserva `publishedVersion` en la última versión con instaladores. La etiqueta correspondiente ejecuta el trabajo `ui`, que firma únicamente `ShadowClick-ui.json`. Antes de publicar ese archivo manualmente en GitHub Releases, verifica la firma y el flujo de actualización con la última versión instalada. Cuando la versión deje de coincidir con `uiOnlyVersion`, vuelven a exigirse todos los instaladores firmados según su plataforma.

Para una publicación que solo contenga la interfaz firmada y sea compatible, **Actualizar a …** recarga la misma ventana. Si React no confirma el arranque en 12 segundos, se recupera la interfaz anterior.

Los instaladores incorporan la clave pública Ed25519 de `desktop/update-public.pem`. Actions comprueba que coincide con la variable `UI_PUBLIC_KEY`. El paso de firma usa únicamente el secreto `UI_PRIVATE_KEY` en formato PEM PKCS#8. Conserva el mismo par entre versiones. Para verificar la clave pública local, ejecuta lo siguiente desde una sesión autenticada con GitHub CLI.

```sh
UI_PUBLIC_KEY="$(gh api repos/0vas/shadowclick/actions/variables/UI_PUBLIC_KEY --jq .value)" node scripts/ui-release.cjs verify-key
```

La app usa la última publicación estable de GitHub y verifica la firma, la versión y el identificador de compatibilidad de `ShadowClick-ui.json`. Incrementa `runtime` en `desktop/updates.cjs` cuando una actualización necesite cambios en Electron, el proceso principal, el preload, el relay o componentes nativos. En ese caso se requiere instalar la distribución completa. El número de Preferencias corresponde a la interfaz activa. La versión del ejecutable permanece igual hasta instalar otro paquete.

Para probar sin usar la clave oficial, ejecuta `npx vite build` y `npx playwright test tests/updates.spec.ts`. Las pruebas firman una versión temporal en memoria y simulan GitHub.

## Publicar una versión de escritorio

El flujo `.github/workflows/release-mac.yml` se activa con una etiqueta nueva `vX.Y.Z` en un commit de `main`. Tras revisar y confirmar tus cambios puedes crear una actualización de parche desde esa rama.

```sh
npm version patch --no-git-tag-version
npm test
git add package.json package-lock.json
git commit -m 'Prepare desktop release'
git tag -a "v$(node -p "require('./package.json').version")" -m 'ShadowClick release'
git push origin main --follow-tags
```

La etiqueta debe coincidir con las versiones de `package.json` y `package-lock.json`. Actions ejecuta las pruebas de JavaScript y Go y compila los componentes para arm64 y x86_64. La firma usa los cinco secretos de Actions de ShadowClick únicamente en el paso de notarización. Se necesitan `CSC_LINK` (PKCS#12 de Developer ID Application en base64), `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` y `APPLE_TEAM_ID`. No guardes certificados ni contraseñas en el repositorio.

El flujo adjunta el ticket de Apple a la app y al DMG, comprueba la firma y Gatekeeper, copia la app fuera del volumen, expulsa el disco y la abre con Launch Services. Tras verificar una sala de prueba, guarda el DMG como artefacto de Actions. El flujo reutilizable `desktop.yml` genera el EXE x64 y el AppImage x86_64. El instalador NSIS se instala en un directorio temporal y el AppImage se extrae en Linux. Ambos ejecutan `scripts/smoke.cjs` con dos perfiles aislados antes de subir artefactos. Linux usa Xvfb y Openbox. El trabajo de publicación espera las tres pruebas, verifica los artefactos y publica los tres instaladores con sus sumas SHA-256 en una sola versión de Releases.

Para ensayar la compilación universal en macOS ejecuta `npm run package:mac`. El ZIP resultante es una entrada para el proceso de firma. Para distribución utiliza el DMG de Releases. La identidad de distribución es distinta de la identidad local y macOS puede solicitar otra vez los permisos del anfitrión.

### Ensayo de Internet

El flujo [ShadowClick Desktop](.github/workflows/desktop.yml) ejecuta dos pruebas locales de instalación y después los dos trabajos de `internet`. Se ejecutan al enviar cambios a `main` y al preparar una versión por etiqueta. La publicación espera a que ambos terminen bien. Las solicitudes de cambios externas solo ejecutan pruebas locales.

1. En Linux, el AppImage abre una sala protegida en **Internet · Automática**. La sala se crea sin seleccionar ventana. Después de la admisión se elige Orbit Slides en la pantalla X11 virtual. Se comprueba el dominio del túnel antes de invitar.
2. En Windows, la aplicación instalada por NSIS prueba una contraseña incorrecta y después la correcta. Los dos trabajos comparan los seis dígitos antes de admitir al invitado.
3. Una vez iniciada la presentación, Windows pulsa **Enviar clic**. En Linux, la ventana externa solo avanza con un evento de ratón del sistema. Se comprueba el avance de 1 a 2. Linux cambia a Luna Slides y Windows verifica la pausa. Tras reanudar, Windows envía un segundo clic con el mando compacto. Solo debe avanzar Luna. Se comprueban el enlace, las admisiones, ambos contadores y el cierre.

La [acción local](scripts/wan) utiliza datos ficticios. Cada intento genera un par de claves RSA efímero en Windows. Los artefactos de coordinación, con retención de un día, contienen la clave pública, la invitación y la contraseña cifradas juntas con RSA-OAEP, un HMAC de los dígitos y señales de estado. La clave privada se queda en memoria. Las apps intercambian los mensajes de la sala por el túnel. Las credenciales de firma solo están disponibles en el trabajo de firma.

El ensayo permite dos intentos al crear el túnel y una reconexión si la sesión termina antes de pedir la contraseña. En ese caso, el diagnóstico comprueba la disponibilidad de WSS sin imprimir la dirección. Cada clic se envía una sola vez.

Si un proveedor gratuito falla, revisa en qué paso se detuvo el ensayo y vuelve a ejecutar **todos los trabajos** del flujo para generar nuevas claves en ambos extremos. Dos máquinas de GitHub permiten probar la ruta pública. Para comprobar un firewall corporativo o una red doméstica concreta, repite la prueba desde esas redes. Para ensayar en una sola computadora con dos perfiles, ejecuta `TEST_TUNNEL=1 node scripts/smoke.cjs "/ruta/al/ejecutable"`.

## Guía visual y capturas

Las páginas estáticas se encuentran en `docs/index.html` y `docs/es/index.html`. Abre cualquiera de ellas en el navegador. Ambas usan los archivos locales de `docs/assets/`.

- Para renovar las capturas en macOS ejecuta `npm run build` y luego `TEST_TUNNEL=1 node scripts/guide-shots.cjs`. La captura abre dos perfiles aislados y muestra el mando antes del primer clic de práctica en cada idioma. Sustituye los datos de conexión y verificación antes de guardar las imágenes. Revisa las capturas antes de publicarlas.
- Ejecuta `npx playwright test tests/docs.spec.ts` para revisar la navegación, las imágenes y los tamaños de pantalla. Puedes usar `CHROME_TEST` para indicar el navegador.
- Ejecuta `npm run build:pages` para generar el sitio en `web-dist/`. Prueba la exportación con `GUIDE_ROOT=web-dist/docs npx playwright test tests/docs.spec.ts tests/invite.spec.ts tests/browser.spec.ts`.

## GitHub Pages desde main

El flujo [Pages](.github/workflows/pages.yml) publica únicamente `web-dist/` desde `main`. La raíz redirige a [la guía](https://shadowclick.0vas.com/docs/) y descarta cualquier código antiguo. La versión en español está en `/docs/es/`. La [demo](https://shadowclick.0vas.com/demo/?lang=es) usa la misma entrada `practice.html` de escritorio. En `/join/`, los invitados pueden abrir la app o entrar por navegador a una sala de Internet. La red local requiere la app. El cliente web comparte `Session`, `GuestControl` y el canal TLS de Go compilado a WebAssembly. Al unirse, la página transfiere el módulo, la huella y el secreto por MessageChannel a un iframe aislado que usa la ruta de origen opaco del anfitrión. El QR se genera en el navegador.

En las salas de Internet, el WebSocket verifica al proveedor y el TLS interno verifica al anfitrión. La invitación contiene la huella SHA-256 del certificado efímero, sin incluir el certificado completo. Por eso `roomVerificationConfig` sustituye la validación predeterminada de Go por `VerifyConnection`. Solo después de comprobar la huella y la autofirma, el cliente usa ese certificado como única raíz para verificar la vigencia, la identidad del servidor local (`127.0.0.1`) y el uso de servidor TLS. Los equipos deben tener el reloj sincronizado. Ejecuta `go test -run 'TestPrivateTunnel|TestPinnedCertificatePolicy'` en `relay/` al modificar este canal.

Instala los navegadores de prueba con `npx playwright install chromium webkit`. La prueba de integración inicia un servidor Go de bucle local y un proxy de prueba para el túnel. Verifica contraseña, admisión, clic único, pausa, cierre y rechazo de una huella incorrecta sin contactar proveedores externos. No se necesita otra rama ni subir los archivos compilados.

La propiedad `version` de `package.json` identifica la compilación. La propiedad `publishedVersion` identifica los instaladores disponibles. Después de que GitHub Releases publique los tres instaladores y sus sumas, actualiza `publishedVersion`, los dos README, las guías y las capturas en `main`. Comprueba que los enlaces coinciden con los archivos publicados antes de enviar el cambio.

## Firma de Windows

La versión 1.0.7 se publicó sin Authenticode. Las etiquetas nuevas requieren la aprobación de SignPath Foundation. Las compilaciones de prueba de ramas, PR y ejecuciones manuales siguen sin firma. No distribuyas esos artefactos.

1. Tras la admisión, conecta únicamente `0vas/shadowclick` al [conector de GitHub](https://docs.signpath.io/trusted-build-systems/github). Configura el proyecto y la política de publicación con aprobación manual, MFA y compilaciones verificadas desde etiquetas de versión. Revisa los permisos y las restricciones de metadatos con la Fundación.
2. Crea las configuraciones `windows-app` y `windows-installer` usando las plantillas de [scripts/signpath](scripts/signpath). Cada ZIP contiene únicamente el EXE indicado. No se vuelven a firmar los componentes de otros proyectos.
3. En GitHub Actions configura las variables `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG` y `SIGNPATH_POLICY_SLUG`. Guarda el token de envío sin permisos de aprobación como secreto `SIGNPATH_API_TOKEN`.
4. Al publicar una etiqueta, revisa el repositorio, la etiqueta y el commit en SignPath antes de aprobar cada solicitud. Hay dos solicitudes sucesivas de hasta dos horas cada una. Primero se firma `ShadowClick.exe` y después el instalador NSIS. La validación exige Authenticode válido, el editor SignPath Foundation y sello de tiempo. Tras la instalación se compara el SHA-256 del ejecutable con el original firmado.
5. Si la firma falla, la publicación completa queda bloqueada. La firma del manifiesto de actualizaciones se calcula sobre el instalador final. Antes de anunciar la primera versión firmada, actualiza el estado en ambas guías y README.
