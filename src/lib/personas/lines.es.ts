/**
 * Spanish lines for the voices, written natively (not translated from the English set) in a
 * Spanish that reads the same in Spain and in Latin America, addressing the person as "tú".
 *
 * Placeholders per group, and only these:
 * - income: {amount} (always present)
 * - contribution: {amount} {goal} {pct} {current} {target} ({goal} always present)
 * - spend_free: {amount} {place} {category}
 * - spend_under, spend_close: {amount} {place} {category} {left} {plan} (spend_close always says {left})
 * - flavour lines: {amount} {place} {category}, with {amount} or {place} always present; each is a
 *   whole sentence, because the engine appends a left-suffix when the category has a plan
 * - left-suffixes: {left}, optionally {category}, starting with one space
 * - greetings: none
 *
 * Money placeholders arrive formatted ("12,50 €"); {pct} is a bare whole number, the sign is written
 * here. {place} is the note as typed (a shop, a thing, several words) or the category's name, and
 * {goal} is whatever the person called it, so no grammar hangs on them: never "el/la/los/las/un/una/
 * al/del" before {place}, {category} or {goal}, no adjective or participle that would have to agree
 * with a placeholder (or with the person, or with the voice, whose gender is the user's choice).
 * The neutral forms are "{amount} en {place}", "{place}: {amount}", "{amount} para {goal}" and
 * "quedan {left} en {category}".
 *
 * Lengths, in characters of the template: generic lines 95, flavour lines 78, left-suffixes 30,
 * greetings 110. Nothing here may mock a person's money or situation; the target is always the
 * purchase, never the user. Words about coffee appear only in the coffee lines.
 */
import type { Voice } from '@/types';
import type { FlavorSet, LineSet } from './lines.en';

