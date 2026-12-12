import { messages } from '../i18n';

/** Textos de las comprobaciones de refuerzo (CAA, MTA-STS, TLS-RPT, BIMI, security.txt, cookies). */
export const HARDENING_MSG = messages({
  es: {
    noProblems: 'Sin problemas.',
    caaOkTitle: 'Solo ciertas autoridades pueden emitir tu certificado (CAA)',
    caaOkDetail: (list: string) => `Autorizadas: ${list}.`,
    caaMissingTitle: 'Cualquier autoridad puede emitir certificados para tu dominio (falta CAA)',
    caaMissingDetail:
      'No hay registro CAA: no indicas qué empresas pueden emitir certificados SSL para tu web.',
    caaMissingRisk:
      'Si alguien engaña a una autoridad poco rigurosa, podría conseguir un certificado válido de tu dominio y suplantar tu web.',
    mtaStsMissingTitle: 'El correo que recibes puede viajar sin cifrar (falta MTA-STS)',
    mtaStsMissingDetail:
      'Sin MTA-STS, quien te envía correo no está obligado a usar una conexión cifrada y verificada con tus servidores.',
    mtaStsRisk:
      'En la red, un atacante podría forzar que los correos que recibes viajen sin cifrar y leerlos.',
    mtaStsOkTitle: 'El correo que recibes viaja siempre cifrado (MTA-STS)',
    mtaStsOkDetail: (mx: string) => `Política en modo "enforce" para: ${mx}.`,
    mtaStsTestingTitle: 'MTA-STS está en modo prueba',
    mtaStsTestingDetail: (mode: string) =>
      `La política está en modo "${mode}": informa de problemas, pero no obliga a cifrar.`,
    mtaStsBrokenTitle: 'El registro MTA-STS existe, pero la política no se puede leer',
    mtaStsBrokenDetail: (url: string) =>
      `No hemos podido leer una política válida en ${url}. Los remitentes la ignoran.`,
    mtaStsMismatchTitle: 'La política MTA-STS no incluye todos tus servidores de correo',
    mtaStsMismatchDetail: (list: string) => `Servidores que no aparecen en la política: ${list}.`,
    mtaStsMismatchRisk:
      'En modo "enforce", el correo dirigido a esos servidores se puede rechazar y perderías mensajes.',
    tlsRptOkTitle: 'Recibes informes de problemas de cifrado del correo (TLS-RPT)',
    tlsRptOkDetail: (to: string) => `Los informes llegan a: ${to}.`,
    tlsRptMissingTitle: 'No recibes informes de fallos de cifrado del correo (falta TLS-RPT)',
    tlsRptMissingDetail:
      'Si otros servidores no consiguen entregarte correo de forma cifrada, nadie te avisa.',
    tlsRptRisk: 'Los problemas de entrega o los intentos de interceptación pasan desapercibidos.',
    bimiOkTitle: 'Tu logotipo aparece junto a tus correos (BIMI)',
    bimiOkDetail: 'Gmail, Yahoo y Apple Mail pueden mostrar tu marca en la bandeja de entrada.',
    bimiMissingTitle: 'No publicas tu logotipo para el correo (BIMI, opcional)',
    bimiMissingDetail:
      'BIMI muestra tu logotipo junto a tus correos. Requiere DMARC en "quarantine" o "reject" y, en Gmail, un certificado de marca. Es opcional y no afecta a la nota.',
    bimiRisk:
      'No es un problema de seguridad: solo ayuda a que tus clientes reconozcan tus correos.',
    secTxtOkTitle: 'Publicas cómo avisarte de un fallo de seguridad (security.txt)',
    secTxtOkDetail: (contact: string) => `Contacto: ${contact}.`,
    secTxtMissingTitle: 'No indicas cómo avisarte de un fallo de seguridad (security.txt)',
    secTxtMissingDetail:
      'No hay archivo /.well-known/security.txt con un contacto para avisos de seguridad.',
    secTxtRisk:
      'Quien encuentre un fallo en tu web no sabrá a quién avisar, y puede acabar publicándolo.',
    secTxtExpiredTitle: 'Tu security.txt ha caducado',
    secTxtExpiredDetail: (date: string) =>
      `La fecha "Expires" (${date}) ya ha pasado: los investigadores lo darán por desactualizado.`,
    secTxtNoExpiryTitle: 'A tu security.txt le falta la fecha de caducidad',
    secTxtNoExpiryDetail: 'El estándar exige una línea "Expires" para saber si sigue vigente.',
    cookieOkTitle: 'Las cookies de tu web están bien protegidas',
    cookieOkDetail: (n: number) =>
      `${n === 1 ? 'La cookie lleva' : `Las ${n} cookies llevan`} los atributos de seguridad adecuados.`,
    cookieBadTitle: 'Algunas cookies no están bien protegidas',
    cookieSameSiteTitle: 'Algunas cookies no indican SameSite',
    cookieInsecure: (list: string) => `Sin "Secure" (se pueden enviar sin cifrar): ${list}.`,
    cookieNoHttpOnly: (list: string) =>
      `Cookies de sesión sin "HttpOnly" (un script podría robarlas): ${list}.`,
    cookieNoSameSite: (list: string) =>
      `Sin "SameSite" (los navegadores aplican "Lax" por defecto, pero conviene fijarlo): ${list}.`,
    cookieRisk:
      'Una cookie de sesión robada permite entrar en la cuenta del usuario sin conocer su contraseña.',
  },
  ca: {
    noProblems: 'Cap problema.',
    caaOkTitle: 'Només certes autoritats poden emetre el teu certificat (CAA)',
    caaOkDetail: (list: string) => `Autoritzades: ${list}.`,
    caaMissingTitle: 'Qualsevol autoritat pot emetre certificats per al teu domini (falta CAA)',
    caaMissingDetail:
      'No hi ha registre CAA: no indiques quines empreses poden emetre certificats SSL per al teu web.',
    caaMissingRisk:
      'Si algú enganya una autoritat poc rigorosa, podria aconseguir un certificat vàlid del teu domini i suplantar el teu web.',
    mtaStsMissingTitle: 'El correu que reps pot viatjar sense xifrar (falta MTA-STS)',
    mtaStsMissingDetail:
      "Sense MTA-STS, qui t'envia correu no està obligat a fer servir una connexió xifrada i verificada amb els teus servidors.",
    mtaStsRisk:
      'A la xarxa, un atacant podria forçar que els correus que reps viatgin sense xifrar i llegir-los.',
    mtaStsOkTitle: 'El correu que reps viatja sempre xifrat (MTA-STS)',
    mtaStsOkDetail: (mx: string) => `Política en mode "enforce" per a: ${mx}.`,
    mtaStsTestingTitle: 'MTA-STS està en mode de prova',
    mtaStsTestingDetail: (mode: string) =>
      `La política està en mode "${mode}": informa de problemes, però no obliga a xifrar.`,
    mtaStsBrokenTitle: 'El registre MTA-STS existeix, però la política no es pot llegir',
    mtaStsBrokenDetail: (url: string) =>
      `No hem pogut llegir una política vàlida a ${url}. Els remitents la ignoren.`,
    mtaStsMismatchTitle: 'La política MTA-STS no inclou tots els teus servidors de correu',
    mtaStsMismatchDetail: (list: string) => `Servidors que no apareixen a la política: ${list}.`,
    mtaStsMismatchRisk:
      'En mode "enforce", el correu adreçat a aquests servidors es pot rebutjar i perdries missatges.',
    tlsRptOkTitle: 'Reps informes de problemes de xifratge del correu (TLS-RPT)',
    tlsRptOkDetail: (to: string) => `Els informes arriben a: ${to}.`,
    tlsRptMissingTitle: 'No reps informes de fallades de xifratge del correu (falta TLS-RPT)',
    tlsRptMissingDetail:
      "Si altres servidors no aconsegueixen entregar-te correu de forma xifrada, ningú no t'avisa.",
    tlsRptRisk: "Els problemes d'entrega o els intents d'intercepció passen desapercebuts.",
    bimiOkTitle: 'El teu logotip apareix al costat dels teus correus (BIMI)',
    bimiOkDetail: "Gmail, Yahoo i Apple Mail poden mostrar la teva marca a la safata d'entrada.",
    bimiMissingTitle: 'No publiques el teu logotip per al correu (BIMI, opcional)',
    bimiMissingDetail:
      'BIMI mostra el teu logotip al costat dels teus correus. Requereix DMARC en "quarantine" o "reject" i, a Gmail, un certificat de marca. És opcional i no afecta la nota.',
    bimiRisk:
      'No és un problema de seguretat: només ajuda que els teus clients reconeguin els teus correus.',
    secTxtOkTitle: "Publiques com avisar-te d'una fallada de seguretat (security.txt)",
    secTxtOkDetail: (contact: string) => `Contacte: ${contact}.`,
    secTxtMissingTitle: "No indiques com avisar-te d'una fallada de seguretat (security.txt)",
    secTxtMissingDetail:
      'No hi ha fitxer /.well-known/security.txt amb un contacte per a avisos de seguretat.',
    secTxtRisk:
      'Qui trobi una fallada al teu web no sabrà a qui avisar, i pot acabar publicant-la.',
    secTxtExpiredTitle: 'El teu security.txt ha caducat',
    secTxtExpiredDetail: (date: string) =>
      `La data "Expires" (${date}) ja ha passat: els investigadors el donaran per desactualitzat.`,
    secTxtNoExpiryTitle: 'Al teu security.txt li falta la data de caducitat',
    secTxtNoExpiryDetail: 'L\'estàndard exigeix una línia "Expires" per saber si continua vigent.',
    cookieOkTitle: 'Les galetes del teu web estan ben protegides',
    cookieOkDetail: (n: number) =>
      `${n === 1 ? 'La galeta porta' : `Les ${n} galetes porten`} els atributs de seguretat adequats.`,
    cookieBadTitle: 'Algunes galetes no estan ben protegides',
    cookieSameSiteTitle: 'Algunes galetes no indiquen SameSite',
    cookieInsecure: (list: string) => `Sense "Secure" (es poden enviar sense xifrar): ${list}.`,
    cookieNoHttpOnly: (list: string) =>
      `Galetes de sessió sense "HttpOnly" (un script les podria robar): ${list}.`,
    cookieNoSameSite: (list: string) =>
      `Sense "SameSite" (els navegadors apliquen "Lax" per defecte, però convé fixar-ho): ${list}.`,
    cookieRisk:
      "Una galeta de sessió robada permet entrar al compte de l'usuari sense conèixer-ne la contrasenya.",
  },
  en: {
    noProblems: 'No problems.',
    caaOkTitle: 'Only certain authorities can issue your certificate (CAA)',
    caaOkDetail: (list: string) => `Allowed: ${list}.`,
    caaMissingTitle: 'Any authority can issue certificates for your domain (CAA is missing)',
    caaMissingDetail:
      'There is no CAA record: you do not state which companies may issue SSL certificates for your website.',
    caaMissingRisk:
      'If someone fools a careless authority, they could get a valid certificate for your domain and impersonate your website.',
    mtaStsMissingTitle: 'Email you receive may travel unencrypted (MTA-STS is missing)',
    mtaStsMissingDetail:
      'Without MTA-STS, servers sending you email are not required to use an encrypted, verified connection to your servers.',
    mtaStsRisk:
      'On the network, an attacker could force the email you receive to travel unencrypted and read it.',
    mtaStsOkTitle: 'Email you receive always travels encrypted (MTA-STS)',
    mtaStsOkDetail: (mx: string) => `Policy in "enforce" mode for: ${mx}.`,
    mtaStsTestingTitle: 'MTA-STS is in test mode',
    mtaStsTestingDetail: (mode: string) =>
      `The policy is in "${mode}" mode: it reports problems but does not require encryption.`,
    mtaStsBrokenTitle: 'The MTA-STS record exists, but the policy cannot be read',
    mtaStsBrokenDetail: (url: string) =>
      `We could not read a valid policy at ${url}. Senders ignore it.`,
    mtaStsMismatchTitle: 'The MTA-STS policy does not list all your mail servers',
    mtaStsMismatchDetail: (list: string) => `Servers missing from the policy: ${list}.`,
    mtaStsMismatchRisk:
      'In "enforce" mode, email to those servers can be rejected and you would lose messages.',
    tlsRptOkTitle: 'You receive reports about email encryption problems (TLS-RPT)',
    tlsRptOkDetail: (to: string) => `Reports go to: ${to}.`,
    tlsRptMissingTitle: 'You do not receive email encryption failure reports (TLS-RPT is missing)',
    tlsRptMissingDetail:
      'If other servers cannot deliver email to you over an encrypted connection, nobody tells you.',
    tlsRptRisk: 'Delivery problems or interception attempts go unnoticed.',
    bimiOkTitle: 'Your logo appears next to your emails (BIMI)',
    bimiOkDetail: 'Gmail, Yahoo and Apple Mail can show your brand in the inbox.',
    bimiMissingTitle: 'You do not publish your logo for email (BIMI, optional)',
    bimiMissingDetail:
      'BIMI shows your logo next to your emails. It needs DMARC at "quarantine" or "reject" and, for Gmail, a mark certificate. It is optional and does not affect the grade.',
    bimiRisk: 'It is not a security problem: it only helps customers recognise your emails.',
    secTxtOkTitle: 'You publish how to report a security flaw (security.txt)',
    secTxtOkDetail: (contact: string) => `Contact: ${contact}.`,
    secTxtMissingTitle: 'You do not say how to report a security flaw (security.txt)',
    secTxtMissingDetail:
      'There is no /.well-known/security.txt file with a contact for security reports.',
    secTxtRisk:
      'Whoever finds a flaw in your website will not know whom to tell, and may end up publishing it.',
    secTxtExpiredTitle: 'Your security.txt has expired',
    secTxtExpiredDetail: (date: string) =>
      `The "Expires" date (${date}) has passed: researchers will consider it out of date.`,
    secTxtNoExpiryTitle: 'Your security.txt has no expiry date',
    secTxtNoExpiryDetail: 'The standard requires an "Expires" line to know whether it is current.',
    cookieOkTitle: "Your website's cookies are well protected",
    cookieOkDetail: (n: number) =>
      `${n === 1 ? 'The cookie has' : `The ${n} cookies have`} the right security attributes.`,
    cookieBadTitle: 'Some cookies are not well protected',
    cookieSameSiteTitle: 'Some cookies do not set SameSite',
    cookieInsecure: (list: string) => `Without "Secure" (can be sent unencrypted): ${list}.`,
    cookieNoHttpOnly: (list: string) =>
      `Session cookies without "HttpOnly" (a script could steal them): ${list}.`,
    cookieNoSameSite: (list: string) =>
      `Without "SameSite" (browsers default to "Lax", but it is better to set it): ${list}.`,
    cookieRisk:
      "A stolen session cookie lets someone into the user's account without knowing the password.",
  },
});
