import { createContext, useContext } from 'react'

export type Language = 'en' | 'es'
export const LanguageContext = createContext<Language>('es')
export function useTranslation() {
  return translator(useContext(LanguageContext))
}

export function translator(language: Language) {
  return (text: string): string => {
    if (language === 'es') return text
    const prefix = 'Clic bloqueado. '
    if (text.startsWith(prefix) && !english[text])
      return english[prefix] + (english[text.slice(prefix.length)] ?? text.slice(prefix.length))
    return Object.hasOwn(english, text) ? english[text] : text
  }
}

const english: Record<string, string> = {
  'Vuelve al inicio para actualizar.': 'Return home to update.',
  'No se pudo actualizar. Inténtalo de nuevo.': 'Update failed. Try again.',
  'Ya tienes la última versión.': 'You’re up to date.',
  'Esta versión requiere un instalador nuevo.': 'This version needs a new installer.',
  'Se actualizará la interfaz sin cerrar la app.':
    'The interface will refresh without closing the app.',
  'Actualización instalada.': 'Update installed.',
  'No se pudo aplicar la actualización.': 'Could not apply the update.',
  'Cancelar descarga': 'Cancel download',
  'Descargando…': 'Downloading…',
  'Reiniciando…': 'Restarting…',
  'Actualizar y reiniciar': 'Update & restart',
  'Abrir descargas': 'Open downloads',
  'ShadowClick se abrirá de nuevo al terminar.': 'ShadowClick will reopen automatically.',
  'Comprobando…': 'Checking…',
  'Actualizar a ': 'Update to ',
  'Buscar actualizaciones': 'Check for updates',
  REMOTO: 'REMOTE',
  Preferencias: 'Settings',
  Idioma: 'Language',
  Tema: 'Theme',
  'Efecto de clic': 'Click effect',
  'Alternar armas': 'Alternate weapons',
  Kunáis: 'Kunai',
  'Solo pulso': 'Pulse only',
  Sistema: 'System',
  Claro: 'Light',
  Oscuro: 'Dark',
  'Mostrar invitación': 'Show invitation',
  Invitar: 'Invite',
  'Escanea para unirte': 'Scan to join',
  'QR de la sala': 'Room QR',
  'Toca la shuriken para ver el QR': 'Tap the shuriken to see QR code',
  'Toca para ver la shuriken': 'Tap to see the shuriken',
  'Copiar enlace': 'Copy link',
  'Activar sonido': 'Enable sound',
  'Preparando la invitación…': 'Preparing invitation…',
  'Compartir sala': 'Share room',
  'Código QR': 'QR code',
  Correo: 'Email',
  'Compartir por correo': 'Share via email',
  'No se pudo abrir el correo. Copia el enlace.': 'Could not open email. Copy the link.',
  'Compartir por WhatsApp': 'Share via WhatsApp',
  'Pega el enlace en WhatsApp Web.': 'Paste the link into WhatsApp Web.',
  'No se pudo abrir WhatsApp. Copia el enlace.': 'Could not open WhatsApp. Copy the link.',
  ' ponentes': ' speakers',
  'Autoriza Accesibilidad en Permisos.': 'Allow Accessibility in Permissions.',
  'Autoriza Grabación de pantalla en Permisos.': 'Allow Screen Recording in Permissions.',
  'Autoriza Grabación de pantalla y Accesibilidad en Permisos.':
    'Allow Screen Recording and Accessibility in Permissions.',
  Contraseña: 'Password',
  'Agregar contraseña': 'Add password',
  'Tú decides a quién admitir.': 'You decide who can join.',
  'Mínimo 4 caracteres': 'At least 4 characters',
  'Usa al menos 4 caracteres.': 'Use at least 4 characters.',
  'Contraseña de la sala': 'Room password',
  'Sala protegida': 'Protected room',
  'Verificar contraseña': 'Verify password',
  'Contraseña incorrecta. Vuelve a intentarlo.': 'Incorrect password. Try again.',
  'Acceso cerrado. Comprueba la contraseña y vuelve a unirte.':
    'Access closed. Check the password and join again.',
  Aplicación: 'App',
  'Pantalla completa': 'Full screen',
  'Se perdió el túnel de Internet. Crea otra sala y comparte el nuevo enlace.':
    'The Internet tunnel disconnected. Create another room and share its new link.',
  'La sesión terminó al bloquear el equipo.': 'The session ended when this computer was locked.',
  'La sesión terminó al entrar el equipo en reposo.':
    'The session ended when this computer went to sleep.',
  'Enlace nuevo': 'New link',
  'Cómo funciona': 'How it works',
  'Seguridad de la sesión': 'Session security',
  Cerrar: 'Close',
  'Presentación de práctica': 'Practice deck',
  'La sesión terminó. Comprueba la conexión o pide otra invitación.':
    'The session ended. Check your connection or ask for a new invitation.',
  'No pudimos iniciar el canal seguro.': 'Could not start the secure channel.',
  'Abre la aplicación de escritorio para recibir clics.': 'Open the desktop app to receive clicks.',
  'Ambos túneles fallaron. Reintenta o elige Red local.':
    'Both tunnels failed. Retry or choose Local network.',
  'Revisa la red y el puerto TCP 7443.': 'Check your network and TCP port 7443.',
  'Escribe tu nombre para que el anfitrión te reconozca.':
    'Enter your name so the host can recognize you.',
  'Pega la invitación completa de ShadowClick para escritorio.':
    'Paste the full ShadowClick desktop invitation.',
  'No se pudo verificar la invitación.': 'Could not verify the invitation.',
  'Selecciona y copia el código manualmente.': 'Select and copy the code manually.',
  ' en espera': ' waiting',
  'Cerrar ventana': 'Close window',
  Minimizar: 'Minimize',
  'Dejar de fijar': 'Unpin',
  'Fijar encima': 'Keep on top',
  'Probar botón': 'Test button',
  'Animar al ninja': 'Animate the ninja',
  'Sitio web': 'Website',
  'No se pudo abrir el navegador.': 'Could not open the browser.',
  'Clic de prueba · ': 'Test click · ',
  'Mando para presentaciones': 'Presentation remote',
  'Crear sala': 'Create room',
  'Unirme a una sala': 'Join a room',
  'Cifrado de extremo a extremo': 'End-to-end encryption',
  'Volver al mando': 'Back to remote',
  Cancelar: 'Cancel',
  Inicio: 'Home',
  'Conectando…': 'Connecting…',
  'En vivo': 'Live',
  'En pausa': 'Paused',
  clic: 'click',
  'Último clic': 'Last click',
  'Desliza atrás': 'Slide back',
  clics: 'clicks',
  'Pausar clics': 'Pause clicks',
  'Reanudar clics': 'Resume clicks',
  'Deja la presentación al frente y el puntero sobre la diapositiva.':
    'Keep the slides in front and the pointer on the slide.',
  'Gestionar ponentes': 'Manage speakers',
  'Ver presentación': 'Show deck',
  'Cerrar sala': 'Close room',
  Ponentes: 'Speakers',
  'Tu sala': 'Your room',
  'Abrir admisión': 'Unlock room',
  'Bloquear acceso': 'Lock room',
  Abrir: 'Unlock',
  Bloquear: 'Lock',
  'Mostrar código': 'Show code',
  'Ocultar código': 'Hide code',
  Copiado: 'Copied',
  'Copiar código': 'Copy code',
  'Internet · Enlace privado': 'Internet · Private link',
  'Red local · Solo en la misma red': 'Local · Same network only',
  'Ponentes ·': 'Speakers ·',
  ' clics': ' clicks',
  'Comparen los números por voz.': 'Compare the numbers out loud.',
  'La admisión está cerrada.': 'The room is locked.',
  'Esperando a los demás ponentes…': 'Waiting for other speakers…',
  'Abre la admisión para recibir solicitudes.': 'Unlock to receive join requests.',
  'Comparte la invitación en privado.': 'Share the invitation privately.',
  'Admitir a ': 'Admit ',
  Retirar: 'Remove',
  Rechazar: 'Deny',
  'Retirar a ': 'Remove ',
  'Rechazar a ': 'Deny ',
  'Iniciar presentación': 'Start presentation',
  'Sesión finalizada': 'Session ended',
  'clic confirmado': 'confirmed click',
  'clics confirmados': 'confirmed clicks',
  'Volver al inicio': 'Back home',
  'Salir de la sala': 'Leave room',
  'Usa la chincheta para fijar el mando sobre las demás ventanas.':
    'Use the pin to keep the remote above other windows.',
  'Quien presenta elige': 'The host chooses',
  ', selecciona el destino y comparte el código en privado. Los invitados necesitan la app de escritorio.':
    ', selects a target and shares the invitation privately. Each guest needs the desktop app.',
  'En Internet, toca la shuriken de tu sala para mostrar el QR. En Compartir puedes elegir WhatsApp o correo.':
    'In Internet rooms, tap the shuriken to reveal the QR code. Choose Share to invite via WhatsApp or email.',
  'Cada ponente abre el enlace o lo pega en': 'Guests open the link or paste it into',
  'y escribe su nombre. Comparen por voz el número individual antes de admitirlo.':
    'and enter their name. Compare numbers out loud before admitting each person.',
  Pulsa: 'Select',
  'y mantén las diapositivas al frente. Cada invitado puede avanzar con su mando o la barra espaciadora.':
    'and keep the slides in front. Guests can use their remote or the space bar to advance.',
  'Pulsa el contador de ponentes para gestionar el acceso. Para cerrar la sala usa':
    'Select the speaker count to manage access. To close the room press',
  'El anfitrión aprueba a cada persona y recibe sus clics por un canal cifrado. La sala dura hasta dos horas. El código sirve para todo el equipo.':
    'The host approves each person and receives clicks over an encrypted channel. Rooms last up to two hours. Everyone uses the same invitation.',
  'ShadowClick no transmite tu pantalla, audio ni posición del puntero. El servidor corre en tu equipo. Internet usa un túnel temporal de Cloudflare o localhost.run. En red local la invitación incluye la IP del anfitrión.':
    'ShadowClick keeps your screen, audio and pointer position private. The server runs on your computer. Internet mode uses a temporary Cloudflare or localhost.run tunnel. Local invitations include the host’s IP.',
  'Comparte solo la ventana de la presentación en tu videollamada. Así mantendrás en privado el código y la lista de ponentes.':
    'Share only the presentation window on your video call to keep the code and speaker list private.',
  Listo: 'Done',
  'Sala por Internet · Túnel de localhost.run': 'Online room · localhost.run tunnel',
  'Sala por Internet · Túnel de Cloudflare': 'Online room · Cloudflare tunnel',
  'Sala local · Usa la misma red del anfitrión.': 'Local room · Join the host’s network.',
  'Pega la invitación completa de quien presenta.': 'Paste the host’s full invitation.',
  'Tu nombre': 'Your name',
  'Cómo te reconocerán': 'How others will recognize you',
  'Código de sala': 'Room code',
  'Pega el código del anfitrión': 'Paste the host’s code',
  Unirme: 'Join',
  'Verifica el acceso': 'Verify access',
  'Compara este número por voz con quien presenta.': 'Read this number to the host to verify it.',
  'Esperando a que te admitan…': 'Waiting for approval…',
  'Estás en la sala': 'You’re in',
  'El mando se activará cuando empiece la presentación.':
    'The remote will unlock when the presentation starts.',
  'Enviar clic': 'Send click',
  'Control en pausa': 'Remote paused',
  'para avanzar': 'to advance',
  'Modo compacto': 'Compact mode',
  'Expandir mando': 'Expand remote',
  'Elegir destino': 'Choose target',
  'Cambiar destino': 'Change target',
  Compartir: 'Share',
  'Pausa la presentación para cambiar el destino.': 'Pause the presentation to change the target.',
  'Comparte la contraseña por separado.': 'Share the password separately.',
  'Invita a tus ponentes y elige qué compartir desde la sala.':
    'Invite speakers and choose what to share from the room.',
  ', comparte el enlace en privado y pulsa Elegir destino. Cambiar destino pausa los clics hasta que reanudes.':
    ', share the link privately and click Choose target. Changing the target pauses clicks until you resume.',
  Espacio: 'Space',
  'Renovar permisos': 'Refresh permissions',
  'Permisos del equipo': 'Device permissions',
  'Tras actualizar, macOS puede guardar los permisos de una versión anterior.':
    'After an update, macOS may keep permissions for a previous version.',
  'Para mostrar vistas previas y enviar clics a otras aplicaciones se necesitan estos permisos.':
    'ShadowClick needs these permissions to show previews and send clicks to other apps.',
  'Grabación de pantalla': 'Screen Recording',
  Accesibilidad: 'Accessibility',
  'Error al comprobar': 'Check failed',
  'Requiere una sesión X11': 'Requires an X11 session',
  'Sin solicitud adicional': 'No additional prompt',
  Permitido: 'Allowed',
  'Sin acceso': 'No access',
  Ajustes: 'Open settings',
  'Primero reinicia la app. Si sigue sin acceso, quita ShadowClick con − en Ajustes. Usa + para añadirla desde Aplicaciones y activa el permiso.':
    'Restart the app first. If access is still blocked, remove ShadowClick with − in Settings. Use + to add it from Applications and enable access.',
  'Reiniciar ShadowClick': 'Restart ShadowClick',
  Volver: 'Back',
  '¿Ya los activaste?': 'Already enabled?',
  'Solicitar permisos': 'Request access',
  Continuar: 'Continue',
  'Para unirte no necesitas permisos.': 'You can join without permissions.',
  'No se pudieron leer las vistas previas. Revisa los permisos.':
    'Could not load previews. Check permissions.',
  'Activa la ventana y deja el puntero sobre las diapositivas.':
    'Focus the window and leave the pointer on the slides.',
  'Deja el puntero sobre la presentación en la pantalla elegida.':
    'Leave the pointer on the slides on the selected display.',
  '¿Dónde recibir clics?': 'Where should clicks go?',
  Actualizar: 'Refresh',
  'Clic y flecha izquierda. Vistas previas privadas.':
    'Click and left arrow. Previews stay private.',
  Pantalla: 'Screen',
  'Otro espacio': 'Other Space',
  'Buscando…': 'Searching…',
  'Sin vistas previas disponibles': 'No previews available',
  'Abre el destino, revisa los permisos y pulsa Actualizar.':
    'Open the target, check permissions and refresh.',
  'Revisar permisos': 'Review permissions',
  Conexión: 'Connection',
  'Internet · Automática': 'Internet · Automatic',
  'Red local ·': 'Local network ·',
  'Este equipo': 'This computer',
  'Probando localhost.run': 'Trying localhost.run',
  'Probando Cloudflare': 'Trying Cloudflare',
  'Cloudflare y, si falla, localhost.run · Cifrado':
    'Cloudflare with localhost.run fallback · Encrypted',
  'Solo en tu red. Sin túnel externo.': 'Local network only. No external tunnel.',
  'Selecciona un destino': 'Choose a target',
  Pausar: 'Pause',
  Reanudar: 'Resume',
  'Envía un clic para avanzar': 'Send a click to advance',
  '¡Primer clic!': 'First click!',
  'Ahora puede probar otro ponente': 'Now another speaker can try',
  'Tu turno': 'Your turn',
  'Prueba la barra espaciadora en el mando': 'Try the space bar on the remote',
  'Fin del ensayo': 'End of practice',
  'Envía un clic para volver al inicio': 'Send a click to start again',
  'El clic llegó tarde o coincidió con otro. Pide otro clic.':
    'The click was late or overlapped another. Ask for another click.',
  'Espera a que se active el botón y vuelve a pulsar.':
    'Wait for the button to light up and try again.',
  'Activa la presentación y deja el puntero sobre ella.':
    'Focus the presentation and leave the pointer on it.',
  'El anfitrión debe activar la presentación.': 'The host needs to focus the presentation.',
  'Activa la ventana elegida y deja el puntero quieto sobre la diapositiva.':
    'Focus the selected window and hold the pointer still on a slide.',
  'El anfitrión debe revisar la ventana y el puntero.':
    'The host needs to check the window and pointer.',
  'Deja el puntero quieto sobre la presentación en la pantalla elegida.':
    'Hold the pointer still on the slides on the selected screen.',
  'El anfitrión debe revisar la pantalla y el puntero.':
    'The host needs to check the screen and pointer.',
  'Revisa Accesibilidad y Grabación de pantalla.': 'Check Accessibility and Screen Recording.',
  'El anfitrión debe revisar sus permisos.': 'The host needs to check permissions.',
  'Se perdió la conexión con la sala.': 'Lost connection to the room.',
  'La sala alcanzó el límite de dos horas.': 'The room reached its two-hour limit.',
  'No se pudo conectar al túnel. Revisa que la sala siga abierta.':
    'Could not reach the tunnel. Check that the room is still open.',
  'Se requiere una invitación de escritorio': 'A desktop invitation is required',
  'No se pudo conectar. Revisa tu red y el código.':
    'Could not connect. Check the network and code.',
  'Se interrumpió la admisión. Las conexiones activas siguen disponibles.':
    'Admissions interrupted. Existing connections remain available.',
  'No encontramos la sala. Revisa el código.': 'Room not found. Check the code.',
  'Reconectando la sala…': 'Reconnecting…',
  'Se agotó el tiempo de espera.': 'Connection timed out.',
  'No se pudo verificar la conexión.': 'Could not verify the connection.',
  'El código de seguridad no coincide.': 'The security code does not match.',
  'Clic bloqueado. ': 'Click blocked. ',
  'No pudimos enviar el clic al destino.': 'Could not send the click to the target.',
  'Clic bloqueado. Revisa el destino o espera tu turno.':
    'Click blocked. Check the target or wait your turn.',
  'No se pudo activar el destino.': 'Could not activate the target.',
  'Elige un destino.': 'Choose a target.',
  'Para presentar en Linux inicia una sesión X11.': 'Use an X11 session to present on Linux.',
  'El destino ya no está disponible. Actualiza la lista.': 'Target unavailable. Refresh the list.',
  'No pudimos identificar este monitor de forma segura.': 'Could not safely identify this display.',
  'No se pudo vincular la ventana. Comprueba los permisos del sistema.':
    'Could not link the window. Check system permissions.',
  'Selecciona de nuevo el destino.': 'Select the target again.',
  'El atajo de emergencia no está disponible. Libéralo.': 'Free up the emergency shortcut first.',
  'No pudimos abrir la presentación. Revisa el enlace y los permisos de acceso.':
    'Could not open the deck. Check the link and permissions.',
  'La sesión se cerró.': 'The session closed.',
}
