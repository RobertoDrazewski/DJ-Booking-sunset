// Información y políticas: condiciones para quien contrata un DJ y para los DJs de la cartera.
// Cada sección: id (ancla), title, items [{ i: ícono, t: título, d: texto }]. Las preguntas frecuentes van en faq [{ q, a }].

const es = {
  title: 'Información y condiciones',
  sub: 'Cómo funciona la plataforma, las condiciones para quien contrata y para los DJs, y las respuestas a las consultas más habituales.',
  links: { empresas: 'Para quien contrata', djs: 'Para DJs', cancelacion: 'Cancelaciones', derechos: 'Derechos de autor', faq: 'Preguntas frecuentes' },
  sections: [
    {
      id: 'empresas', title: 'Para quien contrata un DJ',
      items: [
        { i: 'calendar', t: 'Elija la fecha', d: 'Indique la fecha, el lugar, la cantidad de invitados y el horario. Si hay un DJ disponible, la fecha figura como disponible en el calendario.' },
        { i: 'headphones', t: 'Le proponemos el DJ indicado', d: 'Entre los DJs de nuestra cartera le proponemos el más adecuado para su evento. Usted puede ver sus fotos, su estilo y su biografía en esta web.' },
        { i: 'mail', t: 'Comunicación dentro de la web', d: 'Cada pedido tiene su propia conversación privada dentro de la web. Allí coordinamos los detalles, sin intercambiar datos personales por fuera.' },
        { i: 'speaker', t: 'Equipo propio', d: 'Cada DJ se presenta con su propio equipo: 500 W de potencia total como mínimo, parlantes de 15 pulgadas y mezcladora, controlador o computadora.' },
      ],
    },
    {
      id: 'djs', title: 'Para DJs de la cartera',
      items: [
        { i: 'form', t: 'Alta y perfil', d: 'Se registra con fotos, biografía y los datos de su equipo. Su nombre, fotos, biografía e Instagram se muestran en la web; su teléfono y su correo los ve solo la organización.' },
        { i: 'calendar', t: 'Elige los eventos', d: 'Usted elige a qué eventos postularse. La tarifa por hora figura en cada fecha, antes de postularse. Si más de un DJ se postula al mismo evento, la organización elige.' },
        { i: 'clock', t: 'Pago por hora', d: 'Se abona el horario del evento. El armado y la prueba de sonido forman parte del trabajo y no se computan en el pago.' },
        { i: 'check', t: 'Facturación', d: 'Todos los DJs inscriptos deben poder emitir, como mínimo, factura de monotributista. La actividad se desarrolla en regla, con la documentación que corresponde.' },
      ],
    },
    {
      id: 'cancelacion', title: 'Cancelaciones',
      items: [
        { i: 'lock', t: 'Si cancela el DJ', d: 'Un DJ confirmado no puede cancelar el evento. Si lo hace, queda fuera de la cartera y su lugar pasa a los demás DJs. Además, la empresa organizadora puede dejarle una puntuación negativa, lo que fomenta un buen servicio.' },
        { i: 'empresa', t: 'Si cancela quien contrata', d: 'Si cancela la empresa o la persona que contrató, se reintegra el 40 % del valor del servicio. El resto se retiene por la fecha y el DJ reservados, que no pudieron ofrecerse a otros eventos.' },
      ],
    },
    {
      id: 'derechos', title: 'Derechos de autor (SADAIC)',
      items: [
        { i: 'wave', t: 'Poner música no es ilegal', d: 'Los derechos de autor se pagan por la comunicación pública de música, no por pasarla. Lo que cambia es el tipo de evento.' },
        { i: 'lock', t: 'Eventos privados', d: 'En los eventos privados y por invitación, sin entrada ni acceso del público general, la normativa vigente no exige el pago de derechos de autor por la música.' },
        { i: 'fiesta', t: 'Eventos abiertos o con entrada', d: 'Si el evento es abierto al público o con entrada paga, el organizador debe gestionar la licencia ante SADAIC, y el costo depende del tipo de evento. Corre por cuenta del organizador, no del DJ.' },
        { i: 'mail', t: 'Consulta previa', d: 'Si tiene dudas sobre su evento, consúltenos antes de contratar. Esta información es orientativa y no reemplaza el asesoramiento legal.' },
      ],
    },
  ],
  faqTitle: 'Preguntas frecuentes',
  faqEmpresasTitle: 'Si usted contrata',
  faqDjsTitle: 'Si usted es DJ',
  faqEmpresas: [
    { q: '¿Dónde trabajan?', a: 'En cualquier lugar de la provincia de Mendoza. Usted indica la dirección o el nombre del lugar al hacer el pedido.' },
    { q: '¿Cómo elijo al DJ?', a: 'Le proponemos el DJ más adecuado de la cartera según su evento. Puede conocer a los DJs disponibles en la portada de esta web.' },
    { q: '¿Qué equipo trae el DJ?', a: 'Su propio equipo: 500 W de potencia total como mínimo, parlantes de 15 pulgadas y mezcladora, controlador o computadora.' },
    { q: '¿Puede haber más de un evento el mismo día?', a: 'Sí. Cada día admite tantos eventos como DJs disponibles tengamos. Si el calendario muestra el día sin lugar, elija otra fecha.' },
    { q: '¿Qué pasa si cancelo?', a: 'Se reintegra el 40 % del valor del servicio. El resto se retiene por la fecha y el DJ reservados.' },
    { q: '¿Qué pasa si el DJ cancela?', a: 'Un DJ confirmado no puede cancelar. Si lo hace, queda fuera de la cartera y buscamos su reemplazo entre los demás DJs.' },
    { q: '¿Quién paga los derechos de autor?', a: 'En un evento privado y por invitación no corresponden. Si el evento es abierto al público o con entrada paga, corren por cuenta del organizador.' },
    { q: '¿Cómo nos comunicamos?', a: 'A través de una conversación privada dentro de esta web, a la que accede desde el enlace que recibe por correo.' },
  ],
  faqDjs: [
    { q: '¿Cómo me sumo a la cartera?', a: 'Completando su ficha en “Quiero sumarme como DJ”, con fotos, biografía y datos de su equipo. Recibe un código personal para postularse.' },
    { q: '¿Cuánto cobro por evento?', a: 'La tarifa por hora figura en cada fecha, antes de postularse. Se abona el horario del evento; el armado y la prueba de sonido no se computan.' },
    { q: '¿Puedo postularme a varios eventos?', a: 'Sí, a todos los que le interesen. Si hay más de un DJ postulado al mismo evento, la organización elige.' },
    { q: '¿Qué equipo necesito?', a: '500 W de potencia total como mínimo, parlantes de 15 pulgadas y mezcladora, controlador o computadora. Contar con barra propia es un dato que registramos.' },
    { q: '¿Puedo cancelar un evento confirmado?', a: 'No. Si lo hace, queda fuera de la cartera, su lugar pasa a otros DJs y la empresa puede dejarle una puntuación negativa.' },
    { q: '¿Necesito factura?', a: 'Sí. Todos los DJs inscriptos deben poder emitir, como mínimo, factura de monotributista.' },
    { q: '¿Quién ve mis datos?', a: 'En la web se muestran su nombre, fotos, biografía e Instagram. Su teléfono, correo y equipo los ve solo la organización.' },
    { q: '¿Quién paga los derechos de autor?', a: 'El organizador, y solo cuando el evento es abierto al público o con entrada paga. En eventos privados no corresponden.' },
  ],
};