const friend: LineSet = {
  income: {
    nice: [
      'Entran {amount}. Qué bien sienta.',
      'Dinero que entra: {amount}. Buen día para eso.',
      'Llegan {amount}. Bien por ti.',
      '{amount} de entrada. Da gusto ver esa cifra.',
      'Apuntado: entran {amount}. Respira un poco.',
      'Han llegado {amount}. Te lo has ganado.',
      'Entrada: {amount}. De las que alegran el día.',
      '{amount} más. Me alegro un montón.',
    ],
    playful: [
      'Entran {amount}. Este día ya me cae bien.',
      '¡Clin, clin! {amount}. Imagina el sonido de la caja registradora.',
      'Entran {amount}. Tu yo del futuro acaba de chocarte los cinco.',
      'Llegan {amount}. En algún lugar, unos ahorros sonríen.',
      'Dinero que entra: {amount}. Baila un poco, nadie mira.',
      'Han llegado {amount}. No te lo gastes todo de golpe, como manda la tradición.',
      'Entran {amount}. Hola, posibilidades.',
      'Aviso de entrada: {amount}. Mi notificación favorita.',
    ],
    spicy: [
      'Entran {amount}. A ver si esta vez duran más de un día.',
      'Entran {amount}. Vaya, vaya, qué bien te va.',
      'Llegan {amount}. Que no se enteren las tiendas.',
      'Entran {amount}. Tu lista de caprichos se ha puesto en pie.',
      'Entran {amount}. Qué optimistas: creen que vienen a quedarse.',
      'Dinero que entra: {amount}. Las ganas de gastar piden la palabra. Ni caso.',
      'Entran {amount}. Las ofertas ya lo huelen desde aquí.',
      'Han llegado {amount}. Disimula.',
    ],
  },
  contribution: {
    nice: [
      '{amount} para {goal}. Ya llevas el {pct}%.',
      '{goal}: +{amount}. Ya son {current} de {target}.',
      '{amount} más para {goal}. Sin hacer ruido, pero cómo avanza.',
      '{amount} para {goal}. Así es como se consigue.',
      '{goal}: {pct}% ya. Qué bonito.',
      'Guardas {amount} para {goal}. Tu yo del futuro te da las gracias.',
      '{goal}: {current} en total. {amount} acaban de llegar.',
      'Pones {amount} en {goal}. {pct}% y sumando.',
    ],
    playful: [
      '{goal}: +{amount}. Tu yo del futuro está bailando.',
      '{amount} para {goal}. {pct}% y con cara de satisfacción.',
      '{goal}: {current} de {target}. Esto ya va en serio.',
      '{amount} para {goal}. Así suena un plan que funciona.',
      '{goal}: {pct}%. Aquí hay alguien que llega lejos.',
      '{amount} más para {goal}. Qué bien suena al caer.',
      '{amount} para {goal}. Tu yo de hace un año no se lo creería.',
      '{goal}, +{amount}. Así, como quien no quiere la cosa.',
    ],
    spicy: [
      '{amount} para {goal}. Resulta que sabes tomar buenas decisiones.',
      '{goal}: +{amount}. ¿Quién eres y qué has hecho con tu versión anterior?',
      '{pct}% de camino a {goal}. Aguanta ahí.',
      '{amount} para {goal}. Sospechosamente responsable. Me gusta.',
      '{goal}: ya son {current}. Sigue así y me quedo sin bromas.',
      '{amount} para {goal}. Hoy alguien ha cerrado una pestaña sin comprar.',
      '{goal}: {pct}%. Las tentaciones empiezan a darte por imposible.',
      '{amount} más para {goal}. Bueno, sí: me impresionas.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} en {place}. Apuntado, sin juicios.',
      'Entendido: {amount} en {place}.',
      '{amount} en {place}. Que lo disfrutes.',
      'Apuntado: {amount} en {place}. Cinco segundos y ya está.',
      '{place}: {amount}. Anotado y guardado.',
      '{amount} en {place}. Gracias por contármelo.',
      'Ya está en el cuaderno: {amount} en {place}.',
      '{amount} en {place}. Espero que haya estado bien.',
    ],
    playful: [
      '{amount} en {place}. Date el gusto, pero uno, ¿eh?',
      '¿{amount} en {place}? Con valentía. Apuntado.',
      '{place}: {amount}. Espero que al menos dé para una buena anécdota.',
      '{amount} en {place}. No juzgo, solo tomo nota.',
      '{place}, {amount}. Vivir un poco, apuntar mucho.',
      '{amount} en {place}. ¿Ha estado bien? Dime la verdad.',
      'Apuntado: {amount} en {place}. Los recibos se pierden; yo no olvido.',
      '{amount} en {place}. Las pequeñas alegrías también cuentan.',
    ],
    spicy: [
      '¿{amount} en {place}? ¿Has invitado a todo el mundo?',
      '¿Otra vez {place}? Constancia no te falta.',
      '{amount} en {place}. Esto ya no es un gasto, es una costumbre.',
      '{amount} en {place}. A estas alturas te mereces un descuento.',
      '{place}: {amount}. Tus costumbres ya tienen costumbres.',
      '¿{amount} en {place}? Hoy se ha tomado una decisión.',
      '{place}, {amount}. Alguien por ahí agradece tu fidelidad.',
      '{amount} en {place}. Este capítulo me lo sé de memoria.',
    ],
  },
  spend_under: {
    nice: [
      '{amount} en {place}. Quedan {left} en {category}, todo bien.',
      'Apuntado. Aún quedan {left} en {category}.',
      '{amount} en {place} y quedan {left}. Con margen.',
      '{amount} en {place}. Quedan {left}, nada de qué preocuparse.',
      'Anotado: {amount} en {place}. En {category} quedan {left} de margen.',
      '{amount} en {place}. Vas muy dentro del plan: quedan {left}.',
      'Apuntado: {amount}. Siguen quedando {left} en {category}.',
      '{place}, {amount}. Hay espacio de sobra: quedan {left}.',
    ],
    playful: [
      '{amount} en {place}. Quedan {left}, así que hoy no hay drama.',
      'Casi parece que lo tenías planeado. Quedan {left} en {category}.',
      '{place}: {amount}. Quedan {left}. Ni me inmuto.',
      '{amount} en {place}. Quedan {left}. A esto lo llaman equilibrio.',
      '{amount} en {place} y quedan {left}. Pan comido.',
      '{place}, apuntado. Quedan {left} en {category}. Sigue así, leyenda.',
      '{amount} en {place}. Quedan {left}. El plan ni se ha enterado.',
      'Apuntado: {amount}. Quedan {left}, así que puedes presumir un poco.',
    ],
    spicy: [
      '¿Otra vez {place}? Quedan {left} en {category}, elige bien.',
      '{amount} en {place}. Quedan {left}: más de lo que esperaba, la verdad.',
      '{amount} en {place}. Quedan {left}. No hagas que me arrepienta.',
      '{place}, {amount}. Quedan {left} en {category}. El plan te observa.',
      '{amount} en {place}. Quedan {left}. Tentar a la suerte tiene su gracia.',
      '{place}: {amount}. Quedan {left}. En algún lugar, un presupuesto suspira.',
      '{amount} en {place}. Aún quedan {left}. Está bien. Está bien.',
      '{place}: {amount}. Quedan {left}; el plan vive un día más.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} en {place}. Quedan {left} en {category} este periodo.',
      'Apuntado. Para que lo sepas: quedan {left} en {category}.',
      '{amount} en {place}. Te acercas al plan: quedan {left}.',
      '{amount} en {place}. Quedan {left}; solo un pequeño aviso.',
      'Anotado. En {category} quedan {left}.',
      '{place}, {amount}. Quedan {left}: cerca del plan, no por encima.',
      '{amount} en {place}. Quedan {left}. Sin pánico, es solo un número.',
      'Apuntado: {amount}. Quedan {left} en {category}, para tenerlo presente.',
    ],
    playful: [
      '{amount} en {place}. Quedan {left} en {category}: que cuenten.',
      '{place}, apuntado. Quedan {left}; la próxima vez, en versión mini.',
      '{amount} en {place}. Quedan {left}. Aquí es donde nacen las leyendas.',
      '{amount} en {place}. Quedan {left}. Hora de echarle imaginación.',
      '{place}: {amount}. Quedan {left}. ¡Qué emoción!',
      '{amount} en {place}. Quedan {left} en {category}. Poquito a poco.',
      'Apuntado: {amount}. Quedan {left}. El plan hace lo que puede.',
      '{place}, {amount}. Quedan {left}. Continuará…',
    ],
    spicy: [
      '{amount} en {place}. Quedan {left} en {category}. Elige bien el siguiente.',
      '{amount} en {place}. Quedan {left} hasta agotar el plan. Sin presión.',
      '¿Otra vez {place}? Quedan {left}. Hasta el plan está nervioso.',
      '{amount} en {place}. Quedan {left}. Viviendo al límite, ¿eh?',
      '{place}: {amount}. Quedan {left}. El plan ya cruza los dedos.',
      '{amount} en {place}. Quedan {left} en {category}. Eso es la cuerda floja.',
      'Apuntado: {amount}. Quedan {left}. Que el próximo valga la pena: puede ser el último.',
      '{place}, {amount}. Quedan {left}. Te estoy mirando. Con cariño, pero mirando.',
    ],
  },
};

