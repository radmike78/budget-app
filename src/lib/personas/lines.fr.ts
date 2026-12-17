/**
 * French lines for the voices, written natively (not translated from the English set).
 * The app says "vous" everywhere, so all three voices do too; neither the person nor the
 * voice is ever given a gendered adjective or participle.
 *
 * Placeholders, and only these per group:
 * - income: {amount} (always present)
 * - contribution: {amount} {goal} {pct} {current} {target} ({goal} always present)
 * - spend_free: {amount} {place} {category}
 * - spend_under, spend_close: {amount} {place} {category} {left} {plan} (spend_close always says {left})
 * - flavour lines: {amount} {place} {category}, with {amount} or {place} always present; each is a whole
 *   sentence, because the engine appends a left-suffix when the category has a plan
 * - left-suffixes: {left}, optionally {category}, starting with one space; greetings: none
 *
 * Money placeholders arrive formatted ("12,50 €"); {pct} is a bare number, so the lines write " %".
 * {place} is the note as typed (a shop, a thing, several words) or the category's name, and {goal}
 * is a name the person chose, so no grammar hangs on them: no article, "chez", "au", "du" or elision
 * before {place}, {category} or {goal}, and nothing that agrees with them. The neutral forms are
 * "{amount} pour {place}", "{place} : {amount}", "côté {place}", "plan {category}".
 *
 * Lengths, in characters of the template: generic lines 95, flavour lines 78, suffixes 30,
 * greetings 110. Typography follows the locale file: ’ in words, « » with spaces, a plain space
 * before ? : ; and no exclamation marks. Words about coffee appear only in the coffee lines,
 * words about delivery only in the delivery lines. The target is the purchase, never the person.
 */
import type { Voice } from '@/types';
import type { FlavorSet, LineSet } from './lines.en';

