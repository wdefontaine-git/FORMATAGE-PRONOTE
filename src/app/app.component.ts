import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormGroup, FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';

import {
  correspondances,
  INSTRUCTION_TEXT,
  INSTRUCTION_A_COPIER,
} from './environments/environment.prod';
import { LoggingService } from './logging.service';

interface Structure {
  type: string;
  contenu: string | Structure[] | [Structure[], Structure[]] | null;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'], // Correction de 'styleUrl' en 'styleUrls'
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'formatage_pronote';

  formattedText: string = ''; // Variable pour stocker le texte formaté
  controlNombreQuestions: number = 0; // Compteur du nombre de questions
  controlNombreReponses: number = 0; // Compteur du nombre de réponses
  placeholderText: string = INSTRUCTION_TEXT;
  intructionsACopier: string = INSTRUCTION_A_COPIER;

  // formulaire réactif avec des champs : name, niveau, matiere, userText.
  monFormulaire = new FormGroup({
    name: new FormControl(''),
    niveau: new FormControl(''),
    matiere: new FormControl(''),
    userText: new FormControl(''),
  });

  private formChangeSubscription: Subscription | undefined; // Subscription pour suivre les changements dans le formulaire.

  constructor(private loggingService: LoggingService) {}

  // Souscrit aux modifications du formulaire pour surveiller les entrées de l'utilisateur (en particulier userText).
  ngOnInit(): void {
    this.formChangeSubscription = this.monFormulaire.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged()) // pour éviter des traitements inutiles lors de saisies rapides.
      .subscribe((values) => {
        if (values.userText !== undefined && values.userText !== null) {
          this.formattedText = this.genererContenuXML(
            this.decomposerTexte(values.userText)
          );
        }
      });
  }

  // Nettoie la subscription pour éviter les fuites mémoire.
  ngOnDestroy(): void {
    if (this.formChangeSubscription) {
      this.formChangeSubscription.unsubscribe();
    }
  }

  //La fonction decomposerTexte a pour objectif d'analyser un texte brut et de le structurer en un tableau d'objets contenant des questions et leurs réponses associées.
  private decomposerTexte(texte: string) {
    // Ajouter une ligne vide au début du texte pour éviter les problèmes avec la première ligne
    texte = '\n' + texte;

    // Diviser le texte en lignes pour traiter chaque ligne séparément
    const lignes = texte.split('\n');

    // Initialiser le tableau pour stocker les questions et réponses
    const questionsReponses: { question: string; reponses: string[] }[] = [];

    // Variables temporaires pour suivre la question et les réponses actuelles
    let questionCourante: string | null = null;
    let reponsesCourantes: string[] = [];

    // Parcourir chaque ligne pour identifier les questions et réponses
    lignes.forEach((ligne) => {
      ligne = this.retirerEtoilesEtDieses(ligne); // Nettoyer la ligne des caractères indésirables
      // Expressions régulières pour identifier les questions et les réponses
      const regexQuestion =
        /^\s*#*\s*question[\s]*[a-zA-Z0-9]*[\s]*?[.:),;}\]]\s*/i;
      const regexReponse = /^\s*-?\s*[a-zA-Z0-9]+[\s]*[.:),;}\]]/;

      if (regexQuestion.test(ligne)) {
        // Si une nouvelle question est trouvée, sauvegarder l'ancienne
        if (
          this.ajouterQuestionSiExistante(
            questionsReponses,
            questionCourante,
            reponsesCourantes
          )
        ) {
          reponsesCourantes = []; // Réinitialiser la liste des réponses
        }
        // Formater et définir la nouvelle question
        questionCourante = this.formatQuestionReponse(ligne, regexQuestion);
      } else if (regexReponse.test(ligne.trim())) {
        reponsesCourantes.push(this.formatQuestionReponse(ligne, regexReponse));
      } else if (questionCourante != null) {
        questionCourante = this.concatenerQuestion(
          questionCourante,
          this.formatQuestionReponse(ligne, regexQuestion)
        );
      }
    });

    // Sauvegarder la dernière question et ses réponses
    this.ajouterQuestionSiExistante(
      questionsReponses,
      questionCourante,
      reponsesCourantes
    );

    // Mettre à jour les compteurs pour le contrôle
    this.loggingService.log('questionsReponses ---------------->');
    this.loggingService.log(questionsReponses);
    this.controlNombreQuestions = questionsReponses.length;
    this.controlNombreReponses = questionsReponses.reduce(
      (acc, curr) => acc + curr.reponses.length,
      0
    );
    return questionsReponses;
  }

  private retirerEtoilesEtDieses(chaine: string): string {
    return chaine.replace(/(\*\*+|##+)/g, '');
  }

  // Sauvegarder une question et ses réponses dans le tableau principal si elles existent
  private ajouterQuestionSiExistante(
    questionsReponses: any[],
    questionCourante: string | null,
    reponsesCourantes: string[]
  ): boolean {
    if (questionCourante) {
      questionsReponses.push({
        question: questionCourante,
        reponses: reponsesCourantes,
      });
      return true;
    } else {
      return false;
    }
  }

  // Formater une ligne identifiée comme question ou reponse
  private formatQuestionReponse(ligne: string, regexQuestion: RegExp): string {
    return this.remplacerFormulesLatexParHTMLEtCSS(
      ligne.replace(regexQuestion, '')
    );
  }

  // Ajouter une ligne supplémentaire à une question existante
  private concatenerQuestion(questionCourante: string, ligne: string): string {
    return (questionCourante || '') + ' ' + ligne.trim();
  }

  //Remplace les commandes LaTeX de type \text{} par leur contenu brut.
  private remplacerTextLatex(chaine: string): string {
    return chaine.replace(/\\text\s*{([^}]*)}/g, '$1');
  }

  // a tester ?
  // Fonction asynchrone pour copier le texte formaté dans le presse-papiers
  async copierTexte() {
    try {
      await navigator.clipboard.writeText(this.intructionsACopier);
      // Afficher un message ou une alerte à l'utilisateur si nécessaire
    } catch (err) {
      console.error('Erreur lors de la copie du texte :', err);
      // Gérer l'erreur (par exemple, en informant l'utilisateur que la copie a échoué)
    }
  }

  //Transforme les expressions mathématiques délimitées par \(...\) en HTML.
  private remplacerFormulesLatexParHTMLEtCSS(texte: string): string {
    // Étape 1 : Remplacer \( ... \) par une span avec du style
    return texte.replace(/\\\((.*?)\\\)/g, (_, contenuLatex: string) => {
      // Étape 2 : rechercher les caractères spéciaux LaTeX dans le contenu
      const contenuModifie =
        this.rechercheCaracteresSpeciauxLatex(contenuLatex)[1];
      return `<span style="font-family:times;padding:0 .1em;font-size:1.2em;font-style:normal;">${contenuModifie}</span>`;
    });
  }

  //Analyse récursivement une chaîne contenant des structures LaTeX et génère une représentation structurée ainsi qu'une version formatée en HTML.
  private rechercheCaracteresSpeciauxLatex(
    input: string
  ): [Structure[], string] {
    const structures: Structure[] = [];
    let texteFormatté = '';
    let cursor = 0;
    this.loggingService.log('-----rechercheCaracteresSpeciauxLatex-----');
    while (cursor < input.length) {
      const currentChar = input[cursor];
      this.loggingService.log('currentChar', currentChar);
      this.loggingService.log('cursor', cursor);

      if (currentChar === '_') {
        ({ cursor, texteFormatté } = this.gestionIndiceOuExposant(
          'indice',
          input,
          cursor,
          structures,
          texteFormatté
        ));
      } else if (currentChar === '^') {
        ({ cursor, texteFormatté } = this.gestionIndiceOuExposant(
          'exposant',
          input,
          cursor,
          structures,
          texteFormatté
        ));
      } else if (currentChar === '\\') {
        ({ cursor, texteFormatté } = this.gestionContenuApresBackslash(
          input,
          cursor,
          structures,
          texteFormatté
        ));
      } else {
        ({ cursor, texteFormatté } = this.gestionTexteSimple(
          input,
          cursor,
          structures,
          texteFormatté
        ));
      }
    }

    // this.loggingService.log('structures', structures);
    // this.loggingService.log('texteFormatté', texteFormatté);
    return [structures, texteFormatté];
  }

  //Gère la structure d'un indice `_` ou d'un exposant '^' dans le texte LaTeX.
  private gestionIndiceOuExposant(
    type: 'indice' | 'exposant',
    input: string,
    cursor: number,
    structures: Structure[],
    texteFormatté: string
  ) {
    let fin: number;
    let contenu: [Structure[], string];

    // Vérifier si le contenu commence par une accolade `{`
    if (input[cursor + 1] === '{') {
      // Cas avec accolade : texte_{indice} ou texte^{exposant}
      fin = this.trouverFinAccolade(input, cursor + 2);
      contenu = this.rechercheCaracteresSpeciauxLatex(
        input.substring(cursor + 2, fin)
      );
      fin += 1;
    } else if (/[a-zA-Z0-9]/.test(input[cursor + 1])) {
      // Cas avec un caractère simple : texte_i ou texte^i
      fin = cursor + 2;
      contenu = this.rechercheCaracteresSpeciauxLatex(input[cursor + 1]);
    } else if (input[cursor + 1] === '\\') {
      // Cas avec commande : texte_\commande ou texte^\commande
      fin = this.trouverFinCommandeLatex(input, cursor + 1);
      contenu = this.rechercheCaracteresSpeciauxLatex(
        input.substring(cursor + 1, fin)
      );
    } else {
      // Si aucun cas valide n'est trouvé, ignorer
      throw new Error(`Format de ${type} invalide.`);
    }

    // Ajouter la structure détectée
    structures.push({ type, contenu: contenu[0] });

    // Formater en HTML (sub pour indice, sup pour exposant)
    const balise = type === 'indice' ? 'sub' : 'sup';
    texteFormatté += `<${balise}>${contenu[1]}</${balise}>`;

    // Retourner la position mise à jour et le texte formaté
    return { cursor: fin, texteFormatté };
  }

  //gere le contenu après un backslash, recherche d'accollades et de commandes
  private gestionContenuApresBackslash(
    input: string,
    cursor: number,
    structures: Structure[],
    texteFormatté: string
  ) {
    this.loggingService.log(
      '--------------------------gestionContenuApresBackslash---------------------------'
    );
    this.loggingService.log('input', input);
    this.loggingService.log('cursor', cursor);
    this.loggingService.log('structures', structures);
    this.loggingService.log('texteFormatté', texteFormatté);

    const espaceIndex = input.indexOf('{', cursor);
    const finCommande = this.trouverFinCommandeLatex(input, cursor);

    // Déterminer le contenu après le backslash
    const stringApresBackslash =
      espaceIndex > -1 && (espaceIndex < finCommande || finCommande === -1)
        ? input.substring(cursor + 1, espaceIndex)
        : input.substring(
            cursor + 1,
            finCommande > -1 ? finCommande : input.length
          );

    this.loggingService.log('stringApresBackslash', stringApresBackslash);
    this.loggingService.log('espaceIndex', espaceIndex);
    this.loggingService.log('finCommande', finCommande);

    // Cas : commande sans accolade
    if (
      espaceIndex === -1 ||
      espaceIndex > cursor + stringApresBackslash.length + 1
    ) {
      structures.push({ type: stringApresBackslash, contenu: null });
      texteFormatté += this.formatterCommandeSansAccolade(stringApresBackslash);
      this.loggingService.log('texteFormatté', texteFormatté);
      this.loggingService.log('structures', structures);
      return {
        cursor: cursor + stringApresBackslash.length + 1,
        texteFormatté,
      };
    }

    // Trouver la fin de la première accolade
    const finPremiereAccolade = this.trouverFinAccolade(input, espaceIndex + 1);

    // Cas : commande avec deux blocs d'accolades
    if (/^\s*{/.test(input.substring(finPremiereAccolade + 1))) {
      const debutSecondeAccolade = finPremiereAccolade + 1;
      const finSecondeAccolade = this.trouverFinAccolade(
        input,
        debutSecondeAccolade + 1
      );

      const contenu1 = this.rechercheCaracteresSpeciauxLatex(
        input.substring(espaceIndex + 1, finPremiereAccolade)
      );
      const contenu2 = this.rechercheCaracteresSpeciauxLatex(
        input.substring(debutSecondeAccolade + 1, finSecondeAccolade)
      );

      structures.push({
        type: stringApresBackslash,
        contenu: [contenu1[0], contenu2[0]],
      });
      texteFormatté += this.formatterCommandeAvecDeuxAccolades(
        stringApresBackslash,
        contenu1[1],
        contenu2[1]
      );

      this.loggingService.log('texteFormatté', texteFormatté);
      this.loggingService.log('structures', structures);
      return { cursor: finSecondeAccolade + 1, texteFormatté };
    }

    // Cas : commande avec un seul bloc d'accolades
    const contenu = this.rechercheCaracteresSpeciauxLatex(
      input.substring(espaceIndex + 1, finPremiereAccolade)
    );
    structures.push({ type: stringApresBackslash, contenu: contenu[0] });
    texteFormatté += this.formatterCommandeAvecUneAccolade(
      stringApresBackslash,
      contenu[1]
    );

    this.loggingService.log('texteFormatté', texteFormatté);
    this.loggingService.log('structures', structures);
    return { cursor: finPremiereAccolade + 1, texteFormatté };
  }

  //Recherche la fin d'une commande LaTeX à partir d'un curseur donné.
  private trouverFinCommandeLatex(input: string, cursor: number): number {
    // Vérifier que la position initiale est un backslash
    this.loggingService.log(
      '--------------------------trouverFinCommandeLatex---------------------------'
    );
    this.loggingService.log('input', input);
    this.loggingService.log('cursor', cursor);
    this.loggingService.log('input[cursor]', input[cursor]);
    if (input[cursor] !== '\\') {
      throw new Error(
        'La position du curseur ne pointe pas sur une commande LaTeX (\\ attendu).'
      );
    }

    // Extraire la partie après le backslash
    const substring = input.slice(cursor + 1);
    this.loggingService.log('substring', substring);

    // Expression régulière pour trouver le premier caractère non alphabétique
    const regexFinCommande = /[^a-zA-Z]/;
    const match = substring.slice(1).match(regexFinCommande);
    this.loggingService.log('match', match);

    // Calculer la position de la fin de la commande
    if (match) {
      this.loggingService.log(
        'cursor + 2 + match.index!',
        cursor + 2 + match.index!
      );
      return cursor + 2 + match.index!;
    } else {
      // Si aucun caractère non alphabétique trouvé, la commande s'étend jusqu'à la fin de la chaîne
      this.loggingService.log('input.length', input.length);
      return input.length;
    }
  }

  private formatterCommandeSansAccolade(stringApresBackslash: string): string {
    // Parcourir toutes les clés du dictionnaire
    for (const [key, value] of Object.entries(correspondances)) {
      // Échapper les caractères spéciaux pour les clés utilisées dans une regex
      const escapedKey = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

      // Construire une regex différente pour les caractères spéciaux
      const regex = /[\w]/.test(key)
        ? new RegExp(`\\b${escapedKey}\\b`, 'g') // Pour mots alphanumériques
        : new RegExp(escapedKey, 'g'); // Pour caractères spéciaux

      // Remplacement
      stringApresBackslash = stringApresBackslash.replace(regex, value);
    }

    // Retourner la chaîne modifiée
    return stringApresBackslash;
  }

  //Formate une commande LaTeX avec un seul argument en HTML.
  private formatterCommandeAvecUneAccolade(
    motCle: string,
    contenu: string
  ): string {
    // Gestion des commandes vec et overrightarrow
    if (motCle === 'vec' || motCle === 'overrightarrow') {
      return `
      <span style="
          all: unset !important; /* Annule tous les styles hérités */
          position: relative !important;
          display: inline-block !important;
          margin-top: .4em !important;
          width: fit-content !important; /* Limite la largeur à celle du contenu */
      ">
        <span style="
            content: '';
            display: inline-block;
            position: absolute !important;
            border: .5px solid !important;
            box-sizing: border-box !important;
            width: 100% !important; height: 0 !important;
            background-color: black !important;
            right: 0 !important; top: -0.08em !important;
        "></span>
        <span style="
            content: '';
            display: inline-block;
            position: absolute !important;
            border: 1px solid !important; border-left: 0 !important; border-bottom: 0 !important;
            width: .25em !important; height: .25em !important; right: .05em !important; top: -0.08em !important;
            box-sizing: content-box !important;
            transform-origin: right center !important; transform: rotate(45deg) !important;
        "></span>
        ${contenu}
      </span>`;
    }

    // Gestion de la commande sqrt
    if (motCle === 'sqrt') {
      return `
        <span style="
            all: unset !important;
            position: relative !important;
            display: inline-block !important;
            margin-left: .7em !important;
            padding-left: .2em !important;
            padding-right: .1em !important;
            border-top: 2px solid black !important;
        ">
          <span style="
              content: '';
              position: absolute !important;
              display: inline-block !important;
              left: -.65em !important;
              height: 56% !important;
              width: .6em !important;
              border-right: 2px solid black !important;
              border-bottom: 2.5px solid black !important;
              transform-origin: top right !important;
              transform: rotate(55deg) skew(50deg) !important;
          "></span>
          ${contenu}
        </span>`;
    }

    // Gestion des commandes mathbb
    if (motCle === 'mathbb') {
      switch (contenu) {
        case 'R':
          return '&#8477;'; // ℝ
        case 'Z':
          return '&#8484;'; // ℤ
        case 'N':
          return '&#8469;'; // ℕ
        case 'Q':
          return '&#8474;'; // ℚ
        default:
          return `\\${motCle}{${contenu}}`; // Retourne la commande originale si non reconnu
      }
    }

    // Gestion de la commande \text
    if (motCle === 'text' || motCle === 'mathrm') {
      return this.remplacerTextLatex(contenu);
    }

    return `\\${motCle}{${contenu}}`;
  }

  //Formate une commande LaTeX avec deux arguments en HTML.
  private formatterCommandeAvecDeuxAccolades(
    motCle: string,
    contenu1: string,
    contenu2: string
  ): string {
    if (motCle === 'frac') {
      return `
        <span style="display: inline-block; margin-left: .1em; margin-right: .1em; vertical-align: -64%; text-align: center;">
          <span style="display: inline-block; padding: 0 .1em;">${contenu1}</span>
          <span style="display: block; height: 0; margin: 0; border: 0; border-bottom: .1em solid; overflow: hidden;">/</span>
          <span style="display: inline-block; padding: 0 .1em; vertical-align: top;">${contenu2}</span>
        </span>`;
    }
    return `\\${motCle}{${contenu1}}{${contenu2}}`;
  }

  //Identifie le texte jusqu'au prochain caractère spécial (`_`, `^`, ou `\`) et l'ajoute directement.
  private gestionTexteSimple(
    input: string,
    cursor: number,
    structures: Structure[],
    texteFormatté: string
  ) {
    this.loggingService.log(
      '--------------------------gestionTexteSimple---------------------------'
    );
    this.loggingService.log('input', input);
    this.loggingService.log('cursor', cursor);
    this.loggingService.log('structures', structures);
    this.loggingService.log('texteFormatté', texteFormatté);
    const prochaineStructure = input.substring(cursor).search(/[_^\\]/);
    const finTexte =
      prochaineStructure !== -1 ? prochaineStructure + cursor : input.length;

    const texte = input.substring(cursor, finTexte);
    structures.push({ type: 'texte', contenu: texte });
    texteFormatté += texte;
    this.loggingService.log(
      'gestionTexteSimple, texteFormatté : ',
      texteFormatté
    );
    return { cursor: finTexte, texteFormatté };
  }

  private trouverFinAccolade(input: string, debut: number): number {
    let compte = 1;
    for (let i = debut; i < input.length; i++) {
      if (input[i] === '{') compte++;
      else if (input[i] === '}') compte--;

      if (compte === 0) return i;
    }
    return input.length; // S'il manque une accolade fermante
  }

  //Crée une structure XML à partir des questions et réponses analysées pour un formatage spécifique.
  private genererContenuXML(
    questionsEtReponses: {
      question: string;
      reponses: string[];
    }[]
  ) {
    let contenuXML = `<quiz>
    <question type="category">
    <category>
    <text><![CDATA[<infos>
    <name>${this.monFormulaire.get('name')?.value}</name>
    <answernumbering>123</answernumbering>
    <niveau>${this.monFormulaire.get('niveau')?.value}</niveau>
    <matiere>${this.monFormulaire.get('matiere')?.value}</matiere>
    </infos>]]></text>
    </category>
    </question>
    `;

    questionsEtReponses.forEach(({ question, reponses }, index) => {
      contenuXML += `
    <question type="multichoice">
      <questiontext format="html">
        <text><![CDATA[<p>${question}</p>]]></text>
      </questiontext>
      <externallink/>
      <usecase>1</usecase>
      <defaultgrade>1</defaultgrade>
      <editeur>0</editeur>
      <single>true</single>
    `;

      const indicesMelanges = this.melangerArray(
        reponses.map((_, index) => index)
      );

      indicesMelanges.forEach((indexReponse) => {
        const fraction = '100'; // Supposons que chaque première réponse est correcte
        contenuXML += `
      <answer fraction="${indexReponse === 0 ? fraction : '0'}" format="html">
        <text><![CDATA[<p>${reponses[indexReponse]}</p>]]></text>
      </answer>`;
      });

      contenuXML += `
    </question>
    `;
    });

    contenuXML += `<!-- Insérer ici les questions du quiz -->
    </quiz>
    `;

    return contenuXML;
  }

  // Mélange aléatoirement un tableau (par exemple, pour mélanger les réponses).
  private melangerArray(array: number[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]]; // Échange les éléments
    }
    return array;
  }

  //Crée un fichier XML à partir du texte formaté et déclenche son téléchargement.
  downloadQCMFile(): void {
    // Crée un nouveau Blob (Binary Large Object) qui contient le texte formaté
    const blob = new Blob([this.formattedText], { type: 'application/xml' });

    // Crée un URL pour le Blob
    const url = window.URL.createObjectURL(blob);

    // Crée un élément <a> temporaire pour déclencher le téléchargement
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'QCM.xml'; // Nomme le fichier à télécharger

    // Simule un clic sur l'élément pour déclencher le téléchargement
    anchor.click();

    // Nettoie l'URL créée pour libérer des ressources
    window.URL.revokeObjectURL(url);
  }

  effacerUserText() {
    this.monFormulaire.get('userText')?.setValue('');
  }
}