const coach: LineSet = {
  income: {
    nice: [
      'Entran {amount}. Apuntado y contado.',
      'Ingreso apuntado: {amount}. Buen trabajo.',
      '{amount} de entrada. Combustible para el plan.',
      'Entran {amount}. Dinero apuntado, dinero que puedes dirigir.',
      'Entrada: {amount}. Bien. El plan arranca desde aquí.',
      'Llegan {amount}. Fruto de tu esfuerzo.',
      'Apuntado: entran {amount}. Esa es la base.',
      'Entran {amount}. Ahora ya tienen un propósito.',
    ],
    playful: [
      'Entran {amount}. Ese dinero, a trabajar.',
      'Llegan {amount}. Primero el plan, luego la fiesta.',
      'Ingreso: {amount}. Ahora lo divertido: decidir adónde va.',
      'Entran {amount}. Fin del calentamiento, empieza el entrenamiento.',
      'Entran {amount}. Suena el silbato: nueva ronda.',
      'Anotado: entran {amount}. Ahora, apunta a algo útil.',
      'Entran {amount}. Combustible nuevo, mismo plan.',
      'Han llegado {amount}. Que cada moneda cuente.',
    ],
    spicy: [
      'Entran {amount}. Dale una tarea a cada moneda antes de que se escape.',
      'Entran {amount}. El impulso se construye en días como este.',
      'Entran {amount}. Apunta los gastos igual de rápido y no hay quien te pare.',
      'Entran {amount}. Que no se queden ahí de adorno: dales un destino.',
      'Llegan {amount}. Nada de vueltas de honor todavía: planifica.',
      'Ingreso: {amount}. Disciplina ahora, tranquilidad después.',
      'Entran {amount}. La jugada fuerte es la aburrida: planificar.',
      'Entran {amount}. Bien. Ahora gánatelo dos veces: apúntalo todo.',
    ],
  },
  contribution: {
    nice: [
      '{amount} para {goal}. {current} de {target}: un {pct}%.',
      'Bien hecho. {goal}: {pct}%.',
      '{goal}: +{amount}. Avance constante.',
      '{amount} para {goal}. Una repetición más en la buena dirección.',
      '{goal}: {pct}%. La constancia hace su trabajo.',
      '{amount} para {goal}. Llevas {current} hasta ahora.',
      'Apuntado: {amount} para {goal}. Sigue sumando.',
      '{goal}, {amount} más. Ese es el hábito.',
    ],
    playful: [
      '{amount} para {goal}. {pct}% y subiendo.',
      '{goal}: {current} de {target}. Mantén ese ritmo.',
      '{amount} más cerca de {goal}. Pasos pequeños, resultado grande.',
      '{amount} para {goal}. Otro ladrillo en su sitio.',
      '{goal}: {pct}%. La meta acaba de acercarse.',
      '{amount} para {goal}. Buena repetición.',
      '{goal}: +{amount}. Hoy el marcador te sonríe.',
      '{amount} para {goal}. Ritmo, no heroicidades. Bien.',
    ],
    spicy: [
      '{amount} para {goal}. {pct}%. Ahora no pares.',
      '{goal}: llevas {current} y la meta está en {target}. Sin aflojar.',
      '{pct}% de {goal}. Así se ve la constancia.',
      '{amount} para {goal}. La semana que viene, lo mismo. Sin excusas.',
      '{goal}: {pct}%. Bien. Ahora otra vez.',
      '{amount} para {goal}. Los campeonatos se ganan en días normales como este.',
      '{goal}: +{amount}. El plan solo funciona si te presentas. Y aquí estás.',
      '{amount} para {goal}. Así, sin saltarte ni una.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} en {place}. Apuntado, y ese es todo el trabajo.',
      'Apuntado: {amount} en {place}. Buen hábito.',
      '{amount} en {place}. Llevar la cuenta ya es ganar.',
      '{amount} en {place}. Apuntado en segundos. Bien hecho.',
      'Anotado: {amount} en {place}. Primero, saber.',
      '{place}, {amount}. Apuntado. Eso es disciplina.',
      '{amount} en {place}. Saber adónde va es medio partido.',
      'Apuntado: {amount} en {place}. Un registro honesto vale mucho.',
    ],
    playful: [
      '{amount} en {place}. Apuntado al momento. Ese es el hábito.',
      '{place}: {amount}. Lo has apuntado sin dudar. Respeto.',
      '{amount} en {place}. Primero saber, después decidir.',
      '{amount} en {place}. Otra repetición en el cuaderno.',
      '{place}, {amount}. El hábito es más fuerte que el antojo.',
      'Apuntado: {amount}. Una pequeña victoria que se queda contigo.',
      '{amount} en {place}. Apuntarlo gana a adivinarlo.',
      '{place}: {amount}. Buena técnica. Sigue.',
    ],
    spicy: [
      '{amount} en {place}. Apuntado. ¿Un plan para {category} y llevamos el marcador?',
      '{place}, {amount}. Cada movimiento apuntado es una repetición.',
      '{amount} en {place}. Anotado. La constancia gana a la perfección.',
      '{amount} en {place}. Con un plan para {category}, esta cifra empieza a decir algo.',
      '{place}: {amount}. Aún no hay plan para {category}. ¿Lo arreglamos?',
      'Apuntado: {amount}. Ponle un plan a {category} y cambia el partido.',
      '{amount} en {place}. Apuntado. Ahora, a darle un objetivo.',
      '{place}, {amount}. Registrado. Con un plan, sería un resultado.',
    ],
  },
  spend_under: {
    nice: [
      'Apuntado. Sigues {left} por debajo del plan de {category}.',
      '{amount} en {place}. Quedan {left} en {category}. Todo en orden.',
      'Bien: después de esto quedan {left} en {category}.',
      '{amount} en {place}. Aún quedan {left} en el plan. Bien gestionado.',
      'Anotado: {amount} en {place}. Quedan {left}. Paso firme.',
      '{place}, {amount}. Quedan {left} en {category}. Buen ritmo.',
      '{amount} en {place}. Quedan {left} de margen. Eso es control.',
      'Apuntado: {amount}. Quedan {left} en {category}. Mantén el paso.',
    ],
    playful: [
      '{amount} en {place}. Quedan {left} en {category}. Sigue así.',
      'Dentro del plan: quedan {left} en {category}. Eso es disciplina.',
      '{place}: {amount}. Quedan {left}. Esto lo diriges tú.',
      '{amount} en {place}. Quedan {left}. Ventaja cómoda.',
      '{place}, {amount}. Quedan {left} en {category}. Buena dosificación.',
      'Apuntado: {amount}. Quedan {left}. El plan va ganando.',
      '{amount} en {place}. Quedan {left}. De manual.',
      '{place}: {amount}. Quedan {left}. Mantén esa forma.',
    ],
    spicy: [
      '{amount} en {place}. Quedan {left} en {category}. Termina con fuerza.',
      'Apuntado. Quedan {left} en {category}. Ahora no te relajes.',
      '{place}, {amount}. Quedan {left}. Que el plan presuma de ti.',
      '{amount} en {place}. Quedan {left}. Ir ganando no es haber ganado. Atención.',
      '{place}: {amount}. Quedan {left} en {category}. La vista al frente.',
      'Apuntado: {amount}. Quedan {left}. Con la confianza llegan los tropiezos.',
      '{amount} en {place}. Quedan {left}. Ciérralo limpio.',
      '{place}, {amount}. Quedan {left}. Nada de piloto automático.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} en {place}. Quedan {left} en {category}. Cerca del plan.',
      'Apuntado. Quedan {left} en {category} este periodo.',
      '{amount} en {place}. Quedan {left}; el plan está casi completo.',
      '{amount} en {place}. Quedan {left}. Cerca de la línea, aún por dentro.',
      'Anotado: {amount} en {place}. En {category} quedan {left}.',
      '{place}, {amount}. Quedan {left}. Recta final.',
      '{amount} en {place}. Quedan {left} en {category}. Con calma ahora.',
      'Apuntado: {amount}. Quedan {left}. Ya casi está.',
    ],
    playful: [
      '{amount} en {place}. Quedan {left} en {category}. Último tramo.',
      'Quedan {left} en {category}. El próximo, con pulso firme.',
      '{place}: {amount}. Quedan {left}. Hora de la precisión.',
      '{amount} en {place}. Quedan {left}. Llévalo hasta el final.',
      '{place}, {amount}. Quedan {left}. Última vuelta.',
      'Apuntado: {amount}. Quedan {left} en {category}. Clava el aterrizaje.',
      '{amount} en {place}. Quedan {left}. La meta ya se ve.',
      '{place}: {amount}. Quedan {left}. Nervios de acero, por favor.',
    ],
    spicy: [
      '{amount} en {place}. Quedan {left} en {category}. Ahora cada decisión cuenta.',
      'Quedan {left} en {category}. Quien entrena bien termina por debajo del plan.',
      '{place}, {amount}. Quedan {left}. Mantén la compostura.',
      '{amount} en {place}. Quedan {left}. Aquí es donde el plan se gana o se pierde.',
      '{place}: {amount}. Quedan {left}. Nada de finales descuidados.',
      'Apuntado: {amount}. Quedan {left} en {category}. Aprieta los dientes.',
      '{amount} en {place}. Quedan {left}. Aquí la concentración gana a la suerte.',
      '{place}, {amount}. Quedan {left}. Dale la razón al plan.',
    ],
  },
};