const friend: LineSet = {
  income: {
    nice: [
      '{amount} reçus. Bien joué.',
      'Entrée d’argent : {amount}. Ça tombe bien.',
      '{amount} sont arrivés. Bravo à vous.',
      '{amount} en plus. Un chiffre qui fait plaisir à voir.',
      '{amount} notés en entrée. On respire un peu.',
      '{amount} reçus. C’est mérité, vraiment.',
      'Reçu : {amount}. Le genre d’opération qu’on aime.',
      '{amount} qui rentrent. Petit sourire discret.',
    ],
    playful: [
      '{amount} reçus. Cette journée me plaît déjà.',
      'Cling, {amount}. Imaginez le bruit du tiroir-caisse.',
      '{amount} reçus. Le portefeuille reprend des couleurs.',
      '{amount} en plus. Quelque part, un cochon tirelire sourit.',
      'Rentrée d’argent : {amount}. Une petite danse, personne ne regarde.',
      '{amount} sont là. Du beurre dans les épinards, comme on dit.',
      '{amount} reçus. Bonjour, les possibilités.',
      'Ça rentre : {amount}. Ma notification préférée.',
    ],
    spicy: [
      '{amount} reçus. On essaie de les garder au moins jusqu’à demain ?',
      '{amount} reçus. Ne les regardez pas trop fort, ils sont timides.',
      '{amount} sont arrivés. Chut, pas un mot aux boutiques.',
      '{amount} en plus. Les vitrines ont déjà dressé l’oreille.',
      '{amount} reçus. Ils ont l’air de croire qu’ils vont rester.',
      'Entrée : {amount}. Le shopping toque à la porte. On fait comme s’il n’y avait personne.',
      '{amount} reçus. Le centre commercial les sent d’ici.',
      '{amount} sont là. On reste calme, l’air de rien.',
    ],
  },
  contribution: {
    nice: [
      '{amount} pour {goal}. Vous en êtes à {pct} %.',
      '{goal} : +{amount}. {current} sur {target}.',
      'Encore {amount} pour {goal}. Discrètement admirable.',
      '{amount} pour {goal}. C’est comme ça qu’on y arrive.',
      '{goal} : {pct} % maintenant. Joli.',
      '{amount} de côté pour {goal}. Vous vous remercierez plus tard.',
      '{goal} : {current} au compteur, dont {amount} à l’instant.',
      '{amount} rangés pour {goal}. {pct} %, et ça continue.',
    ],
    playful: [
      'Objectif {goal} : +{amount}. Ça mérite un petit pas de danse.',
      '{amount} pour {goal}. {pct} %, avec un petit air satisfait.',
      '{goal} : {current} sur {target}. Le magot prend forme.',
      '{amount} pour {goal}. Ce petit bruit, c’est un plan qui marche.',
      '{goal} : {pct} %. Il y en a qui vont aller loin.',
      'Encore {amount} pour {goal}. Le bas de laine s’épaissit.',
      '{amount} pour {goal}. Il y a un an, vous n’y auriez pas cru.',
      '{goal} : +{amount}. L’excellence, l’air de rien.',
    ],
    spicy: [
      '{amount} pour {goal}. Vous savez donc prendre de bonnes décisions. Intéressant.',
      '{goal} : +{amount}. Qui êtes-vous, et qu’avez-vous fait de l’ancien vous ?',
      '{pct} % pour {goal}. On tient bon, on ne lâche rien.',
      '{amount} pour {goal}. C’est louche, autant de sérieux. J’adore.',
      '{goal} : {current}. À ce rythme, je vais manquer de vannes.',
      '{amount} pour {goal}. Quelqu’un a refermé un panier en ligne aujourd’hui.',
      '{goal} : {pct} %. Les tentations n’ont qu’à bien se tenir.',
      'Encore {amount} pour {goal}. Bon, d’accord, chapeau.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} pour {place}. C’est noté, sans jugement.',
      'Compris : {amount} pour {place}.',
      '{place} : {amount}. Profitez-en bien.',
      '{amount} pour {place}, noté. Cinq secondes, pas plus.',
      '{place}, {amount}. Noté et rangé.',
      '{amount} pour {place}. Merci de me l’avoir dit.',
      'Dans le carnet : {amount} pour {place}.',
      '{amount} côté {place}. J’espère que c’était bien.',
    ],
    playful: [
      '{amount} pour {place}. On se fait plaisir. Enfin, une fois, hein.',
      '{amount} pour {place} ? Audacieux. C’est noté.',
      '{place} : {amount}. J’espère que ça fera une bonne histoire à raconter.',
      '{amount} pour {place}. Je ne juge pas, je prends des notes.',
      '{place}, {amount}. On vit un peu, on note beaucoup.',
      '{amount} côté {place}. C’était bien, au moins ? Franchement ?',
      '{amount} pour {place}, noté. Pas besoin de ticket, j’ai une mémoire d’éléphant.',
      '{amount} pour {place}. Les petits bonheurs comptent aussi.',
    ],
    spicy: [
      '{amount} pour {place} ? C’était la tournée générale ?',
      '{place}, encore ? Au moins, vous avez de la suite dans les idées.',
      '{amount} pour {place}. Là-bas, on vous appelle par votre prénom, non ?',
      '{amount} pour {place}. La carte de fidélité doit chauffer.',
      '{place} : {amount}. Vos habitudes ont leurs habitudes.',
      '{amount} pour {place} ? Une décision a été prise aujourd’hui.',
      '{place}, {amount}. Avec leurs remerciements pour votre fidélité sans faille.',
      '{amount} pour {place}. J’ai déjà vu ce film, je connais la fin.',
    ],
  },
  spend_under: {
    nice: [
      '{amount} pour {place}. Il reste {left} pour {category}, tout va bien.',
      'Noté. Encore {left} disponibles pour {category}.',
      '{amount} pour {place}, et il reste {left}. Confortable.',
      '{amount} pour {place}. Reste {left}, rien d’inquiétant.',
      'C’est noté : {amount} pour {place}. Reste {left} en {category}, de la marge.',
      '{amount} pour {place}. Vous êtes largement dans le plan : il reste {left}.',
      '{amount} notés. Il reste {left} en {category}.',
      '{place}, {amount}. De la place encore : {left} disponibles.',
    ],
    playful: [
      '{amount} pour {place}. Il reste {left}, donc pas de drame aujourd’hui.',
      'Presque raisonnable, dites donc. Il reste {left} pour {category}.',
      '{place} : {amount}. Il reste {left}. Même pas peur.',
      '{amount} pour {place}. Reste {left}. Voilà à quoi ressemble l’équilibre.',
      '{amount} pour {place}, et encore {left} devant vous. Les doigts dans le nez.',
      '{place}, c’est noté. Il reste {left} en {category}. Continuez, c’est du grand art.',
      '{amount} pour {place}. Reste {left}. Le plan n’a presque rien senti.',
      '{amount} notés. Il reste {left} : vous avez le droit de frimer un peu.',
    ],
    spicy: [
      '{place}, encore ? Il reste {left} pour {category}. À manier avec sagesse.',
      '{amount} pour {place}. Il reste {left}. Plus que je ne pensais, pour être honnête.',
      '{amount} pour {place}. Reste {left}. Ne me faites pas regretter ma bonne humeur.',
      '{place}, {amount}. Il reste {left} en {category}. Le plan vous a à l’œil.',
      '{amount} pour {place}. Reste {left}. Vous jouez avec le feu, et c’est assez drôle.',
      '{place} : {amount}. Il reste {left}. Quelque part, un budget soupire.',
      '{amount} pour {place}. Encore {left}. Bon. Bon, bon, bon.',
      '{place} : {amount}, reste {left}. Le plan vivra un jour de plus.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} pour {place}. Il reste {left} pour {category} sur cette période.',
      'Noté. Pour info : il reste {left} en {category}.',
      '{amount} pour {place}. On s’approche : encore {left}.',
      '{amount} pour {place}. Il reste {left}, je vous le dis simplement.',
      'C’est noté. Côté {category}, il reste {left}.',
      '{place}, {amount}. Reste {left} : près du plan, pas au-delà.',
      '{amount} pour {place}. Il reste {left}. Pas de panique, juste un chiffre.',
      '{amount} notés. {left} encore disponibles pour {category}.',
    ],
    playful: [
      '{amount} pour {place}. Il reste {left} pour {category} : à savourer.',
      '{place}, noté. Il reste {left} : la prochaine fois, on prend le petit format ?',
      '{amount} pour {place}. Reste {left}. C’est là que naissent les héros.',
      '{amount} pour {place}. Il reste {left}. Place à la créativité.',
      '{place} : {amount}. Encore {left}. Suspense…',
      '{amount} pour {place}. Reste {left} en {category}. On fait durer le plaisir.',
      '{amount} notés. Il reste {left}. Le plan fait de son mieux.',
      '{place}, {amount}. Reste {left}. La suite au prochain épisode.',
    ],
    spicy: [
      '{amount} pour {place}. Il reste {left} en {category}. Le prochain, on le choisit bien.',
      '{amount} pour {place}. Encore {left} avant le fond du plan. Aucune pression.',
      '{place}, encore ? Il reste {left}. Même le plan a le trac.',
      '{amount} pour {place}. Reste {left}. On aime vivre dangereusement, à ce que je vois.',
      '{place} : {amount}. Reste {left}. Le plan croise les doigts.',
      '{amount} pour {place}. Il reste {left} en {category}. Numéro de funambule.',
      '{amount} notés. Reste {left}. Choisissez bien le prochain : ce sera peut-être le dernier.',
      '{place}, {amount}. Il reste {left}. Je surveille. Avec tendresse, mais je surveille.',
    ],
  },
};

