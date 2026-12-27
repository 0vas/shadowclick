<p align="center">
  <img src="docs/assets/banner.png" width="100%" alt="ShadowClick · macOS, Windows, Linux">
</p>

<p align="center">
  <a href="https://github.com/0vas/shadowclick/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/0vas/shadowclick?style=flat-square&color=6928d9&labelColor=26183c"></a>
  <a href="https://github.com/0vas/shadowclick/actions?query=branch%3Amain"><img alt="Desktop CI" src="https://github.com/0vas/shadowclick/actions/workflows/desktop.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/0vas/shadowclick/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/0vas/shadowclick/total?style=flat-square&color=7952cc&labelColor=26183c"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-c4a2ff?style=flat-square&labelColor=26183c"></a>
</p>

<h2 align="center">Una presentación. Un mando por ponente.</h2>

<p align="center">
  ShadowClick es un control remoto para presentaciones, gratuito y de código abierto. Hasta 15 invitados pueden escanear un QR y avanzar las diapositivas desde el navegador.<br>
  Comparte las diapositivas en tu videollamada. ShadowClick se encarga de los clics.
</p>

<p align="center">
  <a href="https://shadowclick.0vas.com/docs/es/#quickstart"><b>Inicio rápido</b></a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/demo/?lang=es">Probar la demo</a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/docs/es/#architecture">Arquitectura</a> &nbsp; · &nbsp;
  <a href="https://github.com/0vas/shadowclick/tree/main">Código fuente</a> &nbsp; · &nbsp;
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-universal.dmg"><img src="docs/assets/macos.svg" alt="Descargar para macOS · DMG · Apple Silicon + Intel" width="226"></a>
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-windows-x64.exe"><img src="docs/assets/windows.svg" alt="Descargar para Windows · EXE · x64" width="226"></a>
  <a href="https://github.com/0vas/shadowclick/releases/download/v1.0.7/ShadowClick-1.0.7-linux-x86_64.AppImage"><img src="docs/assets/linux.svg" alt="Descargar para Linux · AppImage · x86_64" width="226"></a>
</p>

<p align="center">
  DMG firmado y notarizado para macOS. Windows y Linux se distribuyen sin firma.<br>
  <a href="https://shadowclick.0vas.com/docs/es/#install">Guía de instalación</a> &nbsp; · &nbsp;
  <a href="https://github.com/0vas/shadowclick/releases/tag/v1.0.7">v1.0.7 · SHA-256</a> &nbsp; · &nbsp;
  <a href="https://shadowclick.0vas.com/docs/es/#help">Solución de problemas</a>
</p>

### Actualizar ShadowClick

Si tienes la versión 1.0.2 o una anterior, cierra ShadowClick e instala la 1.0.7 una vez para activar las actualizaciones completas.

Si tienes la 1.0.3 o una versión posterior, sal de la sala y abre **Preferencias → Buscar actualizaciones** en Inicio. Pulsa **Actualizar y reiniciar**. ShadowClick descarga y verifica el paquete de tu sistema, se cierra y vuelve a abrirse. Puedes cancelar durante la descarga.

## Tu primera sala

<p align="center">
  <img src="docs/assets/create-es.png" width="30%" alt="Crear una sala por Internet">
  &nbsp;
  <img src="docs/assets/invite-es.png" width="30%" alt="Toca la shuriken para mostrar el QR">
  &nbsp;
  <img src="docs/assets/dark-es.png" width="30%" alt="Enviar un clic">
</p>

1. **Crea la sala.** Elige **Internet · Automática** si están en redes distintas. **Agregar contraseña** está desactivado por defecto. Si lo activas, escribe al menos 4 caracteres.
2. **Invita a los demás.** En las salas de Internet, toca la shuriken para mostrar el QR. Toca el código para ocultarlo. Usa **Compartir** para enviar el enlace por WhatsApp o correo. Si usas contraseña, envíala por otro canal. En una sala de Internet, cada invitado abre el enlace, escribe su nombre y pulsa **Unirme desde el navegador**.
3. **Verifica a cada ponente.** Abre el contador de ponentes para revisar las solicitudes. Comparen los seis dígitos por voz antes de admitirlo. En **Elegir destino**, selecciona la ventana en **Aplicación** o el monitor en **Pantalla completa**.
4. **Empieza a presentar.** Pulsa **Compartir → Iniciar presentación**. Activa la ventana y deja el puntero donde un clic haga avanzar las diapositivas. Los invitados pueden pulsar **Enviar clic** o <kbd>Espacio</kbd>.

> **¿Cambió la presentación?** Pulsa **Cambiar destino**. Los mandos se pausan mientras eliges otra ventana. Pulsa **Compartir → Reanudar** para continuar con el mismo enlace, ponentes y contador.

### Entrar sin instalar la app