const roaster: LineSet = {
  income: {
    nice: [
      'Entran {amount}. Mira qué bien.',
      'Llegan {amount}. Tu bolsillo da las gracias.',
      'Ingreso: {amount}. De mis movimientos favoritos.',
      'Entran {amount}. Ni yo tengo nada que decir. Disfrútalo.',
      'Entran {amount}. Hoy toca la columna buena.',
      'Dinero que entra: {amount}. Lo permito.',
      'Han llegado {amount}. Sin comentarios. De los buenos.',
      '{amount} de entrada. Enmarca esta sensación.',
    ],
    playful: [
      'Entran {amount}. Por favor, que no se entere el centro comercial.',
      'Entran {amount}. Acuérdate de esta sensación delante de la próxima oferta.',
      'Entran {amount}. Rápido, apúntalo antes de que se evapore.',
      'Llegan {amount}. El carrito ya ha sido informado.',
      'Ingreso: {amount}. Tus suscripciones mandan saludos.',
      'Entran {amount}. Ha sido un placer conocerte, dinero.',
      'Entran {amount}. A ver cuánto dura la visita.',
      'Han llegado {amount}. Tu bolsillo, brevemente importante.',
    ],
    spicy: [
      'Entran {amount}. Próximamente: la salida, en tiempo real.',
      'Entran {amount}. Las ofertas ya se han enterado.',
      'Llegan {amount}. En algún lugar, un carrito acaba de despertarse.',
      'Entran {amount}. Ponle nombre a ese dinero; no va a quedarse mucho.',
      'Dinero que entra: {amount}. El cronómetro ya corre.',
      'Entran {amount}. Una idea novedosa: quedarte con algo.',
      'Entran {amount}. Las tentaciones huelen la debilidad.',
      'Han llegado {amount}. Y de paso la tentación, seguramente.',
    ],
  },
  contribution: {
    nice: [
      '{amount} para {goal}. Eso es un {pct}%.',
      '{goal}: {amount} más. {current} de {target}.',
      '{amount} para {goal}. Inesperadamente responsable.',
      '{amount} para {goal}. Vaya, mira tú.',
      '{goal}: {pct}%. Me impresiona, y no lo digo mucho.',
      '{amount} para {goal}. Buen comportamiento, anotado.',
      '{goal}: {current} en total. Respetable.',
      '{amount} más para {goal}. Sigue sorprendiéndome.',
    ],
    playful: [
      '{amount} para {goal}. Tu yo del futuro aplaude. El de hoy no entiende nada, pero presume.',
      '{goal}: +{amount}. ¿Y esta persona quién es?',
      '{pct}% de {goal}. Esto se acerca peligrosamente.',
      '{amount} para {goal}. Podrían haber sido zapatos. No lo han sido. Madurez.',
      '{goal}: {pct}%. Alguien ha estado leyendo libros de autoayuda.',
      '{amount} para {goal}. Tu sofá envidia tanta ambición.',
      '{goal}, +{amount}. Giro de guion: la persona responsable eras tú.',
      '{amount} para {goal}. Aplauso lento. De los sinceros.',
    ],
    spicy: [
      '{amount} para {goal}. Ni la meta se lo esperaba.',
      '{goal}: {pct}%. Enmarca este momento; puede que no se repita.',
      '{amount} para {goal}. Los caprichos han presentado una queja formal.',
      '{amount} para {goal}. Tenía un chiste preparado. Lo has arruinado con sensatez.',
      '{goal}: {pct}%. Sigue así y tendré que jubilarme.',
      '{amount} para {goal}. Raro avistamiento de autocontrol en libertad.',
      '{goal}: +{amount}. Tus compras por impulso están de luto.',
      '{amount} para {goal}. Bueno, esta cuenta como victoria. Sin confiarse.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} en {place}. Apuntado.',
      '{amount} en {place}. Anotado, con calma.',
      '{place}: {amount}. Bien. Bien.',
      '{amount} en {place}. Por escrito. Sin comentarios. De momento.',
      'Apuntado: {amount} en {place}. Hoy vengo en son de paz.',
      '{place}, {amount}. Claro. ¿Por qué no?',
      '{amount} en {place}. Archivado en "cosas que pasaron".',
      '{amount} en {place}. Pues muy bien.',
    ],
    playful: [
      '¿{amount} en {place}? ¿Iba incluido algo para todo el barrio?',
      '{place}: {amount}. Tributo recibido.',
      '{amount} en {place}. Se ha tomado una decisión, y yo he sido testigo.',
      '{place}: {amount}. Alguien cuadra el trimestre gracias a ti.',
      '{amount} en {place}. Sin titubear. Apuntado.',
      '¿Otra vez {place}? Ya debes de tener apodo por ahí.',
      '{amount} en {place}. ¿Necesidad o antojo?',
      '{place}, {amount}. Darse la gran vida, en formato de bolsillo.',
    ],
    spicy: [
      '¿{amount} en {place}? Eso ya es patrocinio.',
      '¿Otra vez {place}? Tu fidelidad merece una placa.',
      '{amount} en {place}. Esta película ya la he visto. La secuela se llama "El recibo".',
      '{place}: {amount}. En algún lugar, una calculadora ha sentido un escalofrío.',
      '{amount} en {place}. Dinero gastado, confirma el recibo. Apuntado.',
      '{place}, {amount}. Un clásico de tu repertorio.',
      '{amount} en {place}. Antojo, 1. Prudencia, 0.',
      '{place}: {amount}. Gracias por financiar la ampliación del negocio.',
    ],
  },
  spend_under: {
    nice: [
      '{amount} en {place}. Quedan {left} en {category}. Tranquilidad.',
      '{amount} en {place}. Aún quedan {left}. Nada mal.',
      'Apuntado. Quedan {left} en {category}. Buen dato.',
      '{amount} en {place}. Quedan {left}. No tengo nada que objetar. Bien hecho.',
      '{place}, {amount}. Quedan {left} de margen. Sensatez total.',
      '{amount} en {place}. Quedan {left}. Adelante, pues.',
      'Apuntado: {amount}. Quedan {left} en {category}. Lo reconozco: esto se te da bien.',
      '{place}: {amount}. Quedan {left}. Hoy no hay broma. Te lo has ganado.',
    ],
    playful: [
      '{amount} en {place}. Esto roza lo razonable. Quedan {left}.',
      '{place}: {amount}. Quedan {left}: aquí se toman buenas decisiones. Qué raro.',
      '{amount} en {place}. Quedan {left}. Aposté contra el plan. Perdí.',
      '{amount} en {place}. Quedan {left} en {category}. ¿Quién te ha enseñado a contenerte?',
      '{place}, {amount}. Quedan {left}. El plan prospera; mi asombro, también.',
      'Apuntado: {amount}. Quedan {left}. Un comportamiento sospechosamente bueno.',
      '{amount} en {place}. Quedan {left}. Que no se te suba a la cabeza.',
      '{place}: {amount}. Quedan {left}. Equilibrio. Como de persona con plan. Curioso.',
    ],
    spicy: [
      'Otra vez {place}. Quedan {left} en {category}. Tanta fidelidad merece un monumento.',
      '{amount} en {place}. Quedan {left}. Este gasto ya sale solo, de memoria.',
      '{amount} en {place}. Quedan {left}. El plan te tolera. Por ahora.',
      '{place}, {amount}. Quedan {left} en {category}. No te acomodes.',
      '{amount} en {place}. Quedan {left}, lo cual es casi un milagro.',
      'Apuntado: {amount}. Quedan {left}. Me guardo la broma. De momento.',
      '{place}: {amount}. Quedan {left}. El presupuesto te mira de reojo.',
      '{amount} en {place}. Aún quedan {left}. El plan, ni se inmuta.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} en {place}. Quedan {left} en {category}. Despacio ahora.',
      '{place}: {amount}. Quedan {left}. Solo lo comento.',
      'Apuntado. Quedan {left} en {category}. Dosifica.',
      '{amount} en {place}. Quedan {left}. Casi al final, y bien llevado hasta aquí.',
      '{place}, {amount}. Quedan {left}. Aviso amable, sin broma.',
      '{amount} en {place}. Quedan {left} en {category}. Pisa con cuidado.',
      'Apuntado: {amount}. Quedan {left}. Casi en la línea.',
      '{place}: {amount}. Quedan {left}. Ojo con el escalón.',
    ],
    playful: [
      '{amount} en {place}. Quedan {left}. El plan está sudando.',
      '{amount} en {place}. Quedan {left} en {category}. Empieza el racionamiento.',
      '{place}: {amount}. Quedan {left}. Que alguien le acerque una silla al plan.',
      '{amount} en {place}. Quedan {left}. Fin del capítulo, con intriga.',
      '{place}, {amount}. Quedan {left}. El presupuesto ha empezado a hacer respiraciones.',
      'Apuntado: {amount}. Quedan {left} en {category}. A partir de aquí, con cuentagotas.',
      '{amount} en {place}. Quedan {left}. Hasta el plan contiene la respiración.',
      '{place}: {amount}. Quedan {left}. Música dramática, por favor.',
    ],
    spicy: [
      '{amount} en {place}. Quedan {left}. Espero que eso venga con estrategia.',
      '¿Otra vez {place}? Quedan {left} en {category}. El plan pide tiempo muerto.',
      '{amount} en {place}. Quedan {left}. El siguiente capricho, mejor en versión imaginaria.',
      '{place}: {amount}. Quedan {left}. El plan ha levantado una ceja.',
      '{amount} en {place}. Quedan {left}. Esta es la parte en la que frenamos.',
      'Apuntado: {amount}. Quedan {left} en {category}. El presupuesto redacta una carta muy seria.',
      '{place}, {amount}. Quedan {left}. Uno más y tenemos una charla.',
      '{amount} en {place}. Quedan {left}. Vida al límite, edición presupuesto.',
    ],
  },
};