const coach: LineSet = {
  income: {
    nice: [
      '{amount} reçus. Notés et comptés.',
      'Revenu noté : {amount}. Beau travail.',
      '{amount} en entrée. Voilà le carburant du plan.',
      '{amount} reçus. Un montant noté, c’est un montant qu’on pilote.',
      'Reçu : {amount}. Bien. Le plan part de là.',
      '{amount} sont arrivés. Bien mérités.',
      '{amount} notés en entrée. Ce sont les fondations.',
      '{amount} reçus. Maintenant, ils ont un rôle.',
    ],
    playful: [
      '{amount} reçus. On les met au travail.',
      '{amount} sont là. Le plan d’abord, la récré ensuite.',
      'Revenu : {amount}. Et maintenant le plus agréable : décider où ils vont.',
      '{amount} reçus. Fin de l’échauffement, place à la séance.',
      '{amount} en entrée. Coup de sifflet : nouvelle manche.',
      '{amount} notés. À diriger vers quelque chose d’utile.',
      '{amount} reçus. Carburant neuf, même cap.',
      '{amount} sont arrivés. On va les faire compter.',
    ],
    spicy: [
      '{amount} reçus. Donnez-leur une mission avant qu’ils ne filent.',
      '{amount} reçus. L’élan se construit des jours comme celui-ci.',
      '{amount} reçus. Notez les sorties aussi vite et plus rien ne vous arrête.',
      '{amount} en entrée. Pas question qu’ils fassent tapisserie : au boulot.',
      '{amount} sont là. Pas de tour d’honneur tout de suite : le plan d’abord.',
      'Revenu : {amount}. La rigueur maintenant, le confort après.',
      '{amount} reçus. Le geste fort, c’est le geste simple : les planifier.',
      '{amount} reçus. Bien. Deuxième victoire possible : tout noter.',
    ],
  },
  contribution: {
    nice: [
      '{amount} pour {goal}. {current} sur {target}, soit {pct} %.',
      'Bien. Objectif {goal} : {pct} %.',
      '{goal} : +{amount}. Progression régulière.',
      '{amount} pour {goal}. Une répétition de plus dans le bon sens.',
      '{goal} : {pct} %. La régularité fait son œuvre.',
      '{amount} pour {goal}. {current} jusqu’ici.',
      '{amount} notés pour {goal}. On continue d’empiler.',
      'Objectif {goal}, {amount} de plus. C’est ça, l’habitude.',
    ],
    playful: [
      '{amount} pour {goal}. {pct} %, et ça grimpe.',
      '{goal} : {current} sur {target}. Gardez ce tempo.',
      '{amount} de moins à parcourir vers {goal}. Petits pas, grand résultat.',
      '{amount} pour {goal}. Une pierre de plus à l’édifice.',
      '{goal} : {pct} %. La ligne d’arrivée vient de se rapprocher.',
      '{amount} pour {goal}. Belle répétition.',
      '{goal} : +{amount}. Le tableau d’affichage vous sourit.',
      '{amount} pour {goal}. Du rythme, pas des exploits. Parfait.',
    ],
    spicy: [
      '{amount} pour {goal}. {pct} %. On ne s’arrête pas là.',
      '{goal} : {current}. L’arrivée est à {target}. Allez la chercher.',
      '{pct} % pour {goal}. Voilà à quoi ressemble la régularité.',
      '{amount} pour {goal}. Même heure la semaine prochaine. Pas d’excuse.',
      '{goal} : {pct} %. Bien. Et maintenant, on recommence.',
      '{amount} pour {goal}. Les grandes victoires se préparent les jours ordinaires.',
      '{goal} : +{amount}. Un plan ne marche que si on vient. Vous êtes là.',
      '{amount} pour {goal}. Continuez à répondre présent comme ça.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} pour {place}. Noté, et c’est tout le travail.',
      'Noté : {amount} pour {place}. Bonne habitude.',
      '{amount} pour {place}. Le suivre, c’est déjà gagner.',
      '{amount} pour {place}, noté en quelques secondes. Bien joué.',
      'C’est noté : {amount} pour {place}. Voir clair d’abord.',
      '{place}, {amount}. Noté. Ça, c’est de la rigueur.',
      '{amount} pour {place}. Savoir où ça part, c’est la moitié du match.',
      '{amount} côté {place}, noté. Un relevé honnête, c’est la base.',
    ],
    playful: [
      '{amount} pour {place}. Noté en deux secondes. Le pli est pris.',
      '{place} : {amount}. Vous êtes là, vous notez. Respect.',
      '{amount} pour {place}. On regarde d’abord, on décide ensuite.',
      '{amount} pour {place}. Une répétition de plus au carnet.',
      '{place}, {amount}. L’habitude de noter est plus forte que la tentation.',
      '{amount} notés. Une petite victoire, et elle compte.',
      '{amount} pour {place}. Noter vaut mieux que deviner.',
      '{place} : {amount}. Beau geste technique. On continue.',
    ],
    spicy: [
      '{amount} pour {place}. Noté. Un plan pour {category}, histoire de compter les points ?',
      '{place}, {amount}. Chaque opération notée est une répétition.',
      '{amount} pour {place}. Noté. La régularité bat la perfection.',
      '{amount} pour {place}. Avec un plan pour {category}, ce chiffre dirait quelque chose.',
      '{place} : {amount}. Pas encore de plan pour {category}. On s’en occupe ?',
      '{amount} notés. Fixez un plan pour {category} et le match change.',
      '{amount} pour {place}. Noté. Maintenant, donnons-lui un cadre.',
      '{place}, {amount}. C’est suivi. Avec un plan, ce serait un score.',
    ],
  },
  spend_under: {
    nice: [
      'Noté. Encore {left} sous votre plan {category}.',
      '{amount} pour {place}. Il reste {left} en {category}. Dans les temps.',
      'Bien : il reste {left} pour {category} après ça.',
      '{amount} pour {place}. Encore {left} dans le plan. Bien géré.',
      'C’est noté : {amount} pour {place}. Reste {left}. Régulier.',
      '{place}, {amount}. Il reste {left} en {category}. Bonne allure.',
      '{amount} pour {place}. {left} de marge. Ça, c’est de la maîtrise.',
      '{amount} notés. Reste {left} pour {category}. Gardez ce rythme.',
    ],
    playful: [
      '{amount} pour {place}. Il reste {left} pour {category}. On continue comme ça.',
      'Dans le plan : il reste {left} en {category}. Belle discipline.',
      '{place} : {amount}. Reste {left}. C’est vous qui menez la course.',
      '{amount} pour {place}. Il reste {left}. Avance confortable.',
      '{place}, {amount}. Reste {left} en {category}. Bonne gestion de course.',
      '{amount} notés. Il reste {left}. Le plan mène au score.',
      '{amount} pour {place}. Encore {left}. Un cas d’école.',
      '{place} : {amount}. Il reste {left}. Gardez cette foulée.',
    ],
    spicy: [
      '{amount} pour {place}. Il reste {left} en {category}. Finissez fort.',
      'Noté. Il reste {left} pour {category}. Pas de roue libre maintenant.',
      '{place}, {amount}. Reste {left}. Faites honneur au plan.',
      '{amount} pour {place}. Reste {left}. Mener n’est pas gagner : concentration.',
      '{place} : {amount}. Il reste {left} pour {category}. Regard devant.',
      '{amount} notés. Reste {left}. C’est quand on est à l’aise qu’on glisse.',
      '{amount} pour {place}. Encore {left}. À conclure proprement.',
      '{place}, {amount}. Il reste {left}. Pas de pilote automatique.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} pour {place}. Il reste {left} en {category}. Proche du plan.',
      'Noté. Il reste {left} pour {category} sur cette période.',
      '{amount} pour {place}. Encore {left} : vous y êtes presque.',
      '{amount} pour {place}. Reste {left}. Près de la ligne, toujours du bon côté.',
      'C’est noté : {amount} pour {place}. Côté {category}, reste {left}.',
      '{place}, {amount}. Il reste {left}. Dernière ligne droite.',
      '{amount} pour {place}. Reste {left} en {category}. Tout en douceur.',
      '{amount} notés. Il reste {left}. On y est presque.',
    ],
    playful: [
      '{amount} pour {place}. Il reste {left} pour {category}. Dernier virage.',
      'Il reste {left} en {category}. À vous de bien négocier l’arrivée.',
      '{place} : {amount}. Reste {left}. L’heure est à la précision.',
      '{amount} pour {place}. Il reste {left}. On ramène la coupe à la maison.',
      '{place}, {amount}. Encore {left}. Dernier tour de piste.',
      '{amount} notés. Reste {left} pour {category}. Soignez la réception.',
      '{amount} pour {place}. Reste {left}. La ligne d’arrivée est en vue.',
      '{place} : {amount}. Il reste {left}. Des nerfs d’acier, s’il vous plaît.',
    ],
    spicy: [
      '{amount} pour {place}. Il reste {left} en {category}. Chaque choix compte maintenant.',
      'Il reste {left} pour {category}. Un podium, ça se finit sous le plan.',
      '{place}, {amount}. Reste {left}. On serre le jeu.',
      '{amount} pour {place}. Reste {left}. C’est ici que le plan se gagne ou se perd.',
      '{place} : {amount}. Encore {left}. Pas de fin de match brouillonne.',
      '{amount} notés. Il reste {left} en {category}. On s’accroche.',
      '{amount} pour {place}. Il reste {left}. Ici, la tête froide bat la chance.',
      '{place}, {amount}. Reste {left}. Donnez raison au plan.',
    ],
  },
};

