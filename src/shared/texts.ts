import type { Lang } from './languages';

/** Texts that appear on every page. */
export interface SharedTexts {
  theme: string;
  language: string;
  copy: string;
  undo: string;
  redo: string;
  clear: string;
  format: string;
  compact: string;
  copied: string;
  copyFailed: string;
  privacy: string;
  policyTitle: string;
  contact: string;
  policy: string;
  languageFailed: string;
  formatFailed: string;
  menu: string;
  listTitle: string;
  listDescription: string;
}

export const SHARED: Record<Lang, SharedTexts> = {
  it: {
    menu: 'Strumenti',
    listTitle: 'Strumenti per il testo',
    listDescription:
      'Strumenti gratuiti per lavorare con i testi. Funzionano nel tuo browser: niente di ciò che incolli viene inviato.',
    theme: 'Tema scuro',
    language: 'Lingua',
    copy: 'Copia',
    undo: 'Annulla',
    redo: 'Ripeti',
    clear: 'Cancella',
    format: 'Formatta',
    compact: 'Compatta',
    copied: 'Testo copiato.',
    copyFailed: 'Copia non riuscita: il testo è selezionato, premi Ctrl+C o Cmd+C.',
    privacy: 'Il testo viene elaborato nel tuo browser e non viene inviato a nessun server.',
    policyTitle: 'Informativa privacy',
    contact: 'Titolare e contatti:',
    policy: `Cookie: nessuno. Il sito ricorda solo il tema e la lingua che scegli, nella memoria del tuo browser. Puoi cancellarli dalle impostazioni del browser.

Dati tecnici: quando apri una pagina, il server può registrare indirizzo IP, data e ora, pagina richiesta e tipo di browser. Servono solo a far funzionare e proteggere il sito, in base al nostro legittimo interesse. I registri degli accessi sono di norma eliminati dopo circa 5 settimane. Quelli degli errori possono restare più a lungo, finché non vengono sostituiti da registri più recenti.

Non usiamo statistiche, pubblicità o profilazione.

I tuoi diritti: puoi chiedere accesso, rettifica, cancellazione o limitazione dei tuoi dati, opporti al loro uso e presentare reclamo all'autorità per la protezione dei dati.

Ultimo aggiornamento: 29 dicembre 2026.`,
    languageFailed:
      'Cambio lingua non riuscito: controlla la connessione. Se non basta, copia il testo e ricarica la pagina.',
    formatFailed: 'Formattazione non riuscita: il testo ha un errore o un valore troppo lungo.',
  },
  en: {
    menu: 'Tools',
    listTitle: 'Text tools',
    listDescription: 'Free tools for working with text. They run in your browser: nothing you paste is sent.',
    theme: 'Dark theme',
    language: 'Language',
    copy: 'Copy',
    undo: 'Undo',
    redo: 'Redo',
    clear: 'Clear',
    format: 'Format',
    compact: 'Compact',
    copied: 'Text copied.',
    copyFailed: 'Could not copy: the text is selected, press Ctrl+C or Cmd+C.',
    privacy: 'Your text is processed in your browser and is not sent to any server.',
    policyTitle: 'Privacy notice',
    contact: 'Data controller and contact:',
    policy: `Cookies: none. The site only remembers the theme and language you choose, in your browser's storage. You can delete them in your browser settings.

Technical data: when you open a page, the server may record your IP address, the date and time, the page requested and your browser type. This is used only to run and protect the site, based on our legitimate interest. Access logs are normally deleted after about 5 weeks. Error logs may stay longer, until newer logs replace them.

We do not use analytics, advertising or profiling.

Your rights: you can ask to access, correct, delete or restrict your data, object to its use, and lodge a complaint with your data protection authority.

Last updated: 29 December 2026.`,
    languageFailed:
      'Could not change language: check your connection. If that does not help, copy your text and reload the page.',
    formatFailed: 'Could not format: the text has a mistake or a value that is too long.',
  },
  es: {
    menu: 'Herramientas',
    listTitle: 'Herramientas de texto',
    listDescription:
      'Herramientas gratuitas para trabajar con textos. Funcionan en tu navegador: no se envía nada de lo que pegas.',
    theme: 'Tema oscuro',
    language: 'Idioma',
    copy: 'Copiar',
    undo: 'Deshacer',
    redo: 'Rehacer',
    clear: 'Borrar',
    format: 'Formatear',
    compact: 'Compactar',
    copied: 'Texto copiado.',
    copyFailed: 'No se pudo copiar: el texto está seleccionado, pulsa Ctrl+C o Cmd+C.',
    privacy: 'El texto se procesa en tu navegador y no se envía a ningún servidor.',
    policyTitle: 'Aviso de privacidad',
    contact: 'Responsable y contacto:',
    policy: `Cookies: ninguna. El sitio solo recuerda el tema y el idioma que eliges, en la memoria de tu navegador. Puedes borrarlos en la configuración del navegador.

Datos técnicos: cuando abres una página, el servidor puede registrar la dirección IP, la fecha y la hora, la página solicitada y el tipo de navegador. Solo sirven para hacer funcionar y proteger el sitio, sobre la base de nuestro interés legítimo. Los registros de acceso se eliminan normalmente después de unas 5 semanas. Los de errores pueden permanecer más tiempo, hasta que otros más recientes los sustituyan.

No usamos estadísticas, publicidad ni elaboración de perfiles.

Tus derechos: puedes solicitar el acceso, la rectificación, la supresión o la limitación de tus datos, oponerte a su uso y presentar una reclamación ante la autoridad de protección de datos.

Última actualización: 29 de diciembre de 2026.`,
    languageFailed:
      'No se pudo cambiar el idioma: comprueba la conexión. Si no basta, copia el texto y recarga la página.',
    formatFailed: 'No se pudo formatear: el texto tiene un error o un valor demasiado largo.',
  },
  fr: {
    menu: 'Outils',
    listTitle: 'Outils de texte',
    listDescription:
      "Des outils gratuits pour travailler sur vos textes. Ils fonctionnent dans votre navigateur : rien de ce que vous collez n'est envoyé.",
    theme: 'Thème sombre',
    language: 'Langue',
    copy: 'Copier',
    undo: 'Annuler',
    redo: 'Rétablir',
    clear: 'Effacer',
    format: 'Formater',
    compact: 'Compacter',
    copied: 'Texte copié.',
    copyFailed: 'Échec de la copie : le texte est sélectionné, appuyez sur Ctrl+C ou Cmd+C.',
    privacy: "Le texte est traité dans votre navigateur et n'est envoyé à aucun serveur.",
    policyTitle: 'Politique de confidentialité',
    contact: 'Responsable du traitement et contact :',
    policy: `Cookies : aucun. Le site retient seulement le thème et la langue que vous choisissez, dans la mémoire de votre navigateur. Vous pouvez les effacer dans les paramètres du navigateur.

Données techniques : lorsque vous ouvrez une page, le serveur peut enregistrer l'adresse IP, la date et l'heure, la page demandée et le type de navigateur. Elles servent uniquement à faire fonctionner et à protéger le site, sur la base de notre intérêt légitime. Les journaux d'accès sont normalement supprimés après environ 5 semaines. Les journaux d'erreurs peuvent rester plus longtemps, jusqu'à ce que des journaux plus récents les remplacent.

Nous n'utilisons ni statistiques, ni publicité, ni profilage.

Vos droits : vous pouvez demander l'accès, la rectification, l'effacement ou la limitation de vos données, vous opposer à leur utilisation et introduire une réclamation auprès de l'autorité de protection des données.

Dernière mise à jour : 29 décembre 2026.`,
    languageFailed:
      'Impossible de changer de langue : vérifiez votre connexion. Si cela ne suffit pas, copiez votre texte et rechargez la page.',
    formatFailed: 'Échec du formatage : le texte contient une erreur ou une valeur trop longue.',
  },
  de: {
    menu: 'Werkzeuge',
    listTitle: 'Textwerkzeuge',
    listDescription:
      'Kostenlose Werkzeuge für Texte. Sie laufen in deinem Browser: Nichts, was du einfügst, wird gesendet.',
    theme: 'Dunkles Design',
    language: 'Sprache',
    copy: 'Kopieren',
    undo: 'Rückgängig',
    redo: 'Wiederholen',
    clear: 'Löschen',
    format: 'Formatieren',
    compact: 'Komprimieren',
    copied: 'Text kopiert.',
    copyFailed: 'Kopieren fehlgeschlagen: Der Text ist markiert, drücke Strg+C oder Cmd+C.',
    privacy: 'Der Text wird in deinem Browser verarbeitet und an keinen Server gesendet.',
    policyTitle: 'Datenschutzhinweise',
    contact: 'Verantwortlicher und Kontakt:',
    policy: `Cookies: keine. Die Website merkt sich nur das gewählte Design und die Sprache im Speicher deines Browsers. Du kannst beides in den Browsereinstellungen löschen.

Technische Daten: Wenn du eine Seite öffnest, kann der Server IP-Adresse, Datum und Uhrzeit, die aufgerufene Seite und den Browsertyp speichern. Sie dienen nur dem Betrieb und Schutz der Website auf Grundlage unseres berechtigten Interesses. Zugriffsprotokolle werden normalerweise nach etwa 5 Wochen gelöscht. Fehlerprotokolle können länger bestehen bleiben, bis neuere Protokolle sie ersetzen.

Wir verwenden keine Statistiken, keine Werbung und kein Profiling.

Deine Rechte: Du kannst Auskunft, Berichtigung, Löschung oder Einschränkung der Verarbeitung deiner Daten verlangen, der Verwendung widersprechen und dich bei der Datenschutzbehörde beschweren.

Letzte Aktualisierung: 29. Dezember 2026.`,
    languageFailed:
      'Die Sprache konnte nicht geändert werden: Prüfe die Verbindung. Wenn das nicht hilft, kopiere deinen Text und lade die Seite neu.',
    formatFailed: 'Formatieren fehlgeschlagen: Der Text enthält einen Fehler oder einen zu langen Wert.',
  },
};
