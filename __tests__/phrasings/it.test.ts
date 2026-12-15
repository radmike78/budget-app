/**
 * Many everyday ways of saying the same thing in Italian (casual "tu" and neutral),
 * and what each must become. A failure names the phrasing and shows what the parser
 * made of it. Category names are the Italian ones, as the app passes them.
 */
import { it as itLocale } from '@/i18n/locales/it';
import type { Goal } from '@/types';
import { GOALS, parseOne, runCases, type Case } from './harness';

const LABELS = itLocale.s.categoryNames as Record<string, string>;

const CASES: Case[] = [
  // "N e MM" is one amount with cents unless each number has its own thing.
  ['ho speso 12 e 50 di benzina', { type: 'expense', amount: 12.5, categoryId: 'transport' }],
  ['12 e 50 di benzina', { type: 'expense', amount: 12.5, categoryId: 'transport' }],
  ['caffè 1 e 20', { type: 'expense', amount: 1.2, categoryId: 'dining' }],
  // ---- expenses ----
  ['ho speso 12 euro per il pranzo', { kind: 'transaction', type: 'expense', amount: 12, categoryId: 'dining' }],
  ['constructor 500', { kind: 'transaction', amount: 500 }],
  ['pranzo 12', { kind: 'transaction', type: 'expense', amount: 12, categoryId: 'dining' }],
  ['pranzo 12 euro', { kind: 'transaction', type: 'expense', amount: 12, categoryId: 'dining' }],
  ['12 euro di pranzo', { kind: 'transaction', type: 'expense', amount: 12, categoryId: 'dining' }],
  ['pranzo, 12 euro', { type: 'expense', amount: 12, categoryId: 'dining' }],
  ['ho pagato 12 il pranzo', { type: 'expense', amount: 12, categoryId: 'dining' }],
  ['il pranzo mi è costato 12', { type: 'expense', amount: 12, categoryId: 'dining' }],
  ['il pranzo mi è venuto 12 euro', { type: 'expense', amount: 12, categoryId: 'dining' }],
  ['dodici euro di pranzo', { type: 'expense', amount: 12, categoryId: 'dining' }],
  ['ho preso un caffè 1,20', { type: 'expense', amount: 1.2, categoryId: 'dining' }],
  ['caffè 1,50', { type: 'expense', amount: 1.5, categoryId: 'dining' }],
  ['un caffè al bar 1 euro e 20', { type: 'expense', amount: 1.2, categoryId: 'dining' }],
  ['colazione al bar 3,50', { type: 'expense', amount: 3.5, categoryId: 'dining' }],
  ['cena fuori 60', { type: 'expense', amount: 60, categoryId: 'dining' }],
  ['ieri sera cena 60 euro', { type: 'expense', amount: 60, categoryId: 'dining', occurredAt: '2026-09-15' }],
  ['aperitivo 15', { type: 'expense', amount: 15, categoryId: 'dining' }],
  ['spritz con gli amici 18', { type: 'expense', amount: 18, categoryId: 'dining' }],
  ['pizza 20', { type: 'expense', amount: 20, categoryId: 'dining' }],
  ['ho ordinato su deliveroo 25', { type: 'expense', amount: 25, categoryId: 'dining' }],
  ['sushi da asporto 30', { type: 'expense', amount: 30, categoryId: 'dining' }],
  ['gelato 4', { type: 'expense', amount: 4, categoryId: 'dining' }],
  ['ho fatto la spesa 85 euro', { type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['spesa al supermercato 85', { type: 'expense', amount: 85, categoryId: 'groceries' }],
  ["spesa all'esselunga 85,40", { type: 'expense', amount: 85.4, categoryId: 'groceries' }],
  ['85 euro di spesa', { type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['ho speso 85 alla coop', { type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['la spesa è venuta 85 euro', { type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['cinquanta euro alla coop', { type: 'expense', amount: 50, categoryId: 'groceries' }],
  ['ho fatto benzina 40', { type: 'expense', amount: 40, categoryId: 'transport' }],
  ['ho fatto il pieno 60 euro', { type: 'expense', amount: 60, categoryId: 'transport' }],
  ['benzina 40', { type: 'expense', amount: 40, categoryId: 'transport' }],
  ['ho messo 40 euro di benzina', { kind: 'transaction', type: 'expense', amount: 40, categoryId: 'transport' }],
  ['venti euro di benzina', { type: 'expense', amount: 20, categoryId: 'transport' }],
  ['ieri ho speso 23 euro di taxi', { type: 'expense', amount: 23, categoryId: 'transport', occurredAt: '2026-09-15' }],
  ['uber 23', { type: 'expense', amount: 23, categoryId: 'transport' }],
  ['biglietto del treno 25', { type: 'expense', amount: 25, categoryId: 'transport' }],
  ['abbonamento dei mezzi 35', { type: 'expense', amount: 35, categoryId: 'transport' }],
  ['parcheggio 3 euro', { type: 'expense', amount: 3, categoryId: 'transport' }],
  ['pedaggio autostrada 12', { type: 'expense', amount: 12, categoryId: 'transport' }],
  ['ho sborsato 300 per il meccanico', { type: 'expense', amount: 300, categoryId: 'transport' }],
  ['ho tirato fuori 300 per la macchina', { type: 'expense', amount: 300, categoryId: 'transport' }],
  ['ho buttato 50 euro in vestiti', { type: 'expense', amount: 50, categoryId: 'shopping' }],
  ['ho comprato delle scarpe 120', { type: 'expense', amount: 120, categoryId: 'shopping' }],
  ['scarpe nuove 120 euro', { type: 'expense', amount: 120, categoryId: 'shopping' }],
  ['ho speso 200 euro in scarpe', { type: 'expense', amount: 200, categoryId: 'shopping' }],
  ['mi sono comprato una giacca 90', { type: 'expense', amount: 90, categoryId: 'shopping' }],
  ['mi sono regalato delle cuffie da 80 euro', { type: 'expense', amount: 80, categoryId: 'shopping' }],
  ['ordine amazon 35', { type: 'expense', amount: 35, categoryId: 'shopping' }],
  ['ho ordinato su amazon 35 euro', { type: 'expense', amount: 35, categoryId: 'shopping' }],
  ['regalo per mia madre 40', { type: 'expense', amount: 40, categoryId: 'shopping' }],
  ['parrucchiere 35', { type: 'expense', amount: 35 }],
  ['affitto 800', { type: 'expense', amount: 800, categoryId: 'rent' }],
  ["ho pagato l'affitto 800", { type: 'expense', amount: 800, categoryId: 'rent' }],
  ['bolletta della luce 70', { type: 'expense', amount: 70, categoryId: 'utilities' }],
  ['ho pagato la bolletta del gas 90', { type: 'expense', amount: 90, categoryId: 'utilities' }],
  ['bolletta internet 29,90', { type: 'expense', amount: 29.9, categoryId: 'utilities' }],
  ['ricarica del telefono 10', { type: 'expense', amount: 10, categoryId: 'utilities' }],
  ['tassa sui rifiuti 150', { type: 'expense', amount: 150, categoryId: 'utilities' }],
  ['netflix 12,99', { type: 'expense', amount: 12.99, categoryId: 'subscriptions' }],
  ['abbonamento spotify 10,99', { type: 'expense', amount: 10.99, categoryId: 'subscriptions' }],
  ['mi hanno addebitato 12,99 di netflix', { type: 'expense', amount: 12.99, categoryId: 'subscriptions' }],
  ['farmacia 15', { type: 'expense', amount: 15, categoryId: 'health' }],
  ['medicine in farmacia 18', { type: 'expense', amount: 18, categoryId: 'health' }],
  ['visita dal dentista 120', { type: 'expense', amount: 120, categoryId: 'health' }],
  ['palestra 40', { type: 'expense', amount: 40, categoryId: 'health' }],
  ['cinema 9', { type: 'expense', amount: 9, categoryId: 'entertainment' }],
  ['biglietti del concerto 70', { type: 'expense', amount: 70, categoryId: 'entertainment' }],
  ['rata della carta di credito 200', { type: 'expense', amount: 200, categoryId: 'debt' }],
  ['rata della macchina 250', { type: 'expense', amount: 250 }],
  ['ho dato 10 euro di mancia al cameriere', { type: 'expense', amount: 10 }],
  ['ho prelevato 50 euro', { type: 'expense', amount: 50 }],
  ['carta igienica 3', { type: 'expense', amount: 3, categoryId: 'groceries' }],

  // ---- income ----
  ['mi hanno pagato 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['è arrivato lo stipendio 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['mi è arrivato lo stipendio di 1800 euro', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['stipendio 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['ho preso lo stipendio 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['busta paga 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['accredito stipendio 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['tredicesima 1800', { type: 'income', amount: 1800, categoryId: 'salary' }],
  ['ho incassato 300 da un cliente', { type: 'income', amount: 300, categoryId: 'freelance' }],
  ['ho guadagnato 300 con un lavoretto', { type: 'income', amount: 300, categoryId: 'freelance' }],
  ['fattura pagata 500', { type: 'income', amount: 500, categoryId: 'freelance' }],
  ['ho venduto la bici a 150', { type: 'income', amount: 150 }],
  ['venduto un libro su vinted 15', { type: 'income', amount: 15 }],
  ['ho ricevuto 100 euro da mia madre', { type: 'income', amount: 100, categoryId: 'gift_income' }],
  ['mia madre mi ha dato 100 euro', { type: 'income', amount: 100, categoryId: 'gift_income' }],
  ['la nonna mi ha regalato 50 euro', { type: 'income', amount: 50, categoryId: 'gift_income' }],
  ['mi hanno regalato 50 euro per il compleanno', { type: 'income', amount: 50, categoryId: 'gift_income' }],
  ['rimborso 30 da amazon', { type: 'income', amount: 30 }],
  ['Marco mi ha ridato 40', { type: 'income', amount: 40 }],
  ['Marco mi ha restituito i 40 euro', { type: 'income', amount: 40 }],
  ['Luca mi ha mandato 40 su satispay', { type: 'income', amount: 40 }],
  ['mance 85 stasera', { type: 'income', amount: 85 }],
  ['ho fatto 85 di mance', { type: 'income', amount: 85 }],
  ['bonus 500', { type: 'income', amount: 500 }],
  ['rimborso tasse 900', { type: 'income', amount: 900 }],
  ['mi è entrato un bonifico di 200', { type: 'income', amount: 200 }],
  ['pensione 1200', { type: 'income', amount: 1200 }],

  // ---- spending questions ----
  ['quanto ho speso per il caffè', { kind: 'question', question: { ask: 'spent', type: 'expense', target: 'Caffè' } }],
  ['Quanto ho speso questa settimana per il caffè?', { kind: 'question', question: { ask: 'spent', period: 'week', target: 'Caffè', fallbackCategoryId: 'dining' } }],
  ['quanto ho speso in caffè questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: 'Caffè' } }],
  ['quanto per il caffè questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: 'Caffè' } }],
  ['quanta benzina ho fatto questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Benzina' } }],
  ['quanto caffè questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: 'Caffè' } }],
  ['totale caffè questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Caffè' } }],
  ['il totale per il caffè', { kind: 'question', question: { ask: 'spent', target: 'Caffè' } }],
  ['quanto mi è costata la spesa questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', categoryId: 'groceries' } }],
  ['quanto è costata la spesa questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', categoryId: 'groceries' } }],
  ['quanto mi sono costati i taxi', { kind: 'question', question: { ask: 'spent', target: 'Taxi', fallbackCategoryId: 'transport' } }],
  ['quanto ho speso di benzina questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Benzina' } }],
  ['le spese per la benzina', { kind: 'question', question: { ask: 'spent', target: 'Benzina' } }],
  ['spese per la benzina questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Benzina' } }],
  ['quali sono le mie spese questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: null } }],
  ['le spese di questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: null } }],
  ['quanto ho speso in totale', { kind: 'question', question: { ask: 'spent', period: 'all', target: null } }],
  ['quanto ho speso in tutto per il caffè', { kind: 'question', question: { ask: 'spent', period: 'all', target: 'Caffè' } }],
  ['quanto ho speso finora', { kind: 'question', question: { ask: 'spent', target: null } }],
  ['quanto ho speso oggi', { kind: 'question', question: { ask: 'spent', period: 'today', target: null } }],
  ['quanto ho speso ieri', { kind: 'question', question: { ask: 'spent', period: 'yesterday', target: null } }],
  ['cosa ho speso ieri', { kind: 'question', question: { ask: 'spent', period: 'yesterday', target: null } }],
  ['quanto ho speso la settimana scorsa', { kind: 'question', question: { ask: 'spent', period: 'lastWeek', target: null } }],
  ['quanti soldi ho speso il mese scorso', { kind: 'question', question: { ask: 'spent', period: 'lastMonth', target: null } }],
  ['quanto ho speso da Starbucks', { kind: 'question', question: { ask: 'spent', target: 'Starbucks' } }],
  ['quanto ho speso da Zara questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Zara' } }],
  ['quanto ho speso al supermercato', { kind: 'question', question: { ask: 'spent', target: 'Supermercato', fallbackCategoryId: 'groceries' } }],
  ['quanto abbiamo speso al ristorante questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Ristorante' } }],
  ['quanto ho speso per mangiare fuori', { kind: 'question', question: { ask: 'spent', categoryId: 'dining' } }],
  ['quanto ho speso per il cibo', { kind: 'question', question: { ask: 'spent', categoryIds: ['groceries', 'dining'] } }],
  ['quanto ho speso di spesa questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', categoryId: 'groceries' } }],
  ['quanto ho speso per i trasporti', { kind: 'question', question: { ask: 'spent', categoryId: 'transport' } }],
  ["quanto ho speso in abbonamenti quest'anno", { kind: 'question', question: { ask: 'spent', period: 'year', categoryId: 'subscriptions' } }],
  ['quanto ho speso dallo stipendio', { kind: 'question', question: { ask: 'spent', period: 'budget', target: null } }],
  ['quanto ho speso in questo periodo di paga', { kind: 'question', question: { ask: 'spent', period: 'budget', target: null } }],
  ['quanto ho speso da quando ho preso lo stipendio', { kind: 'question', question: { ask: 'spent', period: 'budget', target: null } }],
  ['quanto spendo di caffè al mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Caffè' } }],
  ['quanto mi costa netflix', { kind: 'question', question: { ask: 'spent', target: 'Netflix' } }],
  ['mi dici quanto ho speso per la benzina', { kind: 'question', question: { ask: 'spent', target: 'Benzina' } }],
  ['dimmi quanto ho speso questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: null } }],
  ["quanto se n'è andato in benzina questo mese", { kind: 'question', question: { ask: 'spent', period: 'month', target: 'Benzina' } }],
  ['quanto se ne è andato in affitto', { kind: 'question', question: { ask: 'spent', target: 'Affitto', categoryId: 'rent' } }],
  ['quanto ho speso negli ultimi 7 giorni', { kind: 'question', question: { ask: 'spent' } }],
  ['quanto ho speso nel weekend', { kind: 'question', question: { ask: 'spent' } }],

  // ---- what's left ----
  ['Quanto mi resta?', { kind: 'question', question: { ask: 'left', period: 'budget', target: null } }],
  ['quanto mi rimane', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto mi resta per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['cosa mi rimane per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['quanto posso ancora spendere', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto posso spendere oggi', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto posso ancora spendere per mangiare fuori', { kind: 'question', question: { ask: 'left', categoryId: 'dining' } }],
  ['come sto messo col budget', { kind: 'question', question: { ask: 'left', target: null } }],
  ['come sto messa con la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['come sto andando questo mese', { kind: 'question', question: { ask: 'left', target: null } }],
  ['come va il budget', { kind: 'question', question: { ask: 'left', target: null } }],
  ['come va con la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['sono nel budget', { kind: 'question', question: { ask: 'left', target: null } }],
  ['sono ancora nel budget per mangiare fuori', { kind: 'question', question: { ask: 'left', categoryId: 'dining' } }],
  ['quanto mi avanza fino allo stipendio', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto mi resta fino a fine mese', { kind: 'question', question: { ask: 'left', target: null } }],
  ['qual è il mio budget rimanente', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanti soldi mi restano', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanti soldi ho', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanti soldi ho ancora', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto ho ancora a disposizione per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['quanto è rimasto nel budget della spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['ho ancora soldi per mangiare fuori', { kind: 'question', question: { ask: 'left', categoryId: 'dining' } }],
  ["c'è ancora qualcosa per mangiare fuori", { kind: 'question', question: { ask: 'left', categoryId: 'dining' } }],
  ['qual è il mio saldo', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto mi resta per il cibo', { kind: 'question', question: { ask: 'left', categoryIds: ['groceries', 'dining'] } }],

  // ---- income questions ----
  ['quanto ho guadagnato questo mese', { kind: 'question', question: { type: 'income', period: 'month', target: null } }],
  ['quanto ho guadagnato il mese scorso', { kind: 'question', question: { type: 'income', period: 'lastMonth' } }],
  ['quanto ho incassato questa settimana', { kind: 'question', question: { type: 'income', period: 'week' } }],
  ['quanto mi è entrato questo mese', { kind: 'question', question: { type: 'income', period: 'month' } }],
  ['quanto è entrato questa settimana', { kind: 'question', question: { type: 'income', period: 'week' } }],
  ['quante entrate ho avuto questo mese', { kind: 'question', question: { type: 'income', period: 'month', target: null } }],
  ['quali sono le mie entrate questo mese', { kind: 'question', question: { type: 'income', period: 'month', target: null } }],
  ['quanto mi hanno pagato questo mese', { kind: 'question', question: { type: 'income', period: 'month' } }],
  ["quanto ho guadagnato con i lavoretti quest'anno", { kind: 'question', question: { type: 'income', period: 'year' } }],
  ['quanto ho preso di stipendio il mese scorso', { kind: 'question', question: { type: 'income', period: 'lastMonth' } }],

  // ---- goals ----
  ['voglio risparmiare 3000 per un viaggio', { kind: 'goal', amount: 3000, goalKind: 'saving' }],
  ['vorrei mettere da parte 1000 per le emergenze', { kind: 'goal', amount: 1000 }],
  ['obiettivo 3000 per il Giappone', { kind: 'goal', amount: 3000 }],
  ['nuovo obiettivo: 1200 per un portatile nuovo', { kind: 'goal', amount: 1200 }],
  ['risparmiare 3000 per il Giappone entro giugno', { kind: 'goal', amount: 3000 }],
  ['sto risparmiando per una macchina, 5000', { kind: 'goal', amount: 5000 }],
  ['devo mettere via 500 per natale', { kind: 'goal', amount: 500 }],
  ['aiutami a risparmiare 2000 per le vacanze', { kind: 'goal', amount: 2000 }],
  ['crea un obiettivo di 1000 per il fondo emergenza', { kind: 'goal', amount: 1000 }],
  ['mi piacerebbe accantonare 1000 per le emergenze', { kind: 'goal', amount: 1000 }],
  ['voglio estinguere la carta di 2000', { kind: 'goal', amount: 2000, goalKind: 'debt' }],
  ['voglio saldare 2000 sulla carta di credito', { kind: 'goal', amount: 2000, goalKind: 'debt' }],
  ['devo 2000 sulla visa', { kind: 'goal', amount: 2000, goalKind: 'debt', goalName: 'Visa' }],
  ['voglio azzerare il debito della carta, 2000', { kind: 'goal', amount: 2000, goalKind: 'debt' }],
  ['ho un debito di 2000 sulla carta di credito', { kind: 'goal', amount: 2000, goalKind: 'debt' }],

  // ---- reminders ----
  ["ricordami di pagare l'affitto il primo del mese", { kind: 'reminder' }],
  ['ricordamelo domani alle 9', { kind: 'reminder' }],
  ['ricordati di pagare la bolletta venerdì', { kind: 'reminder' }],
  ['avvisami domani alle 9 di controllare il budget', { kind: 'reminder' }],
  ['avvertimi lunedì di pagare la palestra', { kind: 'reminder' }],
  ['metti un promemoria per pagare la luce il 15', { kind: 'reminder' }],
  ['imposta un promemoria per domani alle 10: chiamare la banca', { kind: 'reminder' }],
  ['mandami un promemoria domani per la bolletta', { kind: 'reminder' }],
  ["non farmi dimenticare di pagare l'affitto il primo", { kind: 'reminder' }],
  ['ricordami ogni venerdì di segnare gli scontrini', { kind: 'reminder', reminderRepeat: 'weekly' }],
  ['promemoria: pagare la visa il 15', { kind: 'reminder' }],
  ['puoi ricordarmi di pagare la palestra lunedì', { kind: 'reminder' }],
  ['ricordami che devo pagare il bollo a fine mese', { kind: 'reminder' }],
  ["segnati di pagare l'affitto il primo", { kind: 'reminder' }],
];

/** Sentences with an amount that must stay entries, even though they look a little like questions. */
const STAY_ENTRIES: Case[] = [
  ['spese varie 20', { kind: 'transaction', amount: 20 }],
  ['totale spesa 85', { kind: 'transaction', amount: 85, categoryId: 'groceries' }],
  ['quanto basta di pane 3', { kind: 'transaction', amount: 3 }],
  ['caffè 2 euro, totale', { kind: 'transaction', amount: 2 }],
  ['devo 50 a Marco', { kind: 'transaction', amount: 50 }],
  ["c'è ancora la bolletta 80", { kind: 'transaction', amount: 80, categoryId: 'utilities' }],
  ['come sto messo, pranzo 12', { kind: 'transaction', amount: 12 }],
  ['pranzo 12, sono nel budget', { kind: 'transaction', amount: 12 }],
  ['quanto costa un caffè', { kind: 'transaction' }],
];

describe('Italian phrasings', () => runCases('it', CASES, LABELS));
describe('Italian entries stay entries', () => runCases('it', STAY_ENTRIES, LABELS));

describe('Italian: two numbers around "e", each with its own thing', () => {
  it('pranzo 12, parcheggio 4 e 30 per un maglione', () => {
    const r = parseOne('pranzo 12, parcheggio 4 e 30 per un maglione', 'it', LABELS);
    expect(r.map((x) => [x.amount, x.note])).toEqual([[12, 'Pranzo'], [4, 'Parcheggio'], [30, 'Maglione']]);
  });
});

// An Italian speaker names the goal in Italian, so paying into it is tested with "Viaggio in Giappone".
const IT_GOALS = [{ ...GOALS[0], name: 'Viaggio in Giappone' }] as Goal[];
const CONTRIBUTIONS: Case[] = [
  ['messo 100 per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho messo 100 euro nel viaggio', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['aggiungi 100 al viaggio in Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['100 nel salvadanaio Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['100 euro per il viaggio', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['accantonato 100 per il viaggio in Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho messo da parte 100 per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho risparmiato 100 per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho versato 100 sul conto Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['trasferiti 100 nel fondo Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['altri 100 per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho spostato 100 euro sui risparmi per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  // Still plain entries when the goal is not named.
  ['ho messo 40 euro di benzina', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['50 euro per la spesa', { kind: 'transaction', amount: 50, categoryId: 'groceries' }],
  ['20 per il viaggio in treno', { kind: 'transaction', amount: 20, categoryId: 'transport' }],
];

describe('Italian contributions to a goal', () => {
  test.each(CONTRIBUTIONS)('%s', (text, expected) => {
    const r = parseOne(text, 'it', LABELS, IT_GOALS);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject(expected);
  });
});

/** Fixing the last entry by voice. Only the new value may follow the lead; anything else is a new entry. */
const CORRECTIONS: Case[] = [
  // removing it
  ['cancellalo', { kind: 'correction', correction: { remove: true } }],
  ['cancellala', { kind: 'correction', correction: { remove: true } }],
  ['cancella', { kind: 'correction', correction: { remove: true } }],
  ["cancella l'ultimo", { kind: 'correction', correction: { remove: true } }],
  ["cancella l'ultima voce", { kind: 'correction', correction: { remove: true } }],
  ['elimina quello', { kind: 'correction', correction: { remove: true } }],
  ['eliminalo', { kind: 'correction', correction: { remove: true } }],
  ["elimina l'ultima spesa", { kind: 'correction', correction: { remove: true } }],
  ["togli l'ultima spesa", { kind: 'correction', correction: { remove: true } }],
  ['toglilo', { kind: 'correction', correction: { remove: true } }],
  ['rimuovi quella', { kind: 'correction', correction: { remove: true } }],
  ['annulla', { kind: 'correction', correction: { remove: true } }],
  ["quando scade l'affitto", { kind: 'question', question: { ask: 'due' } }],
  ['cosa scade questa settimana', { kind: 'question', question: { ask: 'due', period: 'week' } }],
  ['quanto pago di abbonamenti al mese', { kind: 'question', question: { ask: 'rules' } }],
  ['quanto ho messo da parte questo mese', { kind: 'question', question: { ask: 'saved', period: 'month' } }],
  ['quanto spendo al giorno in media', { kind: 'question', question: { ask: 'average', per: 'day' } }],
  ['quante volte ho mangiato fuori questo mese', { kind: 'question', question: { ask: 'count', period: 'month' } }],
  ["qual è la mia ultima voce", { kind: 'question', question: { ask: 'last' } }],
  ["annulla l'ultimo inserimento", { kind: 'correction', correction: { remove: true } }],
  ['lascia stare', { kind: 'correction', correction: { remove: true } }],
  ['lascia perdere', { kind: 'correction', correction: { remove: true } }],
  ['niente, lascia stare', { kind: 'correction', correction: { remove: true } }],
  ['no, cancella', { kind: 'correction', correction: { remove: true } }],
  ['scusa, cancellalo', { kind: 'correction', correction: { remove: true } }],
  ['ho sbagliato, elimina quello', { kind: 'correction', correction: { remove: true } }],
  ['puoi cancellarlo?', { kind: 'correction', correction: { remove: true } }],
  ["cancella l'ultima cosa che ho detto", { kind: 'correction', correction: { remove: true } }],
  ['elimina quella di prima, grazie', { kind: 'correction', correction: { remove: true } }],
  ['Cancellalo.', { kind: 'correction', correction: { remove: true } }],
  // a new amount
  ['in realtà erano 14', { kind: 'correction', correction: { remove: false, amount: 14, categoryId: null, date: null } }],
  ['in realtà era 14 euro', { kind: 'correction', correction: { amount: 14 } }],
  ['in realtà 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no, 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no, erano 14', { kind: 'correction', correction: { amount: 14 } }],
  ['scusa, 14', { kind: 'correction', correction: { amount: 14 } }],
  ['scusa, erano 14,50', { kind: 'correction', correction: { amount: 14.5 } }],
  ['anzi, 14', { kind: 'correction', correction: { amount: 14 } }],
  ['ops, 14', { kind: 'correction', correction: { amount: 14 } }],
  ['fai 14', { kind: 'correction', correction: { amount: 14 } }],
  ['facciamo 14 euro', { kind: 'correction', correction: { amount: 14 } }],
  ['cambialo in 14', { kind: 'correction', correction: { amount: 14 } }],
  ['cambia in 14', { kind: 'correction', correction: { amount: 14 } }],
  ["cambia l'importo a 14", { kind: 'correction', correction: { amount: 14 } }],
  ['correggi a 14', { kind: 'correction', correction: { amount: 14 } }],
  ['volevo dire 15', { kind: 'correction', correction: { amount: 15 } }],
  ['intendevo 15', { kind: 'correction', correction: { amount: 15 } }],
  ['doveva essere 20', { kind: 'correction', correction: { amount: 20 } }],
  ['ho sbagliato, erano 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no aspetta, erano quattordici', { kind: 'correction', correction: { amount: 14 } }],
  ['in realtà erano venti euro', { kind: 'correction', correction: { amount: 20 } }],
  // a new category
  ['mettilo in trasporti', { kind: 'correction', correction: { categoryId: 'transport', amount: null } }],
  ['spostalo in shopping', { kind: 'correction', correction: { categoryId: 'shopping' } }],
  ['cambialo in mangiare fuori', { kind: 'correction', correction: { categoryId: 'dining' } }],
  ['mettilo sotto svago', { kind: 'correction', correction: { categoryId: 'entertainment' } }],
  ['segnalo come bollette', { kind: 'correction', correction: { categoryId: 'utilities' } }],
  ['cambia la categoria in salute', { kind: 'correction', correction: { categoryId: 'health' } }],
  ["sposta l'ultima in abbonamenti", { kind: 'correction', correction: { categoryId: 'subscriptions' } }],
  ['mettilo nel caffè', { kind: 'correction', correction: { categoryId: 'dining' } }],
  ['no, era benzina', { kind: 'correction', correction: { categoryId: 'transport' } }],
  // a new date
  ['era ieri', { kind: 'correction', correction: { date: '2026-09-15', amount: null } }],
  ["era l'altro ieri", { kind: 'correction', correction: { date: '2026-09-14' } }],
  ['in realtà era ieri', { kind: 'correction', correction: { date: '2026-09-15' } }],
  ['no, ieri', { kind: 'correction', correction: { date: '2026-09-15' } }],
  ["l'ho pagato ieri", { kind: 'correction', correction: { date: '2026-09-15' } }],
  ['è stato lunedì', { kind: 'correction', correction: { date: '2026-09-14' } }],
  ['cambia la data a ieri', { kind: 'correction', correction: { date: '2026-09-15' } }],
  // two values at once
  ['cambialo in 14 e trasporti', { kind: 'correction', correction: { amount: 14, categoryId: 'transport' } }],
  ['in realtà erano 14 ieri', { kind: 'correction', correction: { amount: 14, date: '2026-09-15' } }],
  // more ways, casual and neutral
  ['eliminala', { kind: 'correction', correction: { remove: true } }],
  ["cancella quest'ultima", { kind: 'correction', correction: { remove: true } }],
  ['togli quella di prima', { kind: 'correction', correction: { remove: true } }],
  ['annullalo', { kind: 'correction', correction: { remove: true } }],
  ['non contarlo', { kind: 'correction', correction: { remove: true } }],
  ['scordatelo', { kind: 'correction', correction: { remove: true } }],
  ['ok, cancellalo', { kind: 'correction', correction: { remove: true } }],
  ["annulla l'ultima operazione", { kind: 'correction', correction: { remove: true } }],
  ['in realtà erano 14 euro e 50', { kind: 'correction', correction: { amount: 14.5 } }],
  ['veramente erano 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no no, erano 14', { kind: 'correction', correction: { amount: 14 } }],
  ['aspetta, erano 16', { kind: 'correction', correction: { amount: 16 } }],
  ['scusami, intendevo 16', { kind: 'correction', correction: { amount: 16 } }],
  ['mi sono sbagliato, erano 16', { kind: 'correction', correction: { amount: 16 } }],
  ['mi sono sbagliata, erano 16', { kind: 'correction', correction: { amount: 16 } }],
  ['anzi no, 16', { kind: 'correction', correction: { amount: 16 } }],
  ['correggi in 16', { kind: 'correction', correction: { amount: 16 } }],
  ["cambia l'ultima in 16", { kind: 'correction', correction: { amount: 16 } }],
  ['diciamo 16', { kind: 'correction', correction: { amount: 16 } }],
  ["l'importo era 16", { kind: 'correction', correction: { amount: 16 } }],
  ['in realtà era il pranzo', { kind: 'correction', correction: { categoryId: 'dining', amount: null } }],
  ['no, era la cena', { kind: 'correction', correction: { categoryId: 'dining' } }],
  ['spostalo nei trasporti', { kind: 'correction', correction: { categoryId: 'transport' } }],
  ['mettila in svago', { kind: 'correction', correction: { categoryId: 'entertainment' } }],
  ['cambia categoria in shopping', { kind: 'correction', correction: { categoryId: 'shopping' } }],
  ['cambialo in alimentari', { kind: 'correction', correction: { categoryId: 'groceries' } }],
  ['era stamattina', { kind: 'correction', correction: { date: '2026-09-16' } }],
  ['no era ieri sera', { kind: 'correction', correction: { date: '2026-09-15' } }],
  ["l'ho fatta lunedì", { kind: 'correction', correction: { date: '2026-09-14' } }],
  ['in realtà era il 14', { kind: 'correction', correction: { date: '2026-09-14', amount: null } }],
];

/** Sentences that sound a little like a correction but are new entries. */
const NOT_CORRECTIONS: Case[] = [
  ['in realtà ho speso 14 al bar', { kind: 'transaction', amount: 14, categoryId: 'dining' }],
  ['in realtà ho pagato 14 il pranzo', { kind: 'transaction', amount: 14, categoryId: 'dining' }],
  ['erano 12 di pranzo', { kind: 'transaction', amount: 12, categoryId: 'dining' }],
  ['era 40 di benzina', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['cancella netflix 15,99', { kind: 'transaction', amount: 15.99 }],
  ['annullato abbonamento palestra 30', { kind: 'transaction', amount: 30 }],
  ["no, ho preso un caffè 2", { kind: 'transaction', amount: 2, categoryId: 'dining' }],
  ['ieri cena 60', { kind: 'transaction', amount: 60, categoryId: 'dining' }],
  ['cambio olio 50', { kind: 'transaction', amount: 50 }],
  ['metti 100 nel viaggio in Giappone', { kind: 'transaction', amount: 100 }],
  ['togli 20 dai risparmi', { kind: 'transaction', amount: 20, categoryId: 'savings' }],
  ['fai il pieno 50', { kind: 'transaction', amount: 50, categoryId: 'transport' }],
  ['la cena era 30', { kind: 'transaction', amount: 30, categoryId: 'dining' }],
  ['elimina code 5', { kind: 'transaction', amount: 5 }],
];

describe('Italian corrections', () => runCases('it', CORRECTIONS, LABELS));
describe('Italian sentences that are not corrections', () => runCases('it', NOT_CORRECTIONS, LABELS));

/** Comparing with last time, where most went, and whether something fits. */
const INSIGHTS: Case[] = [
  // comparing
  ['ho speso più del mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['ho speso di più del mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['ho speso meno della settimana scorsa?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ['sto spendendo di più o di meno della settimana scorsa?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ['sto spendendo più o meno del mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['come sto rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['netflix 15,99 al mese', { kind: 'transaction', amount: 15.99, categoryId: 'subscriptions', note: 'Netflix', repeat: 'monthly' }],
  ['affitto 800 ogni mese', { kind: 'transaction', amount: 800, categoryId: 'rent', repeat: 'monthly' }],
  ['palestra 30 a settimana', { kind: 'transaction', amount: 30, repeat: 'weekly' }],
  ["assicurazione 600 all'anno", { kind: 'transaction', amount: 600, repeat: 'yearly' }],
  ['come va rispetto alla settimana scorsa?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ["come sto andando quest'anno rispetto all'anno scorso?", { kind: 'question', question: { ask: 'compare', period: 'year', target: null } }],
  ['questo mese in confronto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['spendo più al ristorante del mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: 'Ristorante', fallbackCategoryId: 'dining' } }],
  ['spendo più in mangiare fuori rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', categoryId: 'dining' } }],
  ['ho speso meno di spesa rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', categoryId: 'groceries' } }],
  ['abbiamo speso di più in benzina questo mese rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: 'Benzina', fallbackCategoryId: 'transport' } }],
  ['quanto ho speso in più questa settimana rispetto alla settimana scorsa?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ['sto spendendo più del solito?', { kind: 'question', question: { ask: 'compare', target: null } }],
  ['spendo più di prima?', { kind: 'question', question: { ask: 'compare', target: null } }],
  ['le mie spese sono aumentate questo mese?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['le spese sono calate rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['ho speso di più questo mese?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['ho speso di più questa settimana?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ['sto spendendo troppo rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['come va questo mese rispetto al precedente?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['spendiamo meno di prima?', { kind: 'question', question: { ask: 'compare', target: null } }],
  ["ho speso più dell'anno scorso?", { kind: 'question', question: { ask: 'compare', period: 'year', target: null } }],
  ['quanto ho speso in più rispetto al mese scorso?', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['in confronto alla settimana scorsa come sto?', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  // where most went
  ['per cosa ho speso di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['in cosa ho speso di più questo mese?', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['in cosa spendo di più questo mese?', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['su cosa spendo di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['dove ho speso di più la settimana scorsa?', { kind: 'question', question: { ask: 'top', period: 'lastWeek', target: null } }],
  ['dove sono finiti la maggior parte dei miei soldi?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['dove sono finiti i miei soldi questo mese?', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['dove sono andati i soldi il mese scorso?', { kind: 'question', question: { ask: 'top', period: 'lastMonth', target: null } }],
  ['dove vanno a finire i miei soldi?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['qual è la mia spesa più grande?', { kind: 'question', question: { ask: 'biggest', target: null } }],
  ['qual è la spesa più grossa di questo mese?', { kind: 'question', question: { ask: 'biggest', period: 'month', target: null } }],
  ['quali sono le mie spese principali?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['cosa mi costa di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['per cosa sto spendendo di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['in quale categoria spendo di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['dove spendo di più?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['dove se ne vanno i miei soldi?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['cosa mi costa di più al mese?', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['qual è la categoria più cara?', { kind: 'question', question: { ask: 'top', target: null } }],
  ['le mie spese maggiori questo mese', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['per cosa abbiamo speso di più il mese scorso?', { kind: 'question', question: { ask: 'top', period: 'lastMonth', target: null } }],
  ['in che cosa ho speso la maggior parte dei soldi?', { kind: 'question', question: { ask: 'top', target: null } }],
  // whether something fits
  ['posso permettermi una giacca da 200?', { kind: 'question', question: { ask: 'afford', price: 200, target: 'Giacca', fallbackCategoryId: 'shopping' } }],
  ['posso permettermi 200 euro di scarpe?', { kind: 'question', question: { ask: 'afford', price: 200, fallbackCategoryId: 'shopping' } }],
  ['posso spendere 80 per la cena?', { kind: 'question', question: { ask: 'afford', price: 80, target: 'Cena', fallbackCategoryId: 'dining' } }],
  ['posso spendere ottanta euro per la cena stasera?', { kind: 'question', question: { ask: 'afford', price: 80, fallbackCategoryId: 'dining' } }],
  ['ce la faccio con un portatile da 1200?', { kind: 'question', question: { ask: 'afford', price: 1200, target: 'Portatile' } }],
  ['ce la faccio con un portatile da milleduecento euro?', { kind: 'question', question: { ask: 'afford', price: 1200, target: 'Portatile' } }],
  ['va bene se spendo 50 per la spesa?', { kind: 'question', question: { ask: 'afford', price: 50, categoryId: 'groceries' } }],
  ['50 per la spesa va bene?', { kind: 'question', question: { ask: 'afford', price: 50, categoryId: 'groceries' } }],
  ['è ok se spendo 30 al cinema?', { kind: 'question', question: { ask: 'afford', price: 30, fallbackCategoryId: 'entertainment' } }],
  ['me lo posso permettere un telefono da 500?', { kind: 'question', question: { ask: 'afford', price: 500, target: 'Telefono' } }],
  ['ho abbastanza per un concerto da 60?', { kind: 'question', question: { ask: 'afford', price: 60, fallbackCategoryId: 'entertainment' } }],
  ["c'è spazio per una cena da 80?", { kind: 'question', question: { ask: 'afford', price: 80, fallbackCategoryId: 'dining' } }],
  ['possiamo permetterci un weekend da 400?', { kind: 'question', question: { ask: 'afford', price: 400 } }],
  ['potrei comprare delle scarpe da 120?', { kind: 'question', question: { ask: 'afford', price: 120, fallbackCategoryId: 'shopping' } }],
  ['una cena da 80 rientra nel budget?', { kind: 'question', question: { ask: 'afford', price: 80, fallbackCategoryId: 'dining' } }],
  ['posso comprarmi delle cuffie da 80?', { kind: 'question', question: { ask: 'afford', price: 80, target: 'Cuffie', fallbackCategoryId: 'shopping' } }],
  ['riesco a permettermi una vacanza da 900?', { kind: 'question', question: { ask: 'afford', price: 900, target: 'Vacanza' } }],
  ['posso prendermi un caffè da 2?', { kind: 'question', question: { ask: 'afford', price: 2, fallbackCategoryId: 'dining' } }],
  ['ce la faccio a comprare una bici da 300?', { kind: 'question', question: { ask: 'afford', price: 300, target: 'Bici', fallbackCategoryId: 'transport' } }],
  ['mi posso permettere 60 di cena?', { kind: 'question', question: { ask: 'afford', price: 60, fallbackCategoryId: 'dining' } }],
  ["c'è margine per 50 di benzina?", { kind: 'question', question: { ask: 'afford', price: 50, fallbackCategoryId: 'transport' } }],
  ['sto nel budget se spendo 40 al ristorante?', { kind: 'question', question: { ask: 'afford', price: 40, fallbackCategoryId: 'dining' } }],
  ['ho ancora spazio per 30 di cinema?', { kind: 'question', question: { ask: 'afford', price: 30, fallbackCategoryId: 'entertainment' } }],
  ['posso spendere 20 euro?', { kind: 'question', question: { ask: 'afford', price: 20, target: null } }],
  ['posso ancora spendere qualcosa?', { kind: 'question', question: { ask: 'left', target: null } }],
  ['mi posso permettere un aperitivo?', { kind: 'question', question: { ask: 'left', target: 'Aperitivo' } }],
  // without an amount, what is left
  ['posso permettermi una cena fuori?', { kind: 'question', question: { ask: 'left' } }],
  ['posso spendere per la cena?', { kind: 'question', question: { ask: 'left' } }],
  ['ce la faccio?', { kind: 'question', question: { ask: 'left', target: null } }],
];

/** Entries near those words stay entries. */
const INSIGHTS_STAY_ENTRIES: Case[] = [
  ['ho speso 200 per una giacca', { kind: 'transaction', amount: 200, categoryId: 'shopping' }],
  ['ho comprato una giacca da 200', { kind: 'transaction', amount: 200, categoryId: 'shopping' }],
  ['ho speso più del solito, pranzo 25', { kind: 'transaction', amount: 25 }],
  ['caffè più caro 3', { kind: 'transaction', amount: 3, categoryId: 'dining' }],
  ['un altro caffè 1,50', { kind: 'transaction', amount: 1.5 }],
  ['più benzina 20', { kind: 'transaction', amount: 20, categoryId: 'transport' }],
  ['la spesa più grande del mese 150', { kind: 'transaction', amount: 150, categoryId: 'groceries' }],
  ['va bene, pranzo 12', { kind: 'transaction', amount: 12, categoryId: 'dining' }],
  ['ho preso un portatile da 1200', { kind: 'transaction', amount: 1200 }],
  ['ce la siamo cavata con 40 di cena', { kind: 'transaction', amount: 40, categoryId: 'dining' }],
  ['rispetto al solito ho speso 30 al bar', { kind: 'transaction', amount: 30 }],
  ['quanto ho speso più o meno questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: null } }],
  ['più o meno quanto ho speso al bar?', { kind: 'question', question: { ask: 'spent', target: 'Bar' } }],
];

describe('Italian: comparing, the most, affording', () => runCases('it', INSIGHTS, LABELS));
describe('Italian: entries near those words stay entries', () => runCases('it', INSIGHTS_STAY_ENTRIES, LABELS));

// ---------------------------------------------------------------------------------------------------------------
// More everyday Italian, from the spoken-language review: putting money aside, colloquial spending, money coming
// in, questions, naming the entry to fix, reminders with spoken times, and what dictation writes.
// ---------------------------------------------------------------------------------------------------------------

/** Like runCases, with the goal named in Italian ("Viaggio in Giappone") so paying into it can be matched. */
function runCasesIt(cases: Case[]) {
  test.each(cases)('%s', (text, expected) => {
    const r = parseOne(text, 'it', LABELS, IT_GOALS);
    const got = r[0] as unknown as Record<string, unknown>;
    const summary = { kind: got.kind, type: got.type, amount: got.amount, categoryId: got.categoryId, note: got.note, goalId: got.goalId, goalName: got.goalName, question: got.question, correction: got.correction };
    expect({ text, n: r.length, ...summary }).toMatchObject({ text, n: 1, ...expected });
  });
}

/** Putting money aside: a transfer to savings, a contribution when the goal is named, a goal when it is a plan. */
const SAVING: Case[] = [
  ['ho messo da parte 200', { kind: 'transaction', type: 'expense', amount: 200, categoryId: 'savings' }],
  ['messi via 100 per il viaggio', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho spostato 300 sul conto risparmio', { kind: 'transaction', type: 'expense', amount: 300, categoryId: 'savings' }],
  ['risparmiato 50', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'savings' }],
  ['ho messo 100 nel fondo emergenze', { kind: 'transaction', type: 'expense', amount: 100, categoryId: 'savings' }],
  ['ho aggiunto 20 al fondo Giappone', { kind: 'contribution', amount: 20, goalId: 'g1' }],
  ['voglio mettere da parte 200 al mese per una macchina', { kind: 'goal', amount: null, goalName: 'Macchina' }],
  ['accantonato 50 oggi', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'savings', note: null }],
  ['ho messo via 150', { kind: 'transaction', type: 'expense', amount: 150, categoryId: 'savings', note: null }],
  ['messo da parte 50 per le emergenze', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'savings' }],
  ['ho messo 200 sul conto deposito', { kind: 'transaction', type: 'expense', amount: 200, categoryId: 'savings' }],
  ['ho risparmiato 100 questo mese', { kind: 'transaction', type: 'expense', amount: 100, categoryId: 'savings' }],
  ['altri 50 nel salvadanaio', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'savings' }],
  ['ho spostato 100 sul Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho versato 100 sul conto risparmio', { kind: 'transaction', type: 'expense', amount: 100, categoryId: 'savings' }],
  ['metto via 100 al mese per il Giappone', { kind: 'contribution', amount: 100, goalId: 'g1' }],
  ['ho messo 50 nel viaggio in Giappone', { kind: 'contribution', amount: 50, goalId: 'g1' }],
  ['una ventina di euro nel salvadanaio', { kind: 'transaction', type: 'expense', amount: 20, categoryId: 'savings' }],
  // a plan: the amount per period is a pace, not the total
  ['voglio risparmiare 50 a settimana', { kind: 'goal', amount: null }],
  ['risparmiare 100 al mese', { kind: 'goal', amount: null }],
  ['voglio mettere da parte 5000 per una macchina', { kind: 'goal', amount: 5000, goalName: 'Macchina' }],
  ['mettere da parte 300 per le vacanze', { kind: 'goal', amount: 300, goalName: 'Vacanze' }],
];
describe('Italian: putting money aside', () => runCasesIt(SAVING));

/** Spending the way people say it. */
const SPENDING: Case[] = [
  ['ho speso 40', { kind: 'transaction', type: 'expense', amount: 40 }],
  ['ho buttato 40', { kind: 'transaction', type: 'expense', amount: 40 }],
  ['mi sono giocato 200', { kind: 'transaction', type: 'expense', amount: 200, note: null }],
  ['mi è costato 60', { kind: 'transaction', type: 'expense', amount: 60, note: null }],
  ["ho lasciato 85 all'Esselunga", { kind: 'transaction', type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['fatto il pieno 50', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'transport' }],
  ['ho fatto il pieno alla macchina 50', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'transport' }],
  ['mi sono fatto il pieno 55', { kind: 'transaction', type: 'expense', amount: 55, categoryId: 'transport' }],
  ['un caffè 1,20', { kind: 'transaction', type: 'expense', amount: 1.2, categoryId: 'dining' }],
  ['pagato la luce 80', { kind: 'transaction', type: 'expense', amount: 80, categoryId: 'utilities' }],
  ['ho pagato 35 di luce', { kind: 'transaction', type: 'expense', amount: 35, categoryId: 'utilities' }],
  ['60 euro di luce', { kind: 'transaction', type: 'expense', amount: 60, categoryId: 'utilities' }],
  ['bolletta 80', { kind: 'transaction', type: 'expense', amount: 80, categoryId: 'utilities' }],
  ['ricarica 10', { kind: 'transaction', type: 'expense', amount: 10, categoryId: 'utilities' }],
  ['affitto 900', { kind: 'transaction', type: 'expense', amount: 900, categoryId: 'rent' }],
  ['rata del mutuo 650', { kind: 'transaction', type: 'expense', amount: 650 }],
  ['un giro di birre 24', { kind: 'transaction', type: 'expense', amount: 24, categoryId: 'dining' }],
  ['dato 20 al taxi', { kind: 'transaction', type: 'expense', amount: 20, categoryId: 'transport' }],
  ['la pizza 8', { kind: 'transaction', type: 'expense', amount: 8, categoryId: 'dining' }],
  ['aperitivo 10', { kind: 'transaction', type: 'expense', amount: 10, categoryId: 'dining' }],
  ['40 di cena', { kind: 'transaction', type: 'expense', amount: 40, categoryId: 'dining' }],
  ['ho cacciato 40 per la cena', { kind: 'transaction', type: 'expense', amount: 40, categoryId: 'dining' }],
  ['ci sono andati 60 di cena', { kind: 'transaction', type: 'expense', amount: 60, categoryId: 'dining' }],
  ['cena con i colleghi 35', { kind: 'transaction', type: 'expense', amount: 35, categoryId: 'dining' }],
  ['ieri ho speso 20 dal cinese', { kind: 'transaction', type: 'expense', amount: 20, categoryId: 'dining', occurredAt: '2026-09-15' }],
  ['asilo 300', { kind: 'transaction', type: 'expense', amount: 300, categoryId: 'other_expense' }],
  ['dentista 70', { kind: 'transaction', type: 'expense', amount: 70, categoryId: 'health' }],
  ['spesi 20 in farmacia', { kind: 'transaction', type: 'expense', amount: 20, categoryId: 'health' }],
  ['parcheggio 3', { kind: 'transaction', type: 'expense', amount: 3, categoryId: 'transport' }],
  ['autostrada 8', { kind: 'transaction', type: 'expense', amount: 8, categoryId: 'transport' }],
  ['ho pagato il bollo 200', { kind: 'transaction', type: 'expense', amount: 200, categoryId: 'transport' }],
  ['ho fatto la revisione 70', { kind: 'transaction', type: 'expense', amount: 70, categoryId: 'transport' }],
  ['multa 40', { kind: 'transaction', type: 'expense', amount: 40, categoryId: 'other_expense' }],
  ['mi hanno fregato 30 di multa', { kind: 'transaction', type: 'expense', amount: 30 }],
  ['spesa 85', { kind: 'transaction', type: 'expense', amount: 85, categoryId: 'groceries' }],
  ['un centone di spesa', { kind: 'transaction', type: 'expense', amount: 100, categoryId: 'groceries' }],
  ['due centoni di spesa', { kind: 'transaction', type: 'expense', amount: 200, categoryId: 'groceries' }],
  ['ho speso una cinquantina di euro di spesa', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'groceries' }],
  ['12 per il parcheggio', { kind: 'transaction', type: 'expense', amount: 12, categoryId: 'transport' }],
  ['ho speso 30 dal parrucchiere', { kind: 'transaction', type: 'expense', amount: 30, categoryId: 'shopping' }],
  ['sono andato dal barbiere 15', { kind: 'transaction', type: 'expense', amount: 15, categoryId: 'shopping' }],
  ['lavatrice nuova 400', { kind: 'transaction', type: 'expense', amount: 400, categoryId: 'shopping' }],
  ['sigarette 6', { kind: 'transaction', type: 'expense', amount: 6, categoryId: 'other_expense' }],
  ['tabaccaio 6', { kind: 'transaction', type: 'expense', amount: 6, categoryId: 'other_expense' }],
  ['mi ha scalato 12,99 netflix', { kind: 'transaction', type: 'expense', amount: 12.99, categoryId: 'subscriptions' }],
  ['hanno addebitato 30 di assicurazione', { kind: 'transaction', type: 'expense', amount: 30, note: 'Assicurazione' }],
  ['prelievo 100', { kind: 'transaction', type: 'expense', amount: 100 }],
  ['sabato pizza 20', { kind: 'transaction', type: 'expense', amount: 20, categoryId: 'dining', occurredAt: '2026-09-12' }],
  ['stamattina colazione 3', { kind: 'transaction', type: 'expense', amount: 3, categoryId: 'dining', occurredAt: '2026-09-16' }],
  ["l'altro ieri taxi 15", { kind: 'transaction', type: 'expense', amount: 15, categoryId: 'transport', occurredAt: '2026-09-14' }],
  // a small number before a word of its own is a count, the money comes after
  ['2 caffè 8', { kind: 'transaction', type: 'expense', amount: 8, categoryId: 'dining', note: '2 caffè' }],
  ['3 birre 15', { kind: 'transaction', type: 'expense', amount: 15, categoryId: 'dining' }],
  ['ho preso 2 biglietti 30', { kind: 'transaction', type: 'expense', amount: 30 }],
  ['due caffè 2 40', { kind: 'transaction', type: 'expense', amount: 2.4, categoryId: 'dining' }],
  ['benzina 50 tondi', { kind: 'transaction', type: 'expense', amount: 50, categoryId: 'transport', note: 'Benzina' }],
];
describe('Italian: everyday spending', () => runCases('it', SPENDING, LABELS));

/** Money coming in. A bare "bonifico" is a transfer out (the category is "Risparmio / Bonifico"); the verb makes it income. */
const INCOME: Case[] = [
  ['mi hanno pagato 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['è arrivato lo stipendio 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['mi è arrivato lo stipendio 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['è entrato lo stipendio 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['stipendio accreditato 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['mi hanno accreditato lo stipendio 2400', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['ho ricevuto 2400 di stipendio', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['ho preso 2400 di stipendio', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['entrati 2400 di stipendio', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['tredicesima 1000', { kind: 'transaction', type: 'income', amount: 1000, categoryId: 'salary' }],
  ['quattordicesima 1500', { kind: 'transaction', type: 'income', amount: 1500, categoryId: 'salary' }],
  ['mi hanno fatto un bonifico di 300', { kind: 'transaction', type: 'income', amount: 300 }],
  ['mi è arrivato un bonifico di 300', { kind: 'transaction', type: 'income', amount: 300 }],
  ['un cliente mi ha pagato 500', { kind: 'transaction', type: 'income', amount: 500, categoryId: 'freelance' }],
  ['un cliente mi ha dato 500', { kind: 'transaction', type: 'income', amount: 500, categoryId: 'freelance' }],
  ['ho incassato 500 da un cliente', { kind: 'transaction', type: 'income', amount: 500, categoryId: 'freelance' }],
  ['ho fatto 200 con le ripetizioni', { kind: 'transaction', type: 'income', amount: 200, categoryId: 'freelance' }],
  ['mance 85', { kind: 'transaction', type: 'income', amount: 85 }],
  ['ho guadagnato 80 di mance', { kind: 'transaction', type: 'income', amount: 80 }],
  ['preso 50 di mance', { kind: 'transaction', type: 'income', amount: 50 }],
  ['ho venduto la bici 120', { kind: 'transaction', type: 'income', amount: 120 }],
  ['venduto il telefono vecchio 200', { kind: 'transaction', type: 'income', amount: 200 }],
  ['ho venduto il divano 150', { kind: 'transaction', type: 'income', amount: 150 }],
  ['rimborsati 32', { kind: 'transaction', type: 'income', amount: 32 }],
  ['rimborso 32', { kind: 'transaction', type: 'income', amount: 32, categoryId: 'other_income' }],
  ['è arrivato il rimborso 32', { kind: 'transaction', type: 'income', amount: 32, categoryId: 'other_income' }],
  ['mi hanno rimborsato 32', { kind: 'transaction', type: 'income', amount: 32, categoryId: 'other_income' }],
  ['la nonna mi ha dato 50', { kind: 'transaction', type: 'income', amount: 50, categoryId: 'gift_income' }],
  ['mia zia mi ha regalato 100', { kind: 'transaction', type: 'income', amount: 100, categoryId: 'gift_income' }],
  ['mi hanno regalato 100 per natale', { kind: 'transaction', type: 'income', amount: 100, categoryId: 'gift_income' }],
  ['paghetta 20', { kind: 'transaction', type: 'income', amount: 20, categoryId: 'gift_income' }],
  ['il bonus 100', { kind: 'transaction', type: 'income', amount: 100, categoryId: 'other_income' }],
  ['ho ricevuto il bonus 500', { kind: 'transaction', type: 'income', amount: 500, categoryId: 'other_income' }],
  ['mi è entrata la pensione 1200', { kind: 'transaction', type: 'income', amount: 1200, categoryId: 'other_income' }],
  ['cashback 5', { kind: 'transaction', type: 'income', amount: 5, categoryId: 'other_income' }],
  ['vinto 50 al gratta e vinci', { kind: 'transaction', type: 'income', amount: 50, categoryId: 'other_income' }],
  ['mi hanno restituito 40', { kind: 'transaction', type: 'income', amount: 40 }],
  ['Giulia mi ha ridato 20', { kind: 'transaction', type: 'income', amount: 20 }],
  ['mi sono entrati 300', { kind: 'transaction', type: 'income', amount: 300 }],
  ['accreditato 2400', { kind: 'transaction', type: 'income', amount: 2400 }],
  ['bonifico di 2400', { kind: 'transaction', type: 'expense', amount: 2400, categoryId: 'savings' }],
];
describe('Italian: money coming in', () => runCases('it', INCOME, LABELS));

/** More ways of asking. */
const MORE_QUESTIONS: Case[] = [
  ['quanto ho speso questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: null } }],
  ['quanto ho speso di spesa', { kind: 'question', question: { ask: 'spent', categoryId: 'groceries' } }],
  ['quanto spendo di benzina', { kind: 'question', question: { ask: 'spent', target: 'Benzina', fallbackCategoryId: 'transport' } }],
  ['quanto ho speso di caffè', { kind: 'question', question: { ask: 'spent', target: 'Caffè', fallbackCategoryId: 'dining' } }],
  ['quanto ho speso oggi per mangiare', { kind: 'question', question: { ask: 'spent', period: 'today', categoryIds: ['groceries', 'dining'] } }],
  ['quanto ho speso negli ultimi 30 giorni', { kind: 'question', question: { ask: 'spent', period: 'recentDays', days: 30 } }],
  ['quanto ho speso lo scorso weekend', { kind: 'question', question: { ask: 'spent', period: 'weekend' } }],
  ["quanto ho speso da amazon quest'anno", { kind: 'question', question: { ask: 'spent', period: 'year', target: 'Amazon' } }],
  ['quanto ho speso in bollette il mese scorso', { kind: 'question', question: { ask: 'spent', period: 'lastMonth', categoryId: 'utilities' } }],
  ['quanto ho speso in svago', { kind: 'question', question: { ask: 'spent', categoryId: 'entertainment' } }],
  ["quanto ho speso di affitto quest'anno", { kind: 'question', question: { ask: 'spent', period: 'year', categoryId: 'rent' } }],
  ['a quanto sono le spese questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: null } }],
  ['quanto sono andato a spendere questo mese', { kind: 'question', question: { ask: 'spent', period: 'month', target: null } }],
  ['quanto ho tirato fuori questa settimana', { kind: 'question', question: { ask: 'spent', period: 'week', target: null } }],
  // what is left
  ['quanto mi resta', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto mi rimane per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['quanto mi resta per mangiare fuori', { kind: 'question', question: { ask: 'left', categoryId: 'dining' } }],
  ['quanto mi rimane questo mese', { kind: 'question', question: { ask: 'left', target: null } }],
  ['mi resta qualcosa', { kind: 'question', question: { ask: 'left', target: null } }],
  ['ho ancora budget per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['quanto posso spendere per la spesa', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['quanto ho a disposizione', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto mi resta da spendere', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto ho ancora', { kind: 'question', question: { ask: 'left', target: null } }],
  ['quanto rimane nel budget', { kind: 'question', question: { ask: 'left', target: null } }],
  ["c'è ancora margine", { kind: 'question', question: { ask: 'left', target: null } }],
  // comparing
  ['ho speso più del mese scorso', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['quanto ho speso in più questo mese', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['sto spendendo di più del solito', { kind: 'question', question: { ask: 'compare', target: null } }],
  ['spendo meno del mese scorso', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  ['ho speso meno questa settimana', { kind: 'question', question: { ask: 'compare', period: 'week', target: null } }],
  ['sono messo meglio o peggio del mese scorso', { kind: 'question', question: { ask: 'compare', period: 'month', target: null } }],
  // where it went
  ['dove sono finiti i soldi', { kind: 'question', question: { ask: 'top', target: null } }],
  ['la spesa più grossa', { kind: 'question', question: { ask: 'biggest', target: null } }],
  ['dove è andato a finire lo stipendio', { kind: 'question', question: { ask: 'top', target: null } }],
  ['cosa mi è costato di più questo mese', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['qual è la mia spesa più alta', { kind: 'question', question: { ask: 'biggest', target: null } }],
  ['quanto ho speso mercoledì scorso', { kind: 'question', question: { ask: 'spent', period: 'day', date: '2026-09-09', target: null } }],
  ['imposta il budget della spesa a 400', { kind: 'plan', amount: 400, categoryId: 'groceries' }],
  ['sara mi deve 20', { kind: 'question', question: { ask: 'owed', price: 20, target: 'Sara' } }],
  ['quanto devo', { kind: 'question', question: { ask: 'owe' } }],
  ['2 caffè 4 ciascuno', { kind: 'transaction', amount: 8, note: '2 caffè' }],
  ['annulla', { kind: 'correction', correction: { remove: true } }],
  ['quanto ho speso da starbucks mercoledì scorso', { kind: 'question', question: { ask: 'spent', period: 'day', date: '2026-09-09', target: 'Starbucks' } }],
  ['qual è stata la mia spesa più grande il mese scorso', { kind: 'question', question: { ask: 'biggest', period: 'lastMonth', target: null } }],
  ['dove spendo di più questo mese', { kind: 'question', question: { ask: 'top', period: 'month', target: null } }],
  ['su cosa ho speso di più la settimana scorsa', { kind: 'question', question: { ask: 'top', period: 'lastWeek', target: null } }],
  ['quali sono le mie spese maggiori', { kind: 'question', question: { ask: 'top', target: null } }],
  // whether it fits
  ['posso permettermi delle scarpe da 80', { kind: 'question', question: { ask: 'afford', price: 80, target: 'Scarpe', fallbackCategoryId: 'shopping' } }],
  ['posso permettermi una cena da 50', { kind: 'question', question: { ask: 'afford', price: 50, fallbackCategoryId: 'dining' } }],
  ['mi posso permettere 100 di shopping', { kind: 'question', question: { ask: 'afford', price: 100, categoryId: 'shopping' } }],
  ['ci stanno 80 di scarpe nel budget', { kind: 'question', question: { ask: 'afford', price: 80, fallbackCategoryId: 'shopping' } }],
  ['rientrano 80 di scarpe nel budget', { kind: 'question', question: { ask: 'afford', price: 80, fallbackCategoryId: 'shopping' } }],
  ['posso spendere 30 per un libro', { kind: 'question', question: { ask: 'afford', price: 30, target: 'Libro' } }],
  ['ce la faccio con 200 di spesa', { kind: 'question', question: { ask: 'afford', price: 200, categoryId: 'groceries' } }],
  // income
  ['quanto ho guadagnato questo mese', { kind: 'question', question: { type: 'income', period: 'month', target: null } }],
  ["quanto ho guadagnato quest'anno", { kind: 'question', question: { type: 'income', period: 'year' } }],
  ['quanto ho incassato questo mese', { kind: 'question', question: { type: 'income', period: 'month' } }],
  ["quanto è entrato quest'anno", { kind: 'question', question: { type: 'income', period: 'year' } }],
  ['quante entrate questo mese', { kind: 'question', question: { type: 'income', period: 'month' } }],
  ['quanto ho ricevuto questa settimana', { kind: 'question', question: { type: 'income', period: 'week' } }],
  ['quanto mi è entrato in tutto', { kind: 'question', question: { type: 'income', period: 'all' } }],
];
describe('Italian: more questions', () => runCases('it', MORE_QUESTIONS, LABELS));

/** Fixing an entry, by name or the last one. */
const MORE_CORRECTIONS: Case[] = [
  ['no erano 14', { kind: 'correction', correction: { amount: 14, target: null } }],
  ['no era 14', { kind: 'correction', correction: { amount: 14 } }],
  ['no 15 euro', { kind: 'correction', correction: { amount: 15 } }],
  ['no, in realtà 15', { kind: 'correction', correction: { amount: 15 } }],
  ['correggi 15', { kind: 'correction', correction: { amount: 15 } }],
  ['cambialo a 15', { kind: 'correction', correction: { amount: 15 } }],
  ['era 15 euro', { kind: 'correction', correction: { amount: 15 } }],
  ['costava 15', { kind: 'correction', correction: { amount: 15 } }],
  ['fanno 15', { kind: 'correction', correction: { amount: 15 } }],
  ['no, metti 15', { kind: 'correction', correction: { amount: 15 } }],
  ['mettilo in ristoranti', { kind: 'correction', correction: { categoryId: 'dining', amount: null } }],
  ['mettilo in alimentari', { kind: 'correction', correction: { categoryId: 'groceries' } }],
  ['spostalo in bollette', { kind: 'correction', correction: { categoryId: 'utilities' } }],
  ['cambia quello in 14', { kind: 'correction', correction: { amount: 14, target: null } }],
  ['era ieri', { kind: 'correction', correction: { date: '2026-09-15' } }],
  ['era di ieri', { kind: 'correction', correction: { date: '2026-09-15' } }],
  ['era lunedì scorso', { kind: 'correction', correction: { date: '2026-09-14' } }],
  ['cancella', { kind: 'correction', correction: { remove: true, target: null } }],
  ['cancella la spesa', { kind: 'correction', correction: { remove: true, target: null } }],
  // naming the entry
  ["togli l'uber", { kind: 'correction', correction: { remove: true, target: 'uber' } }],
  ["cancella l'uber", { kind: 'correction', correction: { remove: true, target: 'uber' } }],
  ['togli il pranzo', { kind: 'correction', correction: { remove: true, target: 'pranzo' } }],
  ['rimuovi il pranzo', { kind: 'correction', correction: { remove: true, target: 'pranzo' } }],
  ['elimina netflix', { kind: 'correction', correction: { remove: true, target: 'netflix' } }],
  ['dimentica lo spotify', { kind: 'correction', correction: { remove: true, target: 'spotify' } }],
  ['cancella quella di spotify', { kind: 'correction', correction: { remove: true, target: 'spotify' } }],
  ['togli quella del caffè', { kind: 'correction', correction: { remove: true, target: 'caffè' } }],
  ['cambia il pranzo a 15', { kind: 'correction', correction: { remove: false, target: 'pranzo', amount: 15, categoryId: null } }],
  ["cambia l'uber in 32", { kind: 'correction', correction: { target: 'uber', amount: 32 } }],
  ['il pranzo era 15 non 12', { kind: 'correction', correction: { target: 'pranzo', amount: 15 } }],
  ["quell'uber era 32 non 23", { kind: 'correction', correction: { target: 'uber', amount: 32 } }],
  ['quel caffè era 2 non 3', { kind: 'correction', correction: { target: 'caffè', amount: 2 } }],
  ['sposta il pranzo in trasporti', { kind: 'correction', correction: { target: 'pranzo', categoryId: 'transport', amount: null } }],
  ['metti il caffè in svago', { kind: 'correction', correction: { target: 'caffè', categoryId: 'entertainment' } }],
  ['il pranzo era ieri', { kind: 'correction', correction: { target: 'pranzo', date: '2026-09-15', amount: null } }],
  // The number being corrected is dropped first (the pack's `notTail`), so only the new one is read.
  ['erano 14 non 12', { kind: 'correction', correction: { amount: 14, target: null } }],
  ['ho detto 14 non 12', { kind: 'correction', correction: { amount: 14, target: null } }],
];
/** ... and sentences near those words that stay entries. */
const MORE_NOT_CORRECTIONS: Case[] = [
  ['cancella netflix 15,99', { kind: 'transaction', amount: 15.99 }],
  ['togli 20 dai risparmi', { kind: 'transaction', amount: 20, categoryId: 'savings' }],
  ['elimina code 5', { kind: 'transaction', amount: 5 }],
  ['la cena era 30', { kind: 'transaction', amount: 30, categoryId: 'dining' }],
  ['il caffè era 2', { kind: 'transaction', amount: 2, categoryId: 'dining' }],
  ['metti 40 di benzina', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['metti 100 nel viaggio in Giappone', { kind: 'transaction', amount: 100 }],
];
describe('Italian: naming the entry to fix', () => runCases('it', MORE_CORRECTIONS, LABELS));
describe('Italian: still not corrections', () => runCases('it', MORE_NOT_CORRECTIONS, LABELS));

/** Reminders, with the day and the time as people say them. */
const MORE_REMINDERS: Case[] = [
  ["ricordami l'affitto il primo", { kind: 'reminder', occurredAt: '2026-10-01' }],
  ['non farmi dimenticare la bolletta venerdì', { kind: 'reminder', occurredAt: '2026-09-18' }],
  ["non farmi scordare l'affitto il primo", { kind: 'reminder', occurredAt: '2026-10-01' }],
  ['avvisami alle 20 di segnare gli scontrini', { kind: 'reminder', reminderTime: '20:00' }],
  ['ricordami ogni lunedì di controllare il budget', { kind: 'reminder', reminderRepeat: 'weekly', occurredAt: '2026-09-21' }],
  ['ricordami tutti i venerdì di fare la spesa', { kind: 'reminder', reminderRepeat: 'weekly' }],
  ['ricordami ogni giorno di segnare le spese', { kind: 'reminder', reminderRepeat: 'daily' }],
  ['ricordami ogni sera alle 21 di segnare le spese', { kind: 'reminder', reminderRepeat: 'daily', reminderTime: '21:00' }],
  ["ricordami il primo di ogni mese di pagare l'affitto", { kind: 'reminder', reminderRepeat: 'monthly', occurredAt: '2026-10-01' }],
  ["ricordami ogni mese l'affitto", { kind: 'reminder', reminderRepeat: 'monthly' }],
  ['ricordami domani la bolletta', { kind: 'reminder', occurredAt: '2026-09-17' }],
  ['ricordami il bollo il 30', { kind: 'reminder', occurredAt: '2026-09-30' }],
  ['ricordami alle 18 di pagare la palestra', { kind: 'reminder', reminderTime: '18:00', occurredAt: '2026-09-16' }],
  ['ricordami venerdì prossimo di pagare la rata', { kind: 'reminder', occurredAt: '2026-09-18' }],
  ['ricordami fra 3 giorni di pagare il dentista', { kind: 'reminder', occurredAt: '2026-09-19' }],
  ['ricordami il 15 ottobre la rata', { kind: 'reminder', occurredAt: '2026-10-15' }],
  ['mettimi un promemoria per il 20: pagare la tari', { kind: 'reminder', occurredAt: '2026-09-20' }],
  ["ricordati che il 5 c'è l'affitto", { kind: 'reminder', occurredAt: '2026-10-05' }],
  ['promemoria affitto il primo', { kind: 'reminder', occurredAt: '2026-10-01' }],
  ['ricordami stasera di controllare il conto', { kind: 'reminder', occurredAt: '2026-09-16' }],
  ['ricordami domani mattina di chiamare la banca', { kind: 'reminder', occurredAt: '2026-09-17' }],
  ['ricordami la bolletta della luce entro il 20', { kind: 'reminder', occurredAt: '2026-09-20' }],
  ['avvertimi il 28 che scade il bollo', { kind: 'reminder', occurredAt: '2026-09-28' }],
  ['puoi ricordarmi di pagare netflix il 12', { kind: 'reminder', occurredAt: '2026-10-12' }],
  ["ricordami che lunedì devo pagare l'asilo", { kind: 'reminder', occurredAt: '2026-09-21' }],
  ['ricordami a mezzogiorno di segnare il pranzo', { kind: 'reminder', reminderTime: '12:00' }],
  // spoken clock times
  ['ricordami alle 9 e 30 di pagare la bolletta', { kind: 'reminder', reminderTime: '09:30' }],
  ['ricordami alle 9 30 di pagare la bolletta', { kind: 'reminder', reminderTime: '09:30' }],
  ['ricordami alle 9.30 di pagare la bolletta', { kind: 'reminder', reminderTime: '09:30' }],
  ['ricordamelo alle 8 e mezza', { kind: 'reminder', reminderTime: '08:30' }],
  ['ricordami domani alle 9 e mezza di pagare la bolletta', { kind: 'reminder', reminderTime: '09:30', occurredAt: '2026-09-17' }],
  ['ricordami alle 9 e un quarto di pagare', { kind: 'reminder', reminderTime: '09:15' }],
  ['ricordami alle 9 meno un quarto di pagare', { kind: 'reminder', reminderTime: '08:45' }],
  ['ricordami alle 20 e 45 di segnare le spese', { kind: 'reminder', reminderTime: '20:45' }],
];
describe('Italian: more reminders', () => runCases('it', MORE_REMINDERS, LABELS));

/** What dictation writes for spoken numbers. */
const DICTATION: Case[] = [
  ['caffè quattro e cinquanta', { kind: 'transaction', amount: 4.5, categoryId: 'dining' }],
  ['caffè 4 50', { kind: 'transaction', amount: 4.5, categoryId: 'dining' }],
  ['ho speso 4 50 per il caffè', { kind: 'transaction', amount: 4.5, categoryId: 'dining' }],
  ['venti euro di pranzo', { kind: 'transaction', amount: 20, categoryId: 'dining' }],
  ['cento di spesa', { kind: 'transaction', amount: 100, categoryId: 'groceries' }],
  ['milleduecento di affitto', { kind: 'transaction', amount: 1200, categoryId: 'rent' }],
  ['mille di affitto', { kind: 'transaction', amount: 1000, categoryId: 'rent' }],
  ['12 euro e 50 di pranzo', { kind: 'transaction', amount: 12.5, categoryId: 'dining' }],
  ['pranzo 12,50', { kind: 'transaction', amount: 12.5, categoryId: 'dining' }],
  ['pranzo dodici e cinquanta', { kind: 'transaction', amount: 12.5, categoryId: 'dining' }],
  ['12 e 50 di pranzo', { kind: 'transaction', amount: 12.5, categoryId: 'dining' }],
  ['ho speso 12 e 50 in pizza', { kind: 'transaction', amount: 12.5, categoryId: 'dining' }],
  ['caffè 1 e 50', { kind: 'transaction', amount: 1.5, categoryId: 'dining' }],
  ['cena 35 e 50', { kind: 'transaction', amount: 35.5, categoryId: 'dining' }],
  ['spesa 85 e 40', { kind: 'transaction', amount: 85.4, categoryId: 'groceries' }],
  ['spesa 85 euro e 40', { kind: 'transaction', amount: 85.4, categoryId: 'groceries' }],
  ['caffè un euro e venti', { kind: 'transaction', amount: 1.2, categoryId: 'dining' }],
  ['un euro e cinquanta di caffè', { kind: 'transaction', amount: 1.5, categoryId: 'dining' }],
  ['un caffè 1 euro', { kind: 'transaction', amount: 1, categoryId: 'dining' }],
  ['otto e mezzo di pranzo', { kind: 'transaction', amount: 8.5, categoryId: 'dining' }],
  ['pranzo 8 e mezzo', { kind: 'transaction', amount: 8.5, categoryId: 'dining' }],
  ['cinque euro e mezzo di gelato', { kind: 'transaction', amount: 5.5, categoryId: 'dining' }],
  ['ventidue e cinquanta di cena', { kind: 'transaction', amount: 22.5, categoryId: 'dining' }],
  ['centoventi di scarpe', { kind: 'transaction', amount: 120, categoryId: 'shopping' }],
  ['duecentocinquanta euro di rata', { kind: 'transaction', amount: 250, categoryId: 'debt' }],
  ['benzina quaranta', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['cinquanta di benzina', { kind: 'transaction', amount: 50, categoryId: 'transport' }],
  ['una ventina di euro di benzina', { kind: 'transaction', amount: 20, categoryId: 'transport' }],
  ['duemila e quattrocento di stipendio', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['stipendio duemilaquattrocento', { kind: 'transaction', type: 'income', amount: 2400, categoryId: 'salary' }],
  ['tremila di stipendio', { kind: 'transaction', type: 'income', amount: 3000, categoryId: 'salary' }],
  ['mezzo chilo di pane 2', { kind: 'transaction', amount: 2, categoryId: 'groceries' }],
];
describe('Italian: what dictation writes', () => runCases('it', DICTATION, LABELS));

/** Entries that stay entries, even with a period word or "totale" in them, or two numbers around "e". */
const MORE_STAY_ENTRIES: Case[] = [
  ['pranzo 12 totale', { kind: 'transaction', amount: 12, categoryId: 'dining' }],
  ['spesa 85 questa settimana', { kind: 'transaction', amount: 85, categoryId: 'groceries' }],
  ['cena 40 in totale', { kind: 'transaction', amount: 40, categoryId: 'dining' }],
  ['totale 40 di cena', { kind: 'transaction', amount: 40, categoryId: 'dining' }],
  ['questa settimana 40 di benzina', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['40 di benzina questa settimana', { kind: 'transaction', amount: 40, categoryId: 'transport' }],
  ['caffè 2', { kind: 'transaction', amount: 2, categoryId: 'dining' }],
  ['ho speso 85 alla coop', { kind: 'transaction', amount: 85, categoryId: 'groceries' }],
];
describe('Italian: more entries that stay entries', () => runCases('it', MORE_STAY_ENTRIES, LABELS));

// "pranzo 12 e caffè 2" is two entries (a word between the numbers), while "cena 35 e 50" is one amount with cents.
describe('Italian: a list around "e" still splits', () => {
  test('pranzo 12 e caffè 2', () => {
    const r = parseOne('pranzo 12 e caffè 2', 'it', LABELS);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ amount: 12, categoryId: 'dining' });
    expect(r[1]).toMatchObject({ amount: 2, categoryId: 'dining' });
  });
});

// Still to come from the core (not a pack change): a correction with "non" and the old number, "erano 14 non 12",
// "ho detto 14 non 12". `parseCorrectionText` sees two numbers and gives up (`amt.multiple`); it would need a pack
// field such as `correction.notTail` (/\s+(?:e )?non [€$]?\d[\d.,]*(?: ?euro)?$/) stripped from `rest` before
// `extractAmount`, so the second number is the one being replaced and never a second amount.

/** Misreads a reviewer reproduced: "ehm 15", spending on payday, a terse question, the first of the month, the baker. */
const REVIEWED_MISREADS: Case[] = [
  ['no aspetta, 15', { kind: 'correction', correction: { amount: 15 } }],
  ['aspetta, 15', { kind: 'correction', correction: { amount: 15 } }],
  ['ehm 15', { kind: 'correction', correction: { amount: 15 } }],
  // "allo scorso stipendio" says when: the groceries stay spending and the pay noun leaves the note.
  ['spesa 40 allo scorso stipendio', { kind: 'transaction', type: 'expense', amount: 40, categoryId: 'groceries', note: null }],
  ['stipendio 1800', { kind: 'transaction', type: 'income', amount: 1800, categoryId: 'salary', note: null }],
  ['sto bene con la spesa?', { kind: 'question', question: { ask: 'left', categoryId: 'groceries' } }],
  ['affitto 900 il primo', { kind: 'transaction', amount: 900, categoryId: 'rent', occurredAt: '2026-09-01', note: 'Affitto' }],
  ['affitto 900 il primo del mese', { kind: 'transaction', amount: 900, categoryId: 'rent', occurredAt: '2026-09-01', note: 'Affitto' }],
  ['panettiere 4,30', { kind: 'transaction', amount: 4.3, categoryId: 'groceries' }],
  ['20 dal panettiere', { kind: 'transaction', amount: 20, categoryId: 'groceries' }],
];

describe('Italian: reviewed misreads', () => runCases('it', REVIEWED_MISREADS, LABELS));

/**
 * Waiting on the parser core: digit-and-scale runs ("2 mila") and a named month as a question period
 * (`question.monthNames` is already in the pack). Un-skip once the core change is merged.
 */
describe('after core merge', () => {
  const pending: Case[] = [
    ['2 mila euro di affitto', { kind: 'transaction', amount: 2000, categoryId: 'rent' }],
    ['2mila di affitto', { kind: 'transaction', amount: 2000, categoryId: 'rent' }],
    ['quanto ho speso ad agosto', { kind: 'question', question: { ask: 'spent', period: 'namedMonth', month: 7 } }],
  ];
  runCases('it', pending, LABELS);
});

describe('it: things to do by voice', () => {
  // A goal named in this language and the repeating entries' names, as the app hands them to the parser.
  const goals = [{ ...GOALS[0], name: 'Viaggio in Giappone' }];
  const ruleNames = ['netflix', 'palestra', 'spotify'];
  it.each([
    ['metti in pausa netflix', { kind: 'command', command: { rule: { action: 'pause', target: 'netflix' } } }],
    ['riprendi netflix', { kind: 'command', command: { rule: { action: 'resume', target: 'netflix' } } }],
    ["elimina l'abbonamento spotify", { kind: 'command', command: { rule: { action: 'remove', target: 'spotify' } } }],
    ["segna l'obiettivo viaggio come raggiunto", { kind: 'command', command: { goal: { action: 'done', id: 'g1' } } }],
    ['lo stesso', { kind: 'command', command: { again: { target: null } } }],
    ['un altro caffè', { kind: 'command', command: { again: { target: 'caffè' } } }],
    ["passa all'inglese", { kind: 'command', command: { language: 'en' } }],
    ['cambia valuta in euro', { kind: 'command', command: { currency: 'EUR' } }],
    ['modalità scura', { kind: 'command', command: { theme: 'dark' } }],
    ['aiuto', { kind: 'command', command: { help: true } }],
    ["riapri l'obiettivo viaggio", { kind: 'command', command: { goal: { action: 'reopen', id: 'g1' } } }],
  ])('%s', (text, expected) => {
    const r = parseOne(text as string, 'it', undefined, goals, ruleNames);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject(expected as object);
  });
});