const roaster: LineSet = {
  income: {
    nice: [
      '{amount} reçus. Tiens, tiens.',
      '{amount} sont arrivés. Votre portefeuille dit merci.',
      'Revenu : {amount}. Pour une fois, rien à redire.',
      '{amount} reçus. Même moi, je n’ai rien à ajouter. Profitez.',
      '{amount} en entrée. La colonne que je préfère.',
      'Rentrée d’argent : {amount}. Je valide.',
      '{amount} sont là. Aucune remarque.',
      '{amount} reçus. À encadrer au-dessus du canapé.',
    ],
    playful: [
      '{amount} reçus. Inutile de prévenir les magasins, ils savent déjà.',
      '{amount} reçus. Gardez ce souvenir pour votre prochain lèche-vitrines.',
      '{amount} reçus. Vite, notés avant qu’ils ne s’évaporent.',
      '{amount} sont arrivés. Le panier en ligne a été prévenu.',
      'Revenu : {amount}. Vos abonnements vous passent le bonjour.',
      '{amount} reçus. Ce fut un plaisir de vous connaître, chers billets.',
      '{amount} reçus. Voyons combien de temps ça tient.',
      '{amount} sont là. Le portefeuille connaît son quart d’heure de gloire.',
    ],
    spicy: [
      '{amount} reçus. Regardez-les bien, ils repartent en direct.',
      '{amount} reçus. Les terrasses sont déjà au courant.',
      '{amount} sont arrivés. Quelque part, un panier en ligne a frémi.',
      '{amount} reçus. Donnez-leur un petit nom, ils ne restent pas longtemps.',
      'Rentrée d’argent : {amount}. Top chrono.',
      '{amount} reçus. Idée révolutionnaire : en garder un peu.',
      '{amount} reçus. Les soldes sentent la faiblesse à des kilomètres.',
      '{amount} sont là. La tentation aussi, sans doute.',
    ],
  },
  contribution: {
    nice: [
      '{amount} pour {goal}. Ça fait {pct} %.',
      'Pour {goal} : {amount}. {current} sur {target}.',
      '{amount} pour {goal}. Étonnamment responsable.',
      '{amount} pour {goal}. Eh bien, voyez-vous ça.',
      '{goal} : {pct} %. Ça m’impressionne, en toute discrétion.',
      '{amount} pour {goal}. Bonne conduite, c’est noté.',
      '{goal} : {current} au total. Respectable.',
      'Encore {amount} pour {goal}. Continuez à me surprendre.',
    ],
    playful: [
      '{amount} pour {goal}. Demain vous dit merci. Aujourd’hui n’a pas tout compris.',
      '{goal} : +{amount}. Mais qui est cette personne ?',
      '{pct} % pour {goal}. Ça devient dangereusement concret.',
      '{amount} pour {goal}. Ça aurait pu finir en chaussures. Raté. On grandit.',
      '{goal} : {pct} %. Quelqu’un a lu un livre de développement personnel.',
      '{amount} pour {goal}. Le canapé est jaloux de tant d’ambition.',
      '{goal} : +{amount}. Coup de théâtre : la personne raisonnable, c’est vous.',
      '{amount} pour {goal}. Applaudissements lents. Mais sincères.',
    ],
    spicy: [
      '{amount} pour {goal}. L’objectif ne l’avait pas vu venir.',
      '{goal} : {pct} %. Prenez une photo, ça ne se reproduira peut-être pas.',
      '{amount} pour {goal}. Vos petits plaisirs déposent un préavis de grève.',
      '{amount} pour {goal}. J’avais une vanne toute prête. Gâchée par tant de sérieux.',
      '{goal} : {pct} %. Continuez, et je pars en retraite anticipée.',
      '{amount} pour {goal}. Un rare cas de retenue observé en liberté.',
      '{goal} : +{amount}. Vos achats coup de tête portent le deuil.',
      '{amount} pour {goal}. Bon. Celle-là, c’est une victoire. Pas de grosse tête.',
    ],
  },
  spend_free: {
    nice: [
      '{amount} pour {place}. Noté.',
      '{amount} pour {place}. Noté, calmement.',
      '{place} : {amount}. Bien. Très bien.',
      '{amount} pour {place}. C’est écrit. Sans commentaire. Pour l’instant.',
      '{amount} pour {place}, noté. Je suis d’humeur aimable aujourd’hui.',
      '{place}, {amount}. Soit. Pourquoi pas.',
      '{amount} pour {place}. Classé dans « ça a eu lieu ».',
      '{amount} côté {place}. D’accord, d’accord.',
    ],
    playful: [
      '{amount} pour {place} ? Vous avez régalé tout le monde ?',
      'Offrande du jour pour {place} : {amount}.',
      '{amount} pour {place}. Un choix a été fait, et j’y ai assisté.',
      '{place} : {amount}. Leur bilan trimestriel vous remercie.',
      '{amount} pour {place}. Osé. Noté.',
      '{place}, encore ? Là-bas, on doit vous avoir trouvé un surnom.',
      '{amount} pour {place}. Un besoin, ou une humeur ?',
      '{place}, {amount}. La belle vie, version un peu chère.',
    ],
    spicy: [
      '{amount} pour {place} ? Leur loyer, c’est un peu votre passe-temps.',
      '{place}, encore ? Votre carte de fidélité doit briller dans le noir.',
      '{amount} pour {place}. J’ai déjà vu ce film. La suite s’appelle « Le Ticket de caisse ».',
      '{place} : {amount}. Quelque part, un comptable a eu un frisson.',
      '{amount} pour {place}. Le ticket de caisse fait trois mètres, j’imagine.',
      '{place}, {amount}. Les habitués vous ont fait un signe de tête, non ?',
      '{amount} pour {place}. Coup de tête : 1. Plan : 0.',
      '{place}, {amount}. Merci de financer leur agrandissement.',
    ],
  },
  spend_under: {
    nice: [
      '{amount} pour {place}. Il reste {left} en {category}. On se détend.',
      '{amount} pour {place}. Encore {left}. Eh bien, dites donc.',
      'Noté. Il reste {left} pour {category}. Jolie surprise.',
      '{amount} pour {place}. Reste {left}. Je n’ai rien à dire. Bravo.',
      '{place}, {amount}. {left} de marge. D’une sagesse agaçante.',
      '{amount} pour {place}. Il reste {left}. Poursuivez, je suppose.',
      '{amount} notés. Reste {left} en {category}. Bon, vous savez y faire.',
      '{place} : {amount}. Il reste {left}. Pas de vanne aujourd’hui, c’est mérité.',
    ],
    playful: [
      '{amount} pour {place}. On frôle la sagesse. Il reste {left}.',
      '{place} : {amount}. Il reste {left} : de bons choix ont lieu. Étrange.',
      '{amount} pour {place}. Reste {left}. J’avais parié contre le plan. Perdu.',
      '{amount} pour {place}. Il reste {left} en {category}. Qui vous a appris la retenue ?',
      '{place}, {amount}. Reste {left}. Le plan se porte bien, ma stupeur aussi.',
      '{amount} notés. Il reste {left}. Sage comme une image, c’en est suspect.',
      '{amount} pour {place}. Encore {left}. Que ça ne vous monte pas à la tête.',
      '{place} : {amount}. Reste {left}. Équilibré, comme quelqu’un qui a un plan. Curieux.',
    ],
    spicy: [
      '{place}, encore. Il reste {left} en {category}. La carte de fidélité travaille dur.',
      '{amount} pour {place}. Reste {left}. Là-bas, on vous garde votre place, avouez.',
      '{amount} pour {place}. Il reste {left}. Le plan vous tolère. Pour l’instant.',
      '{place}, {amount}. Reste {left} en {category}. Ne prenez pas vos aises.',
      '{amount} pour {place}. Il reste {left}, ce qui tient du miracle.',
      '{amount} notés. Reste {left}. Je retiens ma vanne. Provisoirement.',
      '{place} : {amount}. Encore {left}. Le budget vous regarde du coin de l’œil.',
      '{amount} pour {place}. Toujours {left}. Le plan ne bronche pas.',
    ],
  },
  spend_close: {
    nice: [
      '{amount} pour {place}. Il reste {left} en {category}. Doucement.',
      '{place} : {amount}. Reste {left}. Je dis ça, je dis rien.',
      'Noté. Il reste {left} pour {category}. À doser.',
      '{amount} pour {place}. Reste {left}. Presque au bout, et bien mené jusqu’ici.',
      '{place}, {amount}. Encore {left}. Simple rappel, sans vanne.',
      '{amount} pour {place}. Il reste {left} pour {category}. Sur la pointe des pieds.',
      '{amount} notés. Il reste {left}. Tout près de la ligne.',
      '{place} : {amount}, reste {left}. Attention à la marche.',
    ],
    playful: [
      '{amount} pour {place}. Reste {left}. Le plan transpire.',
      '{amount} pour {place}. Il reste {left} en {category}. Le rationnement commence.',
      '{place} : {amount}. Il reste {left}. Une chaise pour le plan, vite.',
      '{amount} pour {place}. Encore {left}. Suspense insoutenable.',
      '{place}, {amount}. Reste {left}. Le budget répète « ça va aller » en boucle.',
      '{amount} notés. Il reste {left} pour {category}. À déguster, pas à engloutir.',
      '{amount} pour {place}. Reste {left}. Même le plan retient son souffle.',
      '{place} : {amount}. Encore {left}. Musique dramatique, s’il vous plaît.',
    ],
    spicy: [
      '{amount} pour {place}. Reste {left}. J’espère qu’il y a une stratégie derrière.',
      '{place}, encore ? Il reste {left} en {category}. Même là-bas, on s’inquiète.',
      '{amount} pour {place}. Il reste {left}. Le prochain plaisir sera gratuit, mais avec panache.',
      '{place} : {amount}. Encore {left}. Le plan hausse un sourcil.',
      '{amount} pour {place}. Reste {left}. C’est le moment du film où l’on ralentit.',
      '{amount} notés. Il reste {left} en {category}. Le budget rédige une lettre recommandée.',
      '{place}, {amount}. Reste {left}. Encore un, et on aura une petite discussion.',
      '{amount} pour {place}. Il reste {left}. Sensations fortes, édition budget.',
    ],
  },
};