Quien presenta usa la app de escritorio. Los invitados pueden abrir el enlace de Internet desde su navegador, incluso con datos móviles. Si una app de mensajería bloquea la conexión, abre la invitación original en Safari o Chrome. En una sala de red local todos necesitan la app de escritorio.

En el mando web, arrastra hacia la izquierda desde cualquier punto de la barra «Desliza atrás». Suelta cuando aparezca «Suelta» o vuelve al inicio para cancelar. Con ratón, pulsa «Retroceder». Puedes elegir el gesto o el botón en Preferencias → Retroceder. En la app 1.0.7, arrastra la flecha o instala la interfaz 1.0.9 desde Preferencias → Buscar actualizaciones para elegir el control. Las solicitudes pendientes aparecen en ámbar en el mando del anfitrión. Requiere un anfitrión con la versión 1.0.6 o posterior. Se envía la tecla ← al destino activo sin sumar un clic. El anfitrión ve el último nombre junto al contador y el desglose en **Gestionar ponentes**.

<p align="center"><img src="docs/assets/browser-es.png" width="240" alt="Invitación en un celular con Unirme desde el navegador"></p>

### Un mando que cabe en una línea

Pulsa las flechas junto a la chincheta. Arrastra el mando por los puntos de la izquierda y fíjalo encima de las demás ventanas.

<p align="center"><img src="docs/assets/compact-es.png" width="292" alt="Mando compacto"></p>

<details>
<summary><b>Idioma, tema y controles del anfitrión</b></summary>

<p align="center">
  <img src="docs/assets/settings-es.png" width="29%" alt="Idioma, tema y efecto de clic">
  <img src="docs/assets/target-es.png" width="29%" alt="Elegir ventana">
  <img src="docs/assets/host-es.png" width="29%" alt="Mando del anfitrión">
</p>

- Abre el engranaje del mando expandido. **Idioma** y **Tema** siguen al sistema por defecto. Puedes elegir español o inglés y modo claro u oscuro. Las preferencias se guardan en el equipo.
- Algunos clics revelan una shuriken o un kunai detrás del botón. En **Efecto de clic** puedes elegir una sola arma o **Solo pulso**. El mando compacto solo muestra el pulso.
- En la pantalla de inicio, haz clic cinco veces en el ninja para ver su ataque en cámara lenta.
- Pulsa **Pausar** antes de cambiar de tarea. Abre la lista de ponentes para revocar accesos. Para terminar la sesión pulsa <kbd>⌘ ⇧ X</kbd> en Mac o <kbd>Ctrl + Shift + X</kbd> en Windows y Linux.
- En macOS el anfitrión necesita Grabación de pantalla y Accesibilidad. En Linux usa X11, libX11 y libXtst para presentar. En Wayland puedes unirte como invitado.

</details>

## Cómo llega el clic a las diapositivas

![Clic cifrado del invitado al anfitrión](docs/assets/architecture-es.svg)

El anfitrión ejecuta un servidor en **Go** en su computadora. Al unirte desde el navegador, el mando en **React** carga el cliente de Go como WebAssembly. Comprueba la huella del certificado de la invitación antes de enviar tu nombre. Tanto el navegador como la app envían solicitudes de clic. **Electron** comprueba la admisión, el destino y el foco antes de emitir el clic localmente. El contador confirma el envío. El avance depende de la presentación. Los invitados no pueden mover el puntero, elegir coordenadas ni escribir.

| Conexión | Cuándo usarla | Recorrido |
| --- | --- | --- |
| **Internet · Automática** | Los ponentes están en redes distintas | TLS 1.3 dentro de un túnel temporal de Cloudflare o localhost.run. Sin configurar el router. |
| **Red local** | Todos pueden llegar directamente al anfitrión | WebRTC cifrado con señalización y TURN en el anfitrión. Pega la invitación directamente en la app. |

El enlace contiene el secreto de la sala y la huella del certificado. Compártelo en privado. Los proveedores del túnel pueden observar metadatos de conexión y su disponibilidad puede variar. La contraseña opcional añade una comprobación de un solo uso antes de la admisión. El proyecto aún no cuenta con una auditoría de seguridad independiente.

