# ShadowClick 0.8.5 para computadoras

Una persona presenta y hasta 15 invitados envían clics desde sus computadoras. Cada uno tiene un mando y necesita aprobación individual. ShadowClick transmite órdenes de clic. Para que la audiencia vea las diapositivas, comparte la presentación por separado en tu videollamada. Las vistas previas del selector se quedan en el equipo del anfitrión.

El anfitrión utiliza la app de escritorio. Para participar puedes usar la app o, en salas de Internet creadas con la versión 0.8.4 o posterior, el mando HTML para computadoras. El enlace HTTPS abre una página de invitación y desde ahí puedes abrir la aplicación. Instala y abre ShadowClick una vez antes de recibir enlaces. El mando web y los QR de la versión 0.6 quedan fuera de estas salas.

## Instalar en macOS

1. Abre la [última versión de ShadowClick](https://github.com/0vas/shadowclick/releases/latest) en Safari y descarga el archivo `.dmg` universal para Apple Silicon e Intel.
2. Abre el DMG y arrastra ShadowClick sobre Aplicaciones. Si actualizas la app, cierra la copia anterior antes de reemplazarla.
3. Expulsa la imagen de disco y abre ShadowClick desde Aplicaciones. Confirma el diálogo de apertura de macOS. Los invitados pueden pulsar **Continuar** sin autorizar capturas ni clics locales.

Comparte el enlace de descarga. Si una app de mensajería guardó el archivo y macOS informa «File created by an AppSandbox, exec/open not allowed», descarga una copia nueva directamente desde el navegador y repite la instalación. No es necesario desactivar Gatekeeper. El archivo `.dmg.sha256` de la misma versión permite comprobar la descarga con `shasum -a 256 -c ShadowClick-0.8.5-universal.dmg.sha256`.

## Unirse cuando la otra Mac no abre la aplicación

1. En el equipo que presenta, usa ShadowClick 0.8.4 o posterior y crea una sala con **Internet · Automática**. Comparte en privado la invitación completa y el archivo `ShadowClick-Mando-0.8.4.html`. El archivo es reutilizable y no contiene la clave de tu sala.
2. En la computadora invitada, guarda el HTML de confianza y ábrelo localmente en Brave o Chrome actualizado. Puedes arrastrarlo a una pestaña vacía. En **Enlace de sala** pega el enlace original completo, incluido el fragmento después de #. Si ya abriste la página de invitación, copia el enlace del mensaje original.
3. Escribe tu nombre y pulsa **Unirme**. Comparen los seis dígitos por voz antes de pulsar **Admitir** en el anfitrión. Al iniciar la presentación se activa **Enviar clic**. El mando HTML no requiere permisos de pantalla o accesibilidad. En modo Red local ambos equipos necesitan la app.

## Primer ensayo con dos apps

1. Abre ShadowClick. En macOS pulsa **Solicitar permisos** para permitir Grabación de pantalla (miniaturas) y Accesibilidad (clics externos). Si el sistema lo indica, reinicia la aplicación. Para unirte, ensayar o usar la pestaña integrada, basta con **Continuar**.
2. En la computadora que presenta, pulsa **Crear sala → Pestaña → Presentación de práctica**. En **Conexión**, elige **Red local** para ensayar en una red compartida o **Internet · Automática** para probar el túnel temporal. Si hay varias interfaces, elige la IP del equipo anfitrión que sea accesible a los demás.
3. Pulsa **Crear sala** y usa el botón de copiar. Comparte la invitación completa en privado. La parte que sigue al signo # contiene el destino, un secreto y la huella del certificado de la sala. La página borra ese fragmento de la barra del navegador al cargar. Trátala como una contraseña.
4. Cada invitado abre el enlace HTTPS, pulsa **Abrir ShadowClick**, escribe su nombre y pulsa **Unirme**. Si el navegador bloquea la apertura o el sistema no registra la app, copia la invitación y pégala en **Unirme a una sala → Código de sala**. Evita pegar un código de la versión anterior en el buscador. Compara los seis dígitos de cada solicitud por voz antes de admitirla. El nombre lo elige el invitado.
5. Con el grupo listo, pulsa **Bloquear** e **Iniciar presentación**. Mantén la presentación al frente. Los ponentes pueden usar **Enviar clic** o la barra espaciadora. En el ensayo el primer clic debe cambiar de 1 / 4 a 2 / 4.
6. Pulsa el contador de ponentes para gestionar el acceso. Puedes pausar los clics, retirar a una persona o cerrar la sala. Si vuelves a abrir la admisión, quien tenga la invitación puede volver a solicitar acceso. Cierra la sala para invalidarla, especialmente si se filtró.

La ventana del mando mantiene 328 × 464 píxeles lógicos durante todo el recorrido. La presentación integrada se abre en otra ventana. La chincheta lo fija sobre otras ventanas. El atajo de cierre es **⌘ ⇧ X** en macOS o **Ctrl + Mayús + X** en Windows y Linux. También puedes finalizar desde la bandeja o el panel. La sala dura como máximo dos horas.

## Elegir el destino

| Opción | Cómo funciona |
| --- | --- |
| Pestaña · Enlace HTTPS | Abre la presentación en una ventana aislada de ShadowClick, sin las cookies de tu navegador. El clic llega al centro con la ventana al frente. Usa una URL directa de reproducción. |
| Pestaña · Chrome o Edge | Enlaza explícitamente una pestaña HTTPS y elige su miniatura. El clic se envía al centro del documento activo. Algunos sitios ignoran los eventos sintéticos o alojan el contenido dentro de un iframe. En esos casos usa Aplicación. |
| Aplicación | Inicia primero el modo de presentación. Selecciona la miniatura de esa ventana. Al presentar, activa la ventana elegida y coloca el puntero sobre la diapositiva. Si el programa abre otra ventana, crea la sala de nuevo con ese destino. |
| Pantalla completa | Elige un monitor. Se aceptan clics en la ventana activa bajo el puntero dentro de ese monitor. Pausa antes de cambiar de tarea. |

**Aplicación y Pantalla completa.** En Windows se usan ventanas de escritorio Win32. En Linux se requieren X11, libX11 y libXtst. En Wayland usa Pestaña o el mando de invitado. El sistema puede pedir autorización de red al iniciar el servidor. macOS puede volver a solicitar permisos tras cambiar la instalación.

**Pantalla completa en otro espacio de macOS.** Con ShadowClick 0.8.4 o posterior, activa primero la pantalla completa en Brave y vuelve a **Crear sala → Aplicación**. Busca el título de las diapositivas con la etiqueta **Otro espacio**. Si macOS no entrega una miniatura, puedes elegir la ventana por su título e icono. Puedes fijar el mando con la chincheta y cambiar de espacio para actualizar la lista. Al iniciar la presentación, vuelve a las diapositivas y deja el puntero donde normalmente haces clic para avanzar.

**Clics en Brave y otras ventanas en macOS.** El anfitrión debe usar la versión 0.8.3 o posterior. Elige **Aplicación** y selecciona la ventana con las diapositivas. Una vez iniciada la presentación, activa esa ventana y deja el puntero en una zona donde un clic manual avance. Se comprueban el foco, la ventana que recibiría el clic según macOS y su proceso. Las capas del sistema que dejan pasar clics ya no bloquean el avance. Si el clic se bloquea, revisa la indicación en ambos mandos. Los contadores reflejan los clics que ShadowClick envió al destino. La presentación decide cómo responder a cada clic.

**Permisos en macOS.** Abre la copia instalada en Aplicaciones. El panel comprueba cada permiso cada 1,5 segundos mientras está abierto. Si el interruptor está activo y aparece «Sin acceso», pulsa **¿Ya los activaste?** y reinicia ShadowClick. Si persiste, en Privacidad y seguridad quita solo ShadowClick de la lista afectada con − y añádela de nuevo desde Aplicaciones con +. Vuelve a autorizarla y reinicia si macOS lo solicita.

### Enlazar una pestaña existente

1. En **Pestaña → Chrome o Edge**, pulsa **Ver extensión** o descomprime el ZIP de la extensión en una carpeta permanente.
2. Abre `chrome://extensions` o `edge://extensions`, activa el modo de desarrollador y elige **Cargar descomprimida**. Selecciona la carpeta que contiene `manifest.json`. Puedes revisar el código antes de instalarlo.
3. En ShadowClick pulsa **Copiar clave**. Abre la presentación HTTPS y pulsa el icono de la extensión en esa pestaña. Pega la clave de enlace local y confirma. Usa únicamente la clave que genera tu propia aplicación. Es distinta de la invitación que reciben los ponentes.
4. Elige la miniatura en ShadowClick. Una vez iniciada la presentación, vuelve a la pestaña. Cambiar a otra pestaña bloquea los clics. Cargar un documento nuevo requiere volver a enlazarlo.

## Red local e Internet

**Red local** abre la señalización y TURN en la computadora del anfitrión. Funciona sin intermediario externo. Las computadoras deben poder comunicarse en la red elegida. Si aparece «Este equipo», solo puedes ensayar localmente. El sistema puede solicitar permiso de red para TCP 7443 y UDP 49160–49191. Puedes pegar el enlace directamente en la app y omitir la página de GitHub.

**Internet · Automática** usa túneles temporales sin cuenta, IP pública ni configuración manual del router. El anfitrión sirve la sala en una dirección local de su computadora. La app prueba [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) durante un máximo de cinco segundos. Si falla, abre una segunda ruta por [localhost.run](https://localhost.run/docs/free-tier) durante un máximo de catorce segundos. El selector indica qué proveedor está probando. El enlace solo aparece después de comprobar la dirección pública y el certificado de la sala.

**Cancelar** interrumpe el intento y conserva el destino seleccionado. Si ambas rutas fallan, puedes volver a intentarlo o elegir **Red local** cuando todos estén en la misma red. Los dominios gratuitos pueden rotar o dejar de responder, y las redes corporativas pueden bloquear los WebSockets o las conexiones salientes a los proveedores. El cambio de proveedor se realiza durante la creación. Si el proveedor interrumpe una sala activa, crea otra y comparte la nueva invitación.

localhost.run utiliza una conexión SSH saliente al puerto 22 del proveedor con su [clave de servidor verificada](https://localhost.run/docs/security). ShadowClick solicita un túnel anónimo sin utilizar tus claves SSH ni tu agente. El invitado se conecta mediante WSS. Al cerrar la sala se cierra el túnel.

## Protección de la sala

Cada sala genera un certificado efímero. En modo Internet un canal TLS 1.3 viaja dentro del WebSocket del túnel. El invitado comprueba la huella SHA-256 del certificado del anfitrión y ambos prueban que conocen la clave con HMAC-SHA-256 ligado a esa conexión y a su rol. El intermediario ve metadatos de conexión, como las IP, el volumen y los tiempos. La señalización local usa WSS con huella fijada, TURN local y un canal WebRTC cifrado por invitado. Ambos modos requieren la aprobación explícita del anfitrión.

Un clic requiere aprobación, presentación en curso y un permiso de un solo uso que vence a los 2,4 segundos en red local o a los 4,5 segundos por Internet. La pausa invalida inmediatamente los permisos pendientes. El intervalo mínimo entre clics aceptados es de 300 ms. Los invitados no pueden elegir coordenadas, mover el puntero ni escribir. Un clic puede activar enlaces o diálogos. Usa el destino más limitado y evita dejar el puntero sobre controles sensibles. El foco y el puntero pueden cambiar entre la comprobación y el evento del sistema. Esta versión de prueba aún no cuenta con auditoría independiente ni certificado de editor para Windows.

## Desarrollo y pruebas

Usa Node.js 22.12 o posterior, npm y Go 1.26 o posterior. El proceso de compilación descarga cloudflared 2026.12.0 y comprueba su SHA-256. El instalador incluye el servidor y el conector. Los usuarios finales no necesitan instalar Go.

```sh
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npm run test:e2e
npm run build:portable
npm run package
```

- Las pruebas de Electron requieren una sesión gráfica y TCP 7443 libre. La prueba de sala usa un anfitrión y nueve clientes locales en dos procesos. La prueba de selección simula la lista de ventanas y permisos. El portapapeles se sustituye en la prueba para conservar su contenido.
- Para incluir Chrome, instala Chromium con `npx playwright install chromium --no-shell` y ejecuta `TEST_EXTENSION=1 npm run test:e2e`. Puedes indicar el ejecutable con `CHROME_TEST`. Solo el perfil desechable de prueba amplía el permiso de captura para simular la activación de la extensión desde la barra del navegador.
- Para comprobar el instalador abre dos instancias aisladas con `node scripts/smoke.cjs "/ruta/al/ejecutable"`. El script verifica admisión, avance, pausa y cierre usando la presentación integrada. El modo predeterminado de este script es local. Con `TEST_TUNNEL=1` abre un túnel temporal real.
- Prueba opcional en macOS con Brave instalado y ambos permisos otorgados a la app compilada. Ejecuta `node scripts/smoke-brave.cjs "/ruta/ShadowClick.app"` solo si puedes dejar el equipo libre. Mueve el puntero y prueba clics reales en una presentación ficticia con dos perfiles independientes de ShadowClick. Verifica los contadores, el bloqueo de una segunda ventana de Brave y la recuperación al regresar. Con `TEST_TUNNEL=1` usa el túnel de Internet. Con `GUEST_APP` puedes elegir otra versión para el invitado. Con `TEST_FULLSCREEN=1` comprueba la selección desde otro espacio y dos avances en pantalla completa.
- Para probar el HTML con un túnel real, ejecuta `PORTABLE="$PWD/release/ShadowClick-Mando-0.8.4.html" TEST_TUNNEL=1 node scripts/smoke.cjs "/ruta/al/ejecutable"`. Usa Brave en la ruta habitual de macOS o indica el navegador en `CHROME_TEST`. Para combinar el mando HTML con clics reales en Brave, usa `TEST_FULLSCREEN=1 TEST_TUNNEL=1 PORTABLE="$PWD/release/ShadowClick-Mando-0.8.4.html" node scripts/smoke-brave.cjs "/ruta/ShadowClick.app"`.
- Antes de distribuir, prueba una presentación externa con permisos reales en cada plataforma y verifica la conexión entre redes diferentes. Los instaladores de desarrollo se guardan en `release/`.

### Firma local en macOS

En este Mac, `npm run package` vuelve a firmar el paquete con la identidad local de ShadowClick. La clave privada reside en un llavero separado fuera del proyecto y la contraseña se recupera del llavero de inicio de sesión. Conserva ambos para las próximas compilaciones. Cuando falta el directorio de firma local se mantiene la firma ad hoc para desarrollo, que puede requerir otra autorización al actualizar. La distribución pública para macOS requiere preparar una firma Developer ID y la notarización de Apple.

Para generar también un ZIP de pruebas con la firma ad hoc de Electron antes de aplicar la identidad local, ejecuta `SHADOWCLICK_MAC_TEST_ZIP=1 npm run package` en macOS. El ZIP y el DMG de desarrollo carecen de notarización y macOS puede bloquearlos en otra Mac.

Para verificar dos compilaciones firmadas localmente ejecuta `node scripts/check-mac-signature.cjs "/ruta/previa/ShadowClick.app" "/ruta/nueva/ShadowClick.app"`. La prueba verifica la firma y la compatibilidad de los requisitos de identidad en ambos sentidos. La autorización de cada permiso corresponde al usuario en macOS.

### Publicar una versión de macOS

El código de escritorio se mantiene en `codex/desktop`. GitHub Pages usa su rama independiente. El flujo `.github/workflows/release-mac.yml` se activa con una etiqueta nueva `vX.Y.Z` en un commit de la rama de escritorio. Tras revisar y confirmar tus cambios puedes crear una actualización de parche desde esa rama.

```sh
npm version patch
git push origin codex/desktop --follow-tags
```

La etiqueta debe coincidir con las versiones de `package.json` y `package-lock.json`. Actions ejecuta las pruebas de JavaScript y Go y compila los componentes para arm64 y x86_64. La firma usa los cinco secretos de Actions de ShadowClick únicamente en el paso de notarización. Se necesitan `CSC_LINK` (PKCS#12 de Developer ID Application en base64), `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` y `APPLE_TEAM_ID`. No guardes certificados ni contraseñas en el repositorio.

El flujo adjunta el ticket de Apple a la app y al DMG, comprueba la firma y Gatekeeper, copia la app fuera del volumen, expulsa el disco y la abre con Launch Services. Tras verificar una sala de prueba, guarda el DMG como artefacto de Actions. Un trabajo independiente coteja su SHA-256 y publica el instalador y la suma en Releases.

Para ensayar la compilación universal en macOS ejecuta `npm run package:mac`. El ZIP resultante es una entrada para el proceso de firma. Para distribución utiliza el DMG de Releases. La identidad de distribución es distinta de la identidad local y macOS puede solicitar otra vez los permisos del anfitrión.