export const LINES_FR: Record<Exclude<Voice, 'plain'>, LineSet> = { friend, coach, roaster };

/** Added to the pool for spending that is recognisably one of these. Only {amount}, {place}, {category}. */
export const FLAVORS_FR: Record<Exclude<Voice, 'plain'>, FlavorSet> = {
  friend: {
    coffee: {
      nice: ['{amount} pour un café. Petit, chaud, et ça les vaut.', 'Café : {amount}. Savourez chaque gorgée.', '{amount} pour {place}. Une matinée comme on les aime.'],
      playful: ['{amount} pour {place}. Votre prénom était bien écrit sur le gobelet ?', 'Pause café notée : {amount}. La journée peut officiellement commencer.', '{amount} de caféine. La science range ça dans « prendre soin de soi ».'],
      spicy: ['{amount} pour {place} ? Le gobelet était en porcelaine de Limoges ?', '{place}, encore ? Le barista lance votre commande dès que la porte s’ouvre.', '{amount} en café. À ce stade, une boisson devrait porter votre nom.'],
    },
    restaurant: {
      nice: ['{amount} pour {place}. Et quelqu’un d’autre fait la vaisselle. Normal.', 'Repas dehors : {amount}. En bonne compagnie, j’espère.', '{amount} pour {place}, noté. Bon appétit, même après coup.'],
      playful: ['{amount} pour {place}. Ça valait l’attente pour avoir une table ?', '{place} : {amount}. Le dessert était obligatoire, je suppose.', '{amount} pour {place}. Il y en a qui se sont régalés.'],
      spicy: ['{amount} pour {place} ? Vous avez commandé pour toute la table ?', '{place}, {amount}. Le chef vous remercie et vous dit à très vite.', '{amount} pour {place}. La grande vie. C’est noté.'],
    },
    delivery: {
      nice: ['{amount} en livraison. Il y a des soirs comme ça.', '{place} : {amount}. Le repas est venu à vous. Noté.', '{amount} à emporter. Aucun jugement : j’aime aussi les soirs de relâche.'],
      playful: ['{amount} pour {place}. Le canapé vous remercie.', 'Livraison notée : {amount}. Le pyjama reste invaincu.', '{amount} de livraison. La cuisine reste propre. Techniquement, une victoire.'],
      spicy: ['{amount} pour {place}. Le livreur connaît votre digicode par cœur.', '{place}, encore ? Votre frigo aimerait vous dire deux mots.', '{amount} en livraison. Rien qu’avec les frais, on s’offrait une poêle.'],
    },
    shopping: {
      nice: ['{amount} pour {place}. J’espère que c’est pile ce que vous vouliez.', 'Shopping noté : {amount}. Profitez bien de la nouveauté.', '{amount} pour {place}. C’est écrit, sans culpabilité.'],
      playful: ['{amount} pour {place}. C’était sur la liste, ou la liste vient de s’allonger ?', '{place} : {amount}. Ça fait du bien au moral, et ça compte aussi.', '{amount} pour {place}. On se fait plaisir, puis on cache le sac. Je plaisante.'],
      spicy: ['{amount} pour {place} ? Le panier avait dit « juste un truc », non ?', '{place}, encore ? Votre armoire commence à pousser les murs.', '{amount} pour {place}. C’était « pour offrir » ? À soi-même, ça compte aussi.'],
    },
    subscriptions: {
      nice: ['{amount} pour {place}. Noté avec les autres rendez-vous du mois.', 'Abonnement : {amount}. Mérite un coup d’œil de temps en temps.', '{amount} pour {place}. Noté. Profitez-en ce mois-ci.'],
      playful: ['{amount} pour {place}. Vous vous en servez encore ? Soyez honnête.', 'Encore un mois pour {place} : {amount}. Avec toute son affection.', '{amount} pour {place}. Le renouvellement qui se renouvelle tout seul.'],
      spicy: ['{amount} pour {place}. La dernière utilisation remonte à quand, déjà ?', '{place} : encore {amount}. La résiliation attendra bien un mois de plus.', '{amount} pour {place}. Ça fait beaucoup de « je m’y mets le mois prochain ».'],
    },
    entertainment: {
      nice: ['{amount} pour se détendre. Le repos compte aussi.', '{place} : {amount}. J’espère que c’était un bon moment.', '{amount} pour un bon moment. Noté.'],
      playful: ['{amount} pour {place}. Ça valait le pop-corn ?', 'Sortie notée : {amount}. Souvenirs non compris dans le prix.', '{amount} en loisirs. Vivre, au sens technique du terme.'],
      spicy: ['{amount} pour {place}. Les confiseries coûtaient plus que le billet, non ?', '{place}, {amount}. S’amuser : payant. S’ennuyer : gratuit. Vous avez tranché.', '{amount} en sorties. Le souvenir a intérêt à tenir longtemps.'],
    },
  },
  coach: {
    coffee: {
      nice: ['{amount} en café. Noté. Le carburant, c’est du carburant.', 'Café : {amount}. Petit, et noté.', '{amount} pour {place}. Noter les petites sommes, c’est le plus utile.'],
      playful: ['{amount} en café. Les petites sommes s’additionnent, et vous les comptez.', 'Café noté : {amount}. Le suivi des habitudes, au sens propre.', '{amount} pour {place}. Caféine prise, opération notée. Efficace.'],
      spicy: ['{amount} en café. Un plan fuit par les petites sommes. Celle-ci est notée.', '{place}, {amount}. Multipliez par vingt : voilà pourquoi on note.', '{amount} pour {place}. Connaître le chiffre, c’est le tenir.'],
    },
    restaurant: {
      nice: ['{amount} pour {place}. Les repas dehors ont leur place dans un vrai budget.', 'Table du jour : {amount}. Noté, sans histoire.', '{amount} pour {place}. C’est bien de l’avoir au relevé.'],
      playful: ['{amount} pour {place}. Carburant et moral. Les deux comptent.', '{place} : {amount}. Un plaisir prévu reste un plan.', '{amount} pour {place}. Noté avant même que l’addition refroidisse.'],
      spicy: ['{amount} pour {place}. Savourez, puis une fin de semaine bien tenue.', '{place}, {amount}. Un grand repas passe très bien quand le plan le prévoit.', '{amount} pour {place}. Une belle soirée, puis on retrouve la forme.'],
    },
    delivery: {
      nice: ['{amount} en livraison. Noté. Certains soirs le demandent.', '{place} : {amount}. Noté, sans jugement.', '{amount} à emporter. C’est au relevé. Mission remplie.'],
      playful: ['{amount} pour {place}. Le confort a un prix ; vous venez de l’écrire.', 'Livraison notée : {amount}. Voir clair, c’est la première répétition.', '{amount} en livraison. La prochaine fois, un œil sur la ligne des frais.'],
      spicy: ['{amount} pour {place}. Les frais s’additionnent ; les suivre, c’est gagner.', '{place}, {amount}. Le confort se paie à chaque commande. À surveiller.', '{amount} en livraison. Noté. Voilà le vrai prix d’un soir de repos.'],
    },
    shopping: {
      nice: ['{amount} pour {place}. Noté. Profitez-en.', 'Shopping : {amount}. Au relevé, là où il doit être.', '{amount} pour {place}. Noté sans chichis.'],
      playful: ['{amount} pour {place}. Achat prévu ou surprise ? Dans les deux cas, noté.', '{place} : {amount}. Les belles choses, oui. Les achats non notés, non.', '{amount} pour {place}. Sac en main, opération dans l’appli. Complet.'],
      spicy: ['{amount} pour {place}. Prévu ? Parfait. Sinon, la liste gagne la prochaine.', '{place}, {amount}. Un plan pour le shopping ? La rigueur devient facile.', '{amount} pour {place}. Noté. Pour le prochain, la nuit porte conseil.'],
    },
    subscriptions: {
      nice: ['{amount} pour {place}. Noté avec les dépenses régulières.', 'Abonnement : {amount}. À revoir une fois par saison.', '{amount} pour {place}. C’est noté.'],
      playful: ['{amount} pour {place}. Vérification rapide : toujours sa place dans l’équipe ?', 'Un mois de plus pour {place} : {amount}. Garder ou couper, mais choisir.', '{amount} pour {place}. Une dépense régulière mérite un regard régulier.'],
      spicy: ['{amount} pour {place}. Un abonnement oublié, c’est de l’argent à récupérer.', '{place} : encore {amount}. On décide, on ne se laisse pas porter.', '{amount} pour {place}. Un mois de pause : est-ce que ça vous manquerait ?'],
    },
    entertainment: {
      nice: ['{amount} en loisirs. La récupération fait partie du plan.', '{place} : {amount}. Noté. Profitez bien.', '{amount} pour {place}. L’équilibre compte.'],
      playful: ['{amount} pour {place}. Journée de récupération, version budget.', 'Loisir noté : {amount}. Un plan sans plaisir ne tient pas la distance.', '{amount} en loisirs. Mérités, et suivis.'],
      spicy: ['{amount} pour {place}. S’amuser, oui. Sans noter, un plan glisse. Noté.', '{place}, {amount}. Tant que le plaisir reste dans les lignes, il dure.', '{amount} en loisirs. Noté. Et maintenant, retour au plan.'],
    },
  },
  roaster: {
    coffee: {
      nice: ['{amount} en café. Noté. Savourez.', 'Café : {amount}. Chaud, et noté.', '{amount} pour {place}. Soit, le café, c’est sacré.'],
      playful: ['{amount} pour {place} ? Vous avez aussi offert sa tournée au barista ?', '{place}, encore ? Au moins, le barista connaît votre commande.', '{amount} pour un café. Le latte donnait droit à des parts de la société ?'],
      spicy: ['{amount} pour {place} ? Le barista a eu un pourboire et une voiture ?', '{amount} pour {place}. C’était fourni avec un plan d’épargne retraite ?', '{place}, encore ? Votre portrait devrait figurer sur les gobelets.'],
    },
    restaurant: {
      nice: ['{amount} pour {place}. Quelqu’un d’autre a cuisiné. Noté.', 'Dîner dehors : {amount}. Noté, et j’espère que c’était bon.', '{amount} pour {place}. Bonne table, bonne note.'],
      playful: ['{amount} pour {place}. La corbeille de pain comptait comme un plat ?', '{place} : {amount}. Le serveur garde de vous un souvenir ému.', '{amount} pour {place}. « Juste une entrée », c’était faux, avouez.'],
      spicy: ['{amount} pour {place} ? Vous avez remercié le chef en personne ?', '{place}, {amount}. La carte des desserts vous attendait de pied ferme.', '{amount} pour {place}. Ça fait beaucoup de « on devrait cuisiner plus ».'],
    },
    delivery: {
      nice: ['{amount} en livraison. Noté. Les soirs sans cuisine, ça arrive.', '{place} : {amount}. Le plat est arrivé, l’opération aussi.', '{amount} à emporter. Noté, sans bruit.'],
      playful: ['{amount} pour {place}. Le livreur a encore salué vos voisins.', 'Livraison : {amount}. Votre cuisine commence à se sentir de trop.', '{amount} en livraison. Les frais à eux seuls font un petit repas.'],
      spicy: ['{amount} pour {place}. L’appli connaît votre adresse, et vos faiblesses.', '{place}, encore ? Vos casseroles ont pris un congé sabbatique.', '{amount} en livraison. Frais de service, de sac, d’existence. Noté.'],
    },
    shopping: {
      nice: ['{amount} pour {place}. Noté. Profitez de la nouveauté.', 'Shopping : {amount}. Noté sans un soupir.', '{amount} pour {place}. Bien. J’espère que c’est la bonne taille.'],
      playful: ['{amount} pour {place}. Le panier disait « un seul article ». Il a menti.', '{place} : {amount}. La thérapie par le shopping : chère, et sans diplôme.', '{amount} pour {place}. Coup de cœur, ou simple ticket de caisse ?'],
      spicy: ['{amount} pour {place} ? Votre penderie demande un permis de construire.', '{place}, encore ? Le bouton « Payer » vous craint.', '{amount} pour {place}. « C’était en promo » n’est pas une catégorie de budget.'],
    },
    subscriptions: {
      nice: ['{amount} pour {place}. Noté, avec ses petits camarades mensuels.', 'Abonnement : {amount}. Noté, rien à signaler.', '{amount} pour {place}. À regarder de près un de ces jours.'],
      playful: ['{amount} pour {place}. Vous vous souvenez au moins de l’inscription ?', '{place} : {amount} de plus. Résilier ? Tout le monde sait que non.', '{amount} pour {place}. Un prélèvement plus ponctuel que les trains.'],
      spicy: ['{amount} pour {place}. Payer chaque mois un essai gratuit oublié. Classique.', '{place} : {amount}. « Le mois prochain » dure depuis un an.', '{amount} pour {place}. Le bouton « Résilier » existe. Paraît-il.'],
    },
    entertainment: {
      nice: ['{amount} de loisirs. Noté. Le repos est permis.', '{place} : {amount}. J’espère que c’était bien.', '{amount} pour se divertir. Noté.'],
      playful: ['{amount} pour {place}. Le pop-corn coûtait plus cher que le film, avouez.', 'Loisir noté : {amount}. Votre budget a adoré le spectacle, paraît-il.', '{amount} en loisirs. On ne vit qu’une fois, mais ça se facture.'],
      spicy: ['{amount} pour {place}. Regarder le plafond restait gratuit, pour info.', '{place}, {amount}. Le fou rire était compris dans le prix, au moins ?', '{amount} de sortie. Le canapé propose la même prestation gratuitement.'],
    },
  },
};

