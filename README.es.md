<p align="center"><img src="docs/assets/mark.svg" alt="Ninja de ShadowClick" width="88"></p>

# ShadowClick

**Descargar 0.9.0** &nbsp; [macOS · DMG](https://github.com/0vas/shadowclick/releases/download/v0.9.0/ShadowClick-0.9.0-universal.dmg) &nbsp; | &nbsp; [Windows · EXE](https://github.com/0vas/shadowclick/releases/download/v0.9.0/ShadowClick-0.9.0-windows-x64.exe) &nbsp; | &nbsp; [Linux · AppImage](https://github.com/0vas/shadowclick/releases/download/v0.9.0/ShadowClick-0.9.0-linux-x86_64.AppImage)

[SHA-256 · GitHub Releases](https://github.com/0vas/shadowclick/releases/latest)

**[Guía visual](https://0vas.github.io/shadowclick/docs/es/) · [English](README.md) · [Código de escritorio](https://github.com/0vas/shadowclick/tree/codex/desktop)**

Una persona presenta y hasta 15 invitados envían clics desde sus computadoras. Cada uno tiene un mando y necesita aprobación individual. ShadowClick transmite órdenes de clic. Para que la audiencia vea las diapositivas, comparte la presentación por separado en tu videollamada. Las vistas previas del selector se quedan en el equipo del anfitrión.

El anfitrión utiliza la app de escritorio. Para participar puedes usar la app o, en salas de Internet creadas con la versión 0.8.4 o posterior, el mando HTML para computadoras. El enlace HTTPS abre una página de invitación y desde ahí puedes abrir la aplicación. Instala y abre ShadowClick una vez antes de recibir enlaces. El mando web y los QR de la versión 0.6 quedan fuera de estas salas.

<p align="center">
  <img src="docs/assets/home-es.png" width="30%" alt="Inicio del mando">
  <img src="docs/assets/room-es.png" width="30%" alt="Solicitud de ingreso de Alex">
  <img src="docs/assets/dark-es.png" width="30%" alt="Mando en modo oscuro">
</p>

_Capturas de una sala de ensayo con datos de ejemplo._

## Inicio rápido

1. **Anfitrión.** Pulsa **Crear sala**. Para distintas redes deja **Internet · Automática**. Puedes añadir una contraseña de ocho caracteres o más. Confirma con **Crear sala**.
2. **Destino.** Desde la sala puedes invitar primero o pulsar **Elegir destino**. Elige una ventana en **Aplicación** o un monitor en **Pantalla** y pulsa **Compartir**.
3. **Invitación.** Envía el enlace por WhatsApp en privado. Si elegiste una contraseña, dila por teléfono o usa otro canal. La invitación no la incluye.
4. **Invitado.** Abre el enlace en ShadowClick o pégalo en **Unirme a una sala**. Escribe tu nombre, pulsa **Unirme** e introduce la contraseña si se solicita. Para salas protegidas usen la versión 0.8.7 o posterior.
5. **Ambos.** Comparen los seis dígitos por voz. El anfitrión admite a cada persona, pulsa **Iniciar presentación**, vuelve a la ventana y deja el puntero sobre la diapositiva. El invitado pulsa **Enviar clic** o la barra espaciadora. Comprueben que la diapositiva avanza y que **Pausar** desactiva el mando.

**Cambiar destino** pausa los mandos. Elige otra ventana o pantalla, pulsa **Compartir** y luego **Reanudar**. Los invitados, la contraseña, el enlace y el contador se conservan. Cancelar mantiene el destino anterior en pausa.

**Modo compacto** está junto a la chincheta. Reduce el mando a una fila de 292 × 54 píxeles. Pulsa las flechas para expandirlo.

![Mando compacto](docs/assets/compact-es.png)

<p align="center">
  <img src="docs/assets/target-es.png" width="30%" alt="Selector de aplicaciones">
  <img src="docs/assets/password-es.png" width="30%" alt="Verificar contraseña">
  <img src="docs/assets/verify-es.png" width="30%" alt="Comparar los seis dígitos">
</p>

[Ver los seis pasos ilustrados](https://0vas.github.io/shadowclick/docs/es/#quickstart) · [Windows y Linux](https://0vas.github.io/shadowclick/docs/es/#install) · [Resolver problemas](https://0vas.github.io/shadowclick/docs/es/#help)

## Idioma, tema e invitaciones

Abre el engranaje de la barra superior para cambiar el idioma o el tema sin salir de la sala. La app sigue el sistema por defecto. Permite elegir español o inglés y tema claro u oscuro. Si el idioma del equipo no es compatible usa inglés.

**WhatsApp** prepara el enlace en la app de escritorio. Elige el destinatario antes de enviarlo. Si la app no se abre, ShadowClick intenta copiar el enlace y abrir WhatsApp Web para que lo pegues en privado. Bloquear la admisión oculta el enlace y el botón.

## Instalar en Windows o Linux

- **Windows x64**. Descarga el EXE y ejecuta el instalador. Esta versión aún no tiene firma de editor. El sistema puede bloquearla.
- **Linux x86_64**. En las propiedades del AppImage permite ejecutarlo como programa y ábrelo. Para controlar aplicaciones o pantallas usa X11. En Wayland puedes unirte como invitado.

## Instalar en macOS

1. Abre la [última versión de ShadowClick](https://github.com/0vas/shadowclick/releases/latest) en Safari y descarga el archivo `.dmg` universal para Apple Silicon e Intel.
2. Abre el DMG y arrastra ShadowClick sobre Aplicaciones. Si actualizas la app, cierra la copia anterior antes de reemplazarla.
3. Expulsa la imagen de disco y abre ShadowClick desde Aplicaciones. Confirma el diálogo de apertura de macOS. Los invitados pueden pulsar **Continuar** sin autorizar capturas ni clics locales.

Comparte el enlace de descarga. Si una app de mensajería guardó el archivo y macOS informa «File created by an AppSandbox, exec/open not allowed», descarga una copia nueva directamente desde el navegador y repite la instalación. No es necesario desactivar Gatekeeper. El archivo `.dmg.sha256` de la misma versión permite comprobar la descarga con `shasum -a 256 -c ShadowClick-0.9.0-universal.dmg.sha256`.

## Unirse cuando la otra Mac no abre la aplicación

1. En el equipo que presenta, usa ShadowClick 0.9.0 o posterior y crea una sala con **Internet · Automática**. Comparte en privado la invitación completa y el archivo `ShadowClick-Mando-0.9.0.html`. El archivo es reutilizable y no contiene la clave de tu sala.
2. En la computadora invitada, guarda el HTML de confianza y ábrelo localmente en Brave o Chrome actualizado. En **Enlace de sala** pega el enlace original completo, incluido el fragmento después de #. Si ya abriste la página de invitación, copia el enlace del mensaje original.
3. Escribe tu nombre, pulsa **Unirme** y verifica la contraseña si se solicita. Comparen los seis dígitos por voz antes de pulsar **Admitir** en el anfitrión. Al iniciar la presentación se activa **Enviar clic**. El mando HTML no requiere permisos de pantalla o accesibilidad. En modo Red local ambos equipos necesitan la app.

## Elegir el destino

| Opción | Cómo funciona |
| --- | --- |
| Aplicación | Inicia primero el modo de presentación. Selecciona la miniatura de esa ventana. Al presentar, activa la ventana elegida y coloca el puntero sobre la diapositiva. Si el programa abre otra ventana, crea la sala de nuevo con ese destino. |
| Pantalla completa | Elige un monitor. Se aceptan clics en la ventana activa bajo el puntero dentro de ese monitor. Pausa antes de cambiar de tarea. |

**Aplicación y Pantalla completa.** En Windows se usan ventanas de escritorio Win32. En Linux se requieren X11, libX11 y libXtst. En Wayland puedes participar como invitado. El sistema puede pedir autorización de red al iniciar el servidor. macOS puede volver a solicitar permisos tras cambiar la instalación.

**Pantalla completa en otro espacio de macOS.** Con ShadowClick 0.8.4 o posterior, activa primero la pantalla completa en Brave y vuelve a **Elegir destino → Aplicación**. Busca el título de las diapositivas con la etiqueta **Otro espacio**. Si macOS no entrega una miniatura, puedes elegir la ventana por su título e icono. Puedes fijar el mando con la chincheta y cambiar de espacio para actualizar la lista. Al iniciar la presentación, vuelve a las diapositivas y deja el puntero donde normalmente haces clic para avanzar.

**Clics en Brave y otras ventanas en macOS.** El anfitrión debe usar la versión 0.8.3 o posterior. Elige **Aplicación** y selecciona la ventana con las diapositivas. Una vez iniciada la presentación, activa esa ventana y deja el puntero en una zona donde un clic manual avance. Se comprueban el foco, la ventana que recibiría el clic según macOS y su proceso. Las capas del sistema que dejan pasar clics ya no bloquean el avance. Si el clic se bloquea, revisa la indicación en ambos mandos. Los contadores reflejan los clics que ShadowClick envió al destino. La presentación decide cómo responder a cada clic.

**Permisos en macOS.** Abre la copia instalada en Aplicaciones. El panel comprueba cada permiso cada 1,5 segundos mientras está abierto. Si el interruptor está activo y aparece «Sin acceso», pulsa **¿Ya los activaste?** y reinicia ShadowClick. Si persiste, en Privacidad y seguridad quita solo ShadowClick de la lista afectada con − y añádela de nuevo desde Aplicaciones con +. Vuelve a autorizarla y reinicia si macOS lo solicita.

## Arquitectura

![El mando envía la solicitud por un canal cifrado al anfitrión, que valida el permiso e interactúa con las diapositivas](docs/assets/architecture-es.svg)

La interfaz en React gestiona la sala. El proceso principal de Electron valida el destino y los permisos. El servidor en Go se ejecuta en la computadora del anfitrión.

[Compara las dos rutas en el diagrama interactivo](https://0vas.github.io/shadowclick/docs/es/#architecture). El selector junto al idioma permite elegir **Sistema**, **Claro** u **Oscuro**. El navegador recuerda el tema de la guía por separado del tema de la aplicación.

[GitHub Actions prueba la ruta pública](https://github.com/0vas/shadowclick/actions?query=branch%3Acodex%2Fdesktop) antes de publicar cada versión. Un mando de Windows envía un clic a una sala protegida de Linux. La prueba comprueba que otra ventana pase de la diapositiva 1 a la 2.

### Internet y red local

**Internet · Automática** usa túneles temporales sin cuenta, IP pública ni configuración manual del router. El anfitrión sirve la sala en una dirección local de su computadora. La app prueba [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) durante un máximo de cinco segundos. Si falla, abre una segunda ruta por [localhost.run](https://localhost.run/docs/free-tier) durante un máximo de catorce segundos. El selector indica qué proveedor está probando. El enlace solo aparece después de comprobar la dirección pública y el certificado de la sala.

**Cancelar** interrumpe el intento y conserva el destino seleccionado. Si ambas rutas fallan, puedes volver a intentarlo o elegir **Red local** cuando todos estén en la misma red. Los dominios gratuitos pueden rotar o dejar de responder, y las redes corporativas pueden bloquear los WebSockets o las conexiones salientes a los proveedores. El cambio de proveedor se realiza durante la creación. Si el proveedor interrumpe una sala activa, crea otra y comparte la nueva invitación.

localhost.run utiliza una conexión SSH saliente al puerto 22 del proveedor con su [clave de servidor verificada](https://localhost.run/docs/security). ShadowClick solicita un túnel anónimo sin utilizar tus claves SSH ni tu agente. El invitado se conecta mediante WSS. Al cerrar la sala se cierra el túnel.

**Red local** abre la señalización y TURN en la computadora del anfitrión. Funciona sin intermediario externo. Las computadoras deben poder comunicarse en la red elegida. Si aparece «Este equipo», solo puedes ensayar localmente. El sistema puede solicitar permiso de red para TCP 7443 y UDP 49160–49191. Puedes pegar el enlace directamente en la app y omitir la página de GitHub.

## Protección de la sala

La contraseña opcional funciona en Internet y en red local. Cada equipo deriva una clave con PBKDF2-SHA-256 y el secreto aleatorio de la sala. El invitado demuestra que conoce la clave con un reto HMAC de un solo uso. Tras tres errores se cierra esa conexión. El invitado puede volver a abrir la invitación. El anfitrión debe aprobar a cada persona incluso con contraseña.

Cada sala genera un certificado efímero. En modo Internet un canal TLS 1.3 viaja dentro del WebSocket del túnel. El invitado comprueba la huella SHA-256 del certificado del anfitrión y ambos prueban que conocen la clave con HMAC-SHA-256 ligado a esa conexión y a su rol. El intermediario ve metadatos de conexión, como las IP, el volumen y los tiempos. La señalización local usa WSS con huella fijada, TURN local y un canal WebRTC cifrado por invitado. Ambos modos requieren la aprobación explícita del anfitrión.

Un clic requiere aprobación, presentación en curso y un permiso de un solo uso que vence a los 2,4 segundos en red local o a los 4,5 segundos por Internet. La pausa invalida inmediatamente los permisos pendientes. El intervalo mínimo entre clics aceptados es de 300 ms. Los invitados no pueden elegir coordenadas, mover el puntero ni escribir. Un clic puede activar enlaces o diálogos. Usa el destino más limitado y evita dejar el puntero sobre controles sensibles. El foco y el puntero pueden cambiar entre la comprobación y el evento del sistema. Esta versión de prueba aún no cuenta con auditoría independiente ni certificado de editor para Windows.


[Desarrollo, pruebas y publicación de versiones](https://github.com/0vas/shadowclick/blob/codex/desktop/DEVELOPMENT.md)
