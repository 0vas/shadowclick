<p align="center"><img src="docs/assets/mark.svg" alt="Ninja de ShadowClick" width="88"></p>

# ShadowClick

**Descargar 0.8.6** &nbsp; [macOS · DMG](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-universal.dmg) &nbsp; | &nbsp; [Windows · EXE](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-windows-x64.exe) &nbsp; | &nbsp; [Linux · AppImage](https://github.com/0vas/shadowclick/releases/download/v0.8.6/ShadowClick-0.8.6-linux-x86_64.AppImage)

[SHA-256 · GitHub Releases](https://github.com/0vas/shadowclick/releases/latest)

**[Guía visual](https://0vas.github.io/shadowclick/docs/es/) · [English](README.md) · [Código de escritorio](https://github.com/0vas/shadowclick/tree/codex/desktop)**

Una persona presenta y hasta 15 invitados envían clics desde sus computadoras. Cada uno tiene un mando y necesita aprobación individual. ShadowClick transmite órdenes de clic. Para que la audiencia vea las diapositivas, comparte la presentación por separado en tu videollamada. Las vistas previas del selector se quedan en el equipo del anfitrión.

El anfitrión utiliza la app de escritorio. Para participar puedes usar la app o, en salas de Internet creadas con la versión 0.8.4 o posterior, el mando HTML para computadoras. El enlace HTTPS abre una página de invitación y desde ahí puedes abrir la aplicación. Instala y abre ShadowClick una vez antes de recibir enlaces. El mando web y los QR de la versión 0.6 quedan fuera de estas salas.

<p align="center">
  <img src="docs/assets/home-es.png" width="30%" alt="Inicio del mando">
  <img src="docs/assets/room-es.png" width="30%" alt="Solicitud de ingreso de Alex">
  <img src="docs/assets/dark-es.png" width="30%" alt="Mando oscuro con un clic confirmado">
</p>

_Capturas de una sala de ensayo con datos de ejemplo._

## Inicio rápido

1. En dos equipos con la app instalada y conectados a la misma red, pulsa **Continuar**.
2. El anfitrión elige **Crear sala → Pestaña → Práctica → Red local**. Elige **Internet · Automática** si están en distintas redes.
3. Pulsa **Crear sala** y comparte el enlace por **WhatsApp**. El invitado abre el enlace desde su computadora.
4. Comparen los seis dígitos por voz. El anfitrión admite al invitado e inicia la presentación. El invitado pulsa **Enviar clic**. La práctica debe avanzar a **2 / 4**.

[Ver los seis pasos ilustrados](https://0vas.github.io/shadowclick/docs/es/#quickstart) · [Windows y Linux](https://0vas.github.io/shadowclick/docs/es/#install) · [Resolver problemas](https://0vas.github.io/shadowclick/docs/es/#help)

## Idioma, tema e invitaciones

Abre el engranaje de la barra superior para cambiar el idioma o el tema sin salir de la sala. Desde la versión 0.8.6, la app sigue el sistema por defecto. Permite elegir español o inglés y tema claro u oscuro. Si el idioma del equipo no es compatible usa inglés.

**WhatsApp** prepara el enlace en la app de escritorio. Elige el destinatario antes de enviarlo. Si la app no se abre, ShadowClick intenta copiar el enlace y abrir WhatsApp Web para que lo pegues en privado. Bloquear la admisión oculta el enlace y el botón.

## Instalar en Windows o Linux

- **Windows x64**. Descarga el EXE y ejecuta el instalador. Esta versión aún no tiene firma de editor. El sistema puede bloquearla.
- **Linux x86_64**. En las propiedades del AppImage permite ejecutarlo como programa y ábrelo. Para controlar aplicaciones o pantallas usa X11. En Wayland puedes usar Pestaña o unirte como invitado.

## Instalar en macOS

1. Abre la [última versión de ShadowClick](https://github.com/0vas/shadowclick/releases/latest) en Safari y descarga el archivo `.dmg` universal para Apple Silicon e Intel.
2. Abre el DMG y arrastra ShadowClick sobre Aplicaciones. Si actualizas la app, cierra la copia anterior antes de reemplazarla.
3. Expulsa la imagen de disco y abre ShadowClick desde Aplicaciones. Confirma el diálogo de apertura de macOS. Los invitados pueden pulsar **Continuar** sin autorizar capturas ni clics locales.

Comparte el enlace de descarga. Si una app de mensajería guardó el archivo y macOS informa «File created by an AppSandbox, exec/open not allowed», descarga una copia nueva directamente desde el navegador y repite la instalación. No es necesario desactivar Gatekeeper. El archivo `.dmg.sha256` de la misma versión permite comprobar la descarga con `shasum -a 256 -c ShadowClick-0.8.6-universal.dmg.sha256`.

## Unirse cuando la otra Mac no abre la aplicación

1. En el equipo que presenta, usa ShadowClick 0.8.4 o posterior y crea una sala con **Internet · Automática**. Comparte en privado la invitación completa y el archivo `ShadowClick-Mando-0.8.6.html`. El archivo es reutilizable y no contiene la clave de tu sala.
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

## Arquitectura

![El mando envía la solicitud por un canal cifrado al anfitrión, que valida el permiso e interactúa con las diapositivas](docs/assets/architecture-es.svg)

La interfaz en React gestiona la sala. El proceso principal de Electron valida el destino y los permisos. El servidor en Go se ejecuta en la computadora del anfitrión.

### Red local e Internet

**Red local** abre la señalización y TURN en la computadora del anfitrión. Funciona sin intermediario externo. Las computadoras deben poder comunicarse en la red elegida. Si aparece «Este equipo», solo puedes ensayar localmente. El sistema puede solicitar permiso de red para TCP 7443 y UDP 49160–49191. Puedes pegar el enlace directamente en la app y omitir la página de GitHub.

**Internet · Automática** usa túneles temporales sin cuenta, IP pública ni configuración manual del router. El anfitrión sirve la sala en una dirección local de su computadora. La app prueba [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) durante un máximo de cinco segundos. Si falla, abre una segunda ruta por [localhost.run](https://localhost.run/docs/free-tier) durante un máximo de catorce segundos. El selector indica qué proveedor está probando. El enlace solo aparece después de comprobar la dirección pública y el certificado de la sala.

**Cancelar** interrumpe el intento y conserva el destino seleccionado. Si ambas rutas fallan, puedes volver a intentarlo o elegir **Red local** cuando todos estén en la misma red. Los dominios gratuitos pueden rotar o dejar de responder, y las redes corporativas pueden bloquear los WebSockets o las conexiones salientes a los proveedores. El cambio de proveedor se realiza durante la creación. Si el proveedor interrumpe una sala activa, crea otra y comparte la nueva invitación.

localhost.run utiliza una conexión SSH saliente al puerto 22 del proveedor con su [clave de servidor verificada](https://localhost.run/docs/security). ShadowClick solicita un túnel anónimo sin utilizar tus claves SSH ni tu agente. El invitado se conecta mediante WSS. Al cerrar la sala se cierra el túnel.

## Protección de la sala

Cada sala genera un certificado efímero. En modo Internet un canal TLS 1.3 viaja dentro del WebSocket del túnel. El invitado comprueba la huella SHA-256 del certificado del anfitrión y ambos prueban que conocen la clave con HMAC-SHA-256 ligado a esa conexión y a su rol. El intermediario ve metadatos de conexión, como las IP, el volumen y los tiempos. La señalización local usa WSS con huella fijada, TURN local y un canal WebRTC cifrado por invitado. Ambos modos requieren la aprobación explícita del anfitrión.

Un clic requiere aprobación, presentación en curso y un permiso de un solo uso que vence a los 2,4 segundos en red local o a los 4,5 segundos por Internet. La pausa invalida inmediatamente los permisos pendientes. El intervalo mínimo entre clics aceptados es de 300 ms. Los invitados no pueden elegir coordenadas, mover el puntero ni escribir. Un clic puede activar enlaces o diálogos. Usa el destino más limitado y evita dejar el puntero sobre controles sensibles. El foco y el puntero pueden cambiar entre la comprobación y el evento del sistema. Esta versión de prueba aún no cuenta con auditoría independiente ni certificado de editor para Windows.


[Desarrollo, pruebas y publicación de versiones](https://github.com/0vas/shadowclick/blob/codex/desktop/DEVELOPMENT.md)