[Explora ambas rutas](https://shadowclick.0vas.com/docs/es/#architecture) · [Contraseñas](https://shadowclick.0vas.com/docs/es/#password) · [Elegir destino](https://shadowclick.0vas.com/docs/es/#targets)

<details>
<summary><b>Compilar y probar desde el código fuente</b></summary>

La app, las invitaciones y las guías se mantienen en `main`. Para la app usa Node.js 22.12 o posterior, Go 1.26.12 o posterior y una sesión gráfica.

```sh
git clone https://github.com/0vas/shadowclick.git
cd shadowclick
npm ci
npm test
(cd relay && go test -race ./... && go vet ./...)
npm start
```

GitHub Actions prueba los instaladores en las tres plataformas. Dos equipos independientes verifican el envío por Internet desde Windows a Linux, incluido el segundo clic después de cambiar de ventana.

[GitHub Actions](https://github.com/0vas/shadowclick/actions?query=branch%3Amain) · [Guía de desarrollo](https://github.com/0vas/shadowclick/blob/main/DEVELOPMENT.md)

</details>

<details>
<summary><b>Instalación en Mac, invitaciones y solución de problemas</b></summary>

### Instalar en macOS

1. Abre la [última versión de ShadowClick](https://github.com/0vas/shadowclick/releases/latest) en Safari y descarga el archivo `.dmg` universal para Apple Silicon e Intel.
2. Abre el DMG y arrastra ShadowClick sobre Aplicaciones. Si actualizas la app, cierra la copia anterior antes de reemplazarla.
3. Expulsa la imagen de disco y abre ShadowClick desde Aplicaciones. Confirma el diálogo de apertura de macOS. Los invitados pueden pulsar **Continuar** sin autorizar capturas ni clics locales.

Comparte el enlace de descarga. Si una app de mensajería guardó el archivo y macOS informa «File created by an AppSandbox, exec/open not allowed», descarga una copia nueva directamente desde el navegador y repite la instalación. No es necesario desactivar Gatekeeper. El archivo `.dmg.sha256` de la misma versión permite comprobar la descarga con `shasum -a 256 -c ShadowClick-1.0.7-universal.dmg.sha256`.

### Unirse desde otra computadora

1. Instala ShadowClick en ambos equipos. Si están en redes distintas, el anfitrión debe crear la sala con **Internet · Automática**.
2. Abre el enlace privado y pulsa **Abrir ShadowClick**. También puedes pegar la invitación completa en **Unirme a una sala** dentro de la app.
3. Escribe tu nombre, pulsa **Unirme** e introduce la contraseña si se solicita. Comparen los seis dígitos por voz antes de la admisión. Cuando el anfitrión inicie la presentación, podrás pulsar **Enviar clic**.

### Elegir el destino

| Opción | Cómo funciona |
| --- | --- |
| Aplicación | Inicia primero el modo de presentación. Selecciona la miniatura de esa ventana. Al presentar, activa la ventana elegida y coloca el puntero sobre la diapositiva. Si el programa abre otra ventana, pulsa **Cambiar destino** y selecciónala. |
| Pantalla completa | Elige un monitor. Se aceptan clics en la ventana activa bajo el puntero dentro de ese monitor. Pausa antes de cambiar de tarea. |

**Aplicación y Pantalla completa.** En Windows se usan ventanas de escritorio Win32. En Linux se requieren X11, libX11 y libXtst. En Wayland puedes participar como invitado. El sistema puede pedir autorización de red al iniciar el servidor. macOS puede volver a solicitar permisos tras cambiar la instalación.

**Pantalla completa en otro espacio de macOS.** Con ShadowClick 0.8.4 o posterior, activa primero la pantalla completa en Brave y vuelve a **Elegir destino → Aplicación**. Busca el título de las diapositivas con la etiqueta **Otro espacio**. Si macOS no entrega una miniatura, puedes elegir la ventana por su título e icono. Puedes fijar el mando con la chincheta y cambiar de espacio para actualizar la lista. Al iniciar la presentación, vuelve a las diapositivas y deja el puntero donde normalmente haces clic para avanzar.

**Clics en Brave y otras ventanas en macOS.** El anfitrión debe usar la versión 0.8.3 o posterior. Elige **Aplicación** y selecciona la ventana con las diapositivas. Una vez iniciada la presentación, activa esa ventana y deja el puntero en una zona donde un clic manual avance. Se comprueban el foco, la ventana que recibiría el clic según macOS y su proceso. Las capas del sistema que dejan pasar clics ya no bloquean el avance. Si el clic se bloquea, revisa la indicación en ambos mandos. Los contadores reflejan los clics que ShadowClick envió al destino. La presentación decide cómo responder a cada clic.

**Permisos en macOS.** Abre la copia instalada en Aplicaciones. El panel comprueba cada permiso cada 1,5 segundos mientras está abierto. Si el interruptor está activo y aparece «Sin acceso», pulsa **¿Ya los activaste?** y reinicia ShadowClick. Si persiste, en Privacidad y seguridad quita solo ShadowClick de la lista afectada con − y añádela de nuevo desde Aplicaciones con +. Vuelve a autorizarla y reinicia si macOS lo solicita.

</details>

## Comunidad

[Contribuir](CONTRIBUTING.md) · [Código de conducta](CODE_OF_CONDUCT.md) · [Seguridad](SECURITY.md) · [Privacidad](PRIVACY.md) · [Licencia MIT](LICENSE)

Reporta un [error](https://github.com/0vas/shadowclick/issues/new/choose) o [comunica una vulnerabilidad en privado](https://github.com/0vas/shadowclick/security/advisories/new). Los componentes de terceros conservan sus propias licencias.