export const LINES_ES: Record<Exclude<Voice, 'plain'>, LineSet> = { friend, coach, roaster };

/** Added to the pool for spending that is recognisably one of these. Only {amount}, {place}, {category}. */
export const FLAVORS_ES: Record<Exclude<Voice, 'plain'>, FlavorSet> = {
  friend: {
    coffee: {
      nice: ['{amount} en café. Pequeño, calentito, merecido.', 'Café: {amount}. Disfruta cada sorbo.', '{amount} en {place}. De esas pausas que sientan bien.'],
      playful: ['{amount} en {place}. Ojalá esta vez hayan escrito bien tu nombre en el vaso.', 'Café apuntado: {amount}. Ahora sí empieza el día.', '{amount} en cafeína. La ciencia dice que cuenta como cuidarse.'],
      spicy: ['¿{amount} en {place}? ¿El café venía con acciones de la empresa?', '¿Otra vez {place}? Tras la barra ya te cuentan como de la familia.', '{amount} en café. A estas alturas deberían ponerle tu nombre a uno.'],
    },
    restaurant: {
      nice: ['{amount} en {place}. Los platos los ha lavado otra persona. Justo.', 'Comer fuera: {amount}. Espero que en buena compañía.', '{amount} en {place}. Apuntado. Buen provecho.'],
      playful: ['{amount} en {place}. ¿Ha valido la pena esperar la mesa?', '{place}: {amount}. Con postre, supongo. Era obligatorio.', '{amount} en {place}. Alguien ha pedido lo bueno del menú.'],
      spicy: ['¿{amount} en {place}? ¿Has pedido para toda la mesa?', '{place}, {amount}. La cocina te da las gracias y te espera pronto.', '{amount} en {place}. Qué elegancia. Apuntado.'],
    },
    delivery: {
      nice: ['{amount} en comida a domicilio. Hay noches así.', '{place}: {amount}. La comida ha venido a ti. Apuntado.', '{amount} en comida para llevar. Sin juicios: descansar también cuenta.'],
      playful: ['{amount} en {place}. Tu sofá te lo agradece.', 'Pedido apuntado: {amount}. Cenar en pijama sigue invicto.', '{amount} a domicilio. La cocina sigue limpia. Técnicamente, un éxito.'],
      spicy: ['{amount} en {place}. Quien reparte ya se sabe el camino de memoria.', '¿Otra vez {place}? Tu cocina quiere hablar contigo.', '{amount} a domicilio. El envío casi merece su propia categoría.'],
    },
    shopping: {
      nice: ['{amount} en {place}. Ojalá sea justo lo que querías.', 'Compras apuntadas: {amount}. A disfrutar lo nuevo.', '{amount} en {place}. Anotado, sin culpa.'],
      playful: ['{amount} en {place}. ¿Estaba en la lista o la lista ha crecido sola?', '{place}: {amount}. Ir de compras también es terapia.', '{amount} en {place}. Date el gusto y esconde la bolsa. Es broma. Apuntado.'],
      spicy: ['¿{amount} en {place}? El carrito dijo "solo una cosa", ¿verdad?', '¿Otra vez {place}? En casa ya no queda dónde guardarlo.', '{amount} en {place}. ¿Te ha dado alegría o solo un recibo?'],
    },
    subscriptions: {
      nice: ['{amount} en {place}. Apuntado con los demás fijos del mes.', 'Suscripción: {amount}. Merece un vistazo de vez en cuando.', '{amount} en {place}. Anotado. Disfrútalo este mes.'],
      playful: ['{amount} en {place}. ¿Todavía lo usas? Con sinceridad.', 'Otro mes de {place}: {amount}. Te manda recuerdos.', '{amount} en {place}. La renovación que nunca deja de renovarse.'],
      spicy: ['{amount} en {place}. ¿Te acuerdas siquiera de cuándo te suscribiste?', 'Otra vez {amount} para {place}. Y ahí seguimos, sin cancelar.', '{amount} en {place}. Eso son muchos "el mes que viene lo uso".'],
    },
    entertainment: {
      nice: ['{amount} en disfrutar. Descansar también cuenta.', '{place}: {amount}. Ojalá lo hayas disfrutado.', '{amount} para pasar un buen rato. Apuntado.'],
      playful: ['{amount} en {place}. ¿Ha habido aplausos al final?', 'Diversión apuntada: {amount}. Los recuerdos no van incluidos en el precio.', '{amount} en ocio. Vivir, en sentido técnico.'],
      spicy: ['{amount} en {place}. Y eso sin contar los extras, ¿verdad?', '{place}, {amount}. Diversión: de pago. Aburrimiento: gratis. Has elegido.', '{amount} en diversión. Tu yo del futuro aún delibera si lo valía.'],
    },
  },
  coach: {
    coffee: {
      nice: ['{amount} en café. Apuntado. El combustible es combustible.', 'Café: {amount}. Pequeño y anotado.', '{amount} en {place}. Apuntar los pequeños es lo que más cuenta.'],
      playful: ['{amount} en café. Los pequeños suman, y tú los cuentas. Bien.', 'Café apuntado: {amount}. Seguimiento de hábitos, literal.', '{amount} en {place}. Cafeína dentro, movimiento dentro. Eficiencia.'],
      spicy: ['{amount} en café. Los planes gotean por lo pequeño. Apuntado: gotera tapada.', '{place}, {amount}. Multiplica por veinte y verás por qué lo apuntamos.', '{amount} en {place}. Conoce la cifra, domina la cifra.'],
    },
    restaurant: {
      nice: ['{amount} en {place}. Comer fuera cabe en un presupuesto real. Apuntado.', 'Comida fuera: {amount}. Anotado, sin drama.', '{amount} en {place}. Bien que quede registrado.'],
      playful: ['{amount} en {place}. Energía y moral. Las dos importan.', '{place}: {amount}. Un gusto planificado sigue siendo plan.', '{amount} en {place}. Apuntado antes de que se enfriaran las sobras.'],
      spicy: ['{amount} en {place}. Disfrútalo, y el resto de la semana, con cabeza.', '{place}, {amount}. Una gran comida va bien si el plan contaba con ella.', '{amount} en {place}. Un buen rato, y de vuelta a la rutina.'],
    },
    delivery: {
      nice: ['{amount} en comida a domicilio. Apuntado. Algunas noches lo piden.', '{place}: {amount}. Anotado, sin juicios.', '{amount} en comida para llevar. Registrado. Ese es el trabajo.'],
      playful: ['{amount} en {place}. La comodidad tiene precio; acabas de anotarlo.', 'Pedido apuntado: {amount}. Saberlo es la primera repetición.', '{amount} a domicilio. La próxima vez, mira la línea del envío. Solo mira.'],
      spicy: ['{amount} en {place}. Envío y propina suman; apuntarlos es como se gana.', '{place}, {amount}. La comodidad es una suscripción disfrazada. Vigílala.', '{amount} a domicilio. Ya sabes lo que cuesta de verdad una noche libre.'],
    },
    shopping: {
      nice: ['{amount} en {place}. Apuntado. Disfrútalo.', 'Compras: {amount}. Registrado, donde debe estar.', '{amount} en {place}. Anotado sin complicaciones.'],
      playful: ['{amount} en {place}. ¿Compra prevista o sorpresa? Da igual: apuntado.', '{place}: {amount}. Lo bueno está bien; lo que falla es no apuntarlo.', '{amount} en {place}. Bolsa en mano, movimiento en la app. Completo.'],
      spicy: ['{amount} en {place}. ¿Estaba en la lista? Si no, la próxima gana la lista.', '{place}, {amount}. ¿Un plan para compras? Ahí la disciplina se vuelve fácil.', '{amount} en {place}. Apuntado. La próxima, consúltala con la almohada.'],
    },
    subscriptions: {
      nice: ['{amount} en {place}. Apuntado con los gastos fijos.', 'Suscripción: {amount}. Conviene revisarla de vez en cuando.', '{amount} en {place}. Anotado.'],
      playful: ['{amount} en {place}. Revisión rápida: ¿sigue mereciendo su puesto?', 'Otro mes de {place}: {amount}. Seguir o cortar: si lo eliges tú, ganas.', '{amount} en {place}. Gasto que se repite, revisión que se repite.'],
      spicy: ['{amount} en {place}. Lo que no usas es el dinero más fácil de recuperar.', '{place}: {amount} más. Decide tú, que no decida la inercia.', '{amount} en {place}. Si lo pausaras un mes, ¿lo notarías?'],
    },
    entertainment: {
      nice: ['{amount} en ocio. El descanso es parte del plan.', '{place}: {amount}. Apuntado. A disfrutar.', '{amount} en diversión. El equilibrio importa.'],
      playful: ['{amount} en {place}. Día de recuperación, edición presupuesto.', 'Diversión apuntada: {amount}. Un plan sin diversión no dura.', '{amount} en ocio. Ganado y registrado.'],
      spicy: ['{amount} en {place}. Sin apuntar, la diversión desvía planes. Apuntado.', '{place}, {amount}. Diversión dentro de las líneas: así nunca se acaba.', '{amount} en ocio. Anotado. Y ahora, de vuelta al plan.'],
    },
  },
  roaster: {
    coffee: {
      nice: ['{amount} en café. Apuntado. Que siente bien.', 'Café: {amount}. Calentito y anotado.', '{amount} en {place}. De acuerdo, el café es importante.'],
      playful: ['¿{amount} en {place}? ¿Has invitado también a quien lo preparó?', '¿Otra vez {place}? Al menos ya se saben tu pedido.', '{amount} en café. ¿Venía con participación en el negocio?'],
      spicy: ['¿{amount} en {place}? ¿De propina has dejado las llaves de casa?', '{amount} en {place}. ¿Eso venía con plan de jubilación?', '¿Otra vez {place}? Deberían poner tu cara en el vaso.'],
    },
    restaurant: {
      nice: ['{amount} en {place}. Ha cocinado otra persona. Apuntado.', 'Comer fuera: {amount}. Anotado, y espero que estuviera rico.', '{amount} en {place}. Buena mesa, buen registro.'],
      playful: ['{amount} en {place}. ¿El pan contaba como plato?', '{place}: {amount}. Ahí te recuerdan con cariño.', '{amount} en {place}. Lo de "solo algo ligero" era mentira, ¿verdad?'],
      spicy: ['¿{amount} en {place}? ¿La propina ha ido directa al chef?', '{place}, {amount}. La lista de postres te vio venir.', '{amount} en {place}. Eso son muchos "deberíamos cocinar más en casa".'],
    },
    delivery: {
      nice: ['{amount} en comida a domicilio. Apuntado. Hay noches de descanso.', '{place}: {amount}. Comida recibida, movimiento apuntado.', '{amount} en comida para llevar. Anotado, en voz baja.'],
      playful: ['{amount} en {place}. Tu calle ya conoce esa moto.', 'A domicilio: {amount}. Tu cocina empieza a sentirse de adorno.', '{amount} en comida para llevar. Solo los recargos ya son una merienda.'],
      spicy: ['{amount} en {place}. La app se sabe tu dirección. Y tus debilidades.', '¿Otra vez {place}? Tus sartenes ya buscan otro empleo.', '{amount} a domicilio. Envío, servicio y recargo por existir. Apuntado.'],
    },
    shopping: {
      nice: ['{amount} en {place}. Apuntado. Que lo estrenes con gusto.', 'Compras: {amount}. Anotado sin un solo suspiro.', '{amount} en {place}. Bien. Espero que quede perfecto.'],
      playful: ['{amount} en {place}. El carrito dijo "una cosa". El carrito mintió.', '{place}: {amount}. Terapia de compras: cara y sin diploma.', '{amount} en {place}. ¿Ha traído felicidad o solo un recibo?'],
      spicy: ['¿{amount} en {place}? Tus cajones acaban de pedir una ampliación.', '¿Otra vez {place}? El botón de pagar te tiene miedo.', '{amount} en {place}. "Estaba en oferta" no es una categoría del plan.'],
    },
    subscriptions: {
      nice: ['{amount} en {place}. Apuntado junto a sus colegas mensuales.', 'Suscripción: {amount}. Anotado.', '{amount} en {place}. Vale la pena mirarlo de vez en cuando.'],
      playful: ['{amount} en {place}. ¿Recuerdas siquiera el día en que te suscribiste?', '{place}: {amount}, otra vez. Cancelar no parece estar en la agenda.', '{amount} en {place}. Puntual como nadie, todos los meses.'],
      spicy: ['{amount} en {place}. Pagar cada mes una prueba gratis olvidada. Un clásico.', '{place}: {amount}. Lleva un año siendo "el mes que viene".', '{amount} en {place}. Dicen que existe un botón de cancelar. Dicen.'],
    },
    entertainment: {
      nice: ['{amount} en ocio. Apuntado. Descansar está permitido.', '{place}: {amount}. Espero que estuviera bien.', '{amount} en diversión. Anotado.'],
      playful: ['{amount} en {place}. Los extras costaron más que lo principal, confiesa.', 'Diversión apuntada: {amount}. Dicen que tu presupuesto también se rio.', '{amount} en ocio. La buena vida, con un ligero sobreprecio.'],
      spicy: ['{amount} en {place}. Ocio: de pago. Mirar la pared: gratis.', '{place}, {amount}. Mucho dinero para algo que se acaba en un rato.', '{amount} en diversión. Tu sofá ofrece lo mismo sin cobrar.'],
    },
  },
};