const en = {
  title: 'Information and terms',
  sub: 'How the platform works, the terms for clients and for DJs, and answers to the most common questions.',
  links: { empresas: 'For clients', djs: 'For DJs', cancelacion: 'Cancellations', derechos: 'Copyright', faq: 'FAQ' },
  sections: [
    {
      id: 'empresas', title: 'For clients hiring a DJ',
      items: [
        { i: 'calendar', t: 'Choose the date', d: 'Tell us the date, venue, number of guests and times. If a DJ is available, the date shows as available in the calendar.' },
        { i: 'headphones', t: 'We propose the right DJ', d: 'From our roster we propose the best fit for your event. You can see their photos, style and biography on this website.' },
        { i: 'mail', t: 'Communication on the website', d: 'Every request has its own private conversation on the website. This is where we coordinate the details, without exchanging personal data elsewhere.' },
        { i: 'speaker', t: 'Own equipment', d: 'Each DJ brings their own equipment: at least 500 W of total power, 15-inch speakers and a mixer, controller or computer.' },
      ],
    },
    {
      id: 'djs', title: 'For roster DJs',
      items: [
        { i: 'form', t: 'Sign-up and profile', d: 'You register with photos, a biography and your equipment details. Your name, photos, biography and Instagram are shown on the website; your phone and email are seen only by the organisation.' },
        { i: 'calendar', t: 'You choose the events', d: 'You choose which events to apply to. The hourly rate is shown on each date, before you apply. If more than one DJ applies to the same event, the organisation chooses.' },
        { i: 'clock', t: 'Paid by the hour', d: 'You are paid for the event hours. Set-up and sound check are part of the work and are not counted in the payment.' },
        { i: 'check', t: 'Invoicing', d: 'All registered DJs must be able to issue, at a minimum, a monotributista invoice. The activity is carried out lawfully, with the proper documentation.' },
      ],
    },
    {
      id: 'cancelacion', title: 'Cancellations',
      items: [
        { i: 'lock', t: 'If the DJ cancels', d: 'A confirmed DJ cannot cancel the event. If they do, they are removed from the roster and their place goes to the other DJs. The hiring company may also leave a negative rating, which encourages good service.' },
        { i: 'empresa', t: 'If the client cancels', d: 'If the company or person who hired cancels, 40% of the service value is refunded. The rest is retained for the reserved date and DJ, which could not be offered to other events.' },
      ],
    },
    {
      id: 'derechos', title: 'Copyright (SADAIC)',
      items: [
        { i: 'wave', t: 'Playing music is not illegal', d: 'Copyright fees are paid for the public communication of music, not for playing it. What changes is the type of event.' },
        { i: 'lock', t: 'Private events', d: 'For private, invitation-only events, with no ticket or general public access, current regulations do not require copyright fees for the music.' },
        { i: 'fiesta', t: 'Open or ticketed events', d: 'If the event is open to the public or has a paid entrance, the organiser must obtain the licence from SADAIC, and the cost depends on the type of event. It is the organiser’s responsibility, not the DJ’s.' },
        { i: 'mail', t: 'Ask beforehand', d: 'If you have doubts about your event, ask us before hiring. This information is a guide and does not replace legal advice.' },
      ],
    },
  ],
  faqTitle: 'Frequently asked questions',
  faqEmpresasTitle: 'If you are hiring',
  faqDjsTitle: 'If you are a DJ',
  faqEmpresas: [
    { q: 'Where do you work?', a: 'Anywhere in the province of Mendoza. You give us the address or the name of the venue when you make the request.' },
    { q: 'How do I choose the DJ?', a: 'We propose the most suitable DJ from the roster for your event. You can meet the available DJs on the home page of this website.' },
    { q: 'What equipment does the DJ bring?', a: 'Their own: at least 500 W of total power, 15-inch speakers and a mixer, controller or computer.' },
    { q: 'Can there be more than one event on the same day?', a: 'Yes. Each day takes as many events as we have available DJs. If the calendar shows the day as full, pick another date.' },
    { q: 'What happens if I cancel?', a: '40% of the service value is refunded. The rest is retained for the reserved date and DJ.' },
    { q: 'What happens if the DJ cancels?', a: 'A confirmed DJ cannot cancel. If they do, they are removed from the roster and we find a replacement among the other DJs.' },
    { q: 'Who pays the copyright fees?', a: 'None apply to a private, invitation-only event. If the event is open to the public or ticketed, they are the organiser’s responsibility.' },
    { q: 'How do we communicate?', a: 'Through a private conversation on this website, which you reach from the link you receive by email.' },
  ],
  faqDjs: [
    { q: 'How do I join the roster?', a: 'By completing your profile under “I want to join as a DJ”, with photos, a biography and your equipment details. You receive a personal code to apply.' },
    { q: 'How much do I earn per event?', a: 'The hourly rate is shown on each date, before you apply. You are paid for the event hours; set-up and sound check are not counted.' },
    { q: 'Can I apply to several events?', a: 'Yes, to all that interest you. If more than one DJ applies to the same event, the organisation chooses.' },
    { q: 'What equipment do I need?', a: 'At least 500 W of total power, 15-inch speakers and a mixer, controller or computer. Having your own booth is something we record.' },
    { q: 'Can I cancel a confirmed event?', a: 'No. If you do, you are removed from the roster, your place goes to other DJs and the company may leave a negative rating.' },
    { q: 'Do I need to invoice?', a: 'Yes. All registered DJs must be able to issue, at a minimum, a monotributista invoice.' },
    { q: 'Who sees my data?', a: 'The website shows your name, photos, biography and Instagram. Your phone, email and equipment are seen only by the organisation.' },
    { q: 'Who pays the copyright fees?', a: 'The organiser, and only when the event is open to the public or ticketed. They do not apply to private events.' },
  ],
};

export const INFO = { es, en };
export const INFO_LINKS = ['empresas', 'djs', 'cancelacion', 'derechos', 'faq'];