/** Appended to a flavour line when the category has a plan, so the useful number is never lost. */
export const LEFT_SUFFIXES_FR = [' Reste {left} en {category}.', ' Encore {left} disponibles.', ' Il reste {left}.'];

/** Said once when a voice is chosen, so the user hears who they picked (and which spoken voice). */
export const GREETINGS_FR: Record<Voice, string[]> = {
  plain: ['Voix neutre. Rien que les faits, désormais.', 'Entendu. Pas de commentaire, seulement les chiffres.', 'Mode discret. Je tiens les comptes, sans un mot de plus.'],
  friend: ['Bonjour, c’est moi. De votre côté, cafés compris.', 'Voix Ami. On va très bien s’en sortir, vous verrez.', 'Bonjour. Aucun jugement : de la compagnie, et un petit coup de coude de temps en temps.', 'Voix Ami activée. Racontez-moi, je tiens les comptes.'],
  coach: ['Voix Coach. Chaque opération est une répétition. C’est parti.', 'Le coaching commence. On note, on assume, on continue.', 'Voix Coach activée. Petites habitudes, grands résultats. Quand vous voulez.', 'Mode Coach. On suit, on planifie, on finit sous le plan.'],
  roaster: ['Voix Taquin. Vos cafés sont prévenus ; votre loyer n’a rien à craindre.', 'Tiens, tiens. Quelqu’un veut de la franchise. Commençons.', 'Voix Taquin activée. Je charrie les tickets de caisse, jamais les gens.', 'Mode Taquin. Dites ce que vous avez dépensé, je dirai ce que j’en pense.'],
};