/** Appended to a flavour line when the category has a plan, so the useful number is never lost. */
export const LEFT_SUFFIXES_ES = [' Quedan {left} en {category}.', ' Te quedan {left}.', ' Quedan {left}.'];

/** Said once when a voice is chosen, so the user hears who they picked (and which spoken voice). */
export const GREETINGS_ES: Record<Voice, string[]> = {
  plain: ['Voz normal. Desde ahora, solo los datos.', 'Entendido. Sin comentarios, solo números.', 'Modo silencioso. Me limito a llevar las cuentas.'],
  friend: ['Hola, soy yo. Estoy de tu lado, con cafés y todo.', 'Voz de amigo. Tú y yo vamos a estar bien.', 'Hola. Sin juicios: solo compañía y algún empujoncito de vez en cuando.', 'Voz de amigo activada. Cuéntame qué ha pasado, que yo llevo la cuenta.'],
  coach: ['Voz de entrenador. Cada movimiento es una repetición. Vamos.', 'Aquí la voz de entrenador. Apúntalo, hazlo tuyo y sigue.', 'Voz de entrenador activada. Hábitos pequeños, resultados grandes. Cuando quieras.', 'Modo entrenador. Apuntamos, planificamos y terminamos por debajo del plan.'],
  roaster: ['Voz de bromista. Tus cafés quedan avisados; tu alquiler está a salvo conmigo.', 'Vaya, vaya. Alguien quiere sinceridad. Empecemos.', 'Voz de bromista activada. Me río de los recibos, nunca de las personas.', 'Modo bromista. Tú dime qué has gastado, que yo diré lo que pienso.'],
};
