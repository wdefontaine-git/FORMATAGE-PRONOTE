export const correspondances: { [key: string]: string } = {
  // espaces
  ';': '&emsp;', //TOUJOURS le premier à être testé
  ',': '&thinsp;',
  ':': '&ensp;',
  quad: '&emsp;',
  qquad: '&emsp;&emsp;',
  space: '&nbsp;',
  hspace: '&ensp;',
  vspace: '&ensp;',

  // lettres grecques minuscules
  alpha: '&alpha;',
  beta: '&beta;',
  gamma: '&gamma;',
  delta: '&delta;',
  epsilon: '&epsilon;',
  zeta: '&zeta;',
  eta: '&eta;',
  theta: '&theta;',
  iota: '&iota;',
  kappa: '&kappa;',
  lambda: '&lambda;',
  mu: '&mu;',
  nu: '&nu;',
  xi: '&xi;',
  pi: '&pi;',
  rho: '&rho;',
  sigma: '&sigma;',
  tau: '&tau;',
  upsilon: '&upsilon;',
  phi: '&phi;',
  chi: '&chi;',
  psi: '&psi;',
  omega: '&omega;',

  // lettres grecques majuscules
  Gamma: '&Gamma;',
  Delta: '&Delta;',
  Theta: '&Theta;',
  Lambda: '&Lambda;',
  Xi: '&Xi;',
  Pi: '&Pi;',
  Sigma: '&Sigma;',
  Upsilon: '&Upsilon;',
  Phi: '&Phi;',
  Psi: '&Psi;',
  Omega: '&Omega;',

  // variantes des lettres grecques
  varphi: '&#981;',
  vartheta: '&#977;',
  varsigma: '&#962;',
  varpi: '&#982;',
  varrho: '&#1009;',
  varepsilon: '&#1013;',

  // opérateurs mathématiques
  times: '&times;',
  infty: '&infin;',
  forall: '&forall;',
  exists: '&exist;',
  partial: '&part;',
  emptyset: '&empty;',
  perp: '&perp;',
  int: '&int;',
  nabla: '&nabla;',
  sqrt: '&radic;',
  sum: '&sum;',
  prod: '&prod;',
  approx: '&asymp;',
  sim: '&sim;',
  equiv: '&equiv;',
  geq: '&ge;',
  leq: '&le;',
  subset: '&sub;',
  supset: '&sup;',
  subseteq: '&sube;',
  supseteq: '&supe;',
  notin: '&notin;',
  cup: '&cup;',
  cap: '&cap;',
  union: '&cup;',
  intersect: '&cap;',
  setminus: '&#8726;',
  cdot: '&middot;',
  neq: '&ne;',
  div: '&divide;',
  circ: '&#8728;',
  to: '&rarr;',
  implies: '&#8658;',
  iff: '&#8660;',
  dagger: '&dagger;',
  ddagger: '&#8225;',

  // accents
  hat: '^',
  bar: '&#773;',
  overline: '&#773;',
  tilde: '&#8764;',
  dot: '&#729;',
  ddot: '&#776;',
  vec: '&#8594;',

  // délimiteurs
  left: '',
  right: '',
  lbrace: '{',
  rbrace: '}',
  lparen: '(',
  rparen: ')',
  lbrack: '[',
  rbrack: ']',
  langle: '&#9001;',
  rangle: '&#9002;',

  // divers
  ldots: '&#8230;',
  cdots: '&#8943;',
  vdots: '&#8942;',
  ddots: '&#8945;',
  prime: '&prime;',
  dprime: '&Prime;',
};

export const INSTRUCTION_TEXT = String.raw`Collez votre texte ici...
  - Dans le script de ChatGPT, utilisez l'outil 'Copier' (icône en bas de la réponse) pour copier le texte.
  - Cet outil gère partiellement les formules mathématiques générées par ChatGPT(LaTeX) : fractions, exposants, indices, caractères grecs, vecteurs, racine carrée
  - Vérifiez que ChatGPT a bien mis la bonne réponse en première position, (l'ordre des réponses est ensuite mélangé automatiquement par mon outil)
  - Vérifiez que la ligne contenant le mot-clé 'question' inclut bien le caractère ':'
  
  Exemples : 
  #### Question 1 :

  Quelle est la notation scientifique de \( 0,00045 \) ?  
  a) \( 4,5 \times 10^{-4} \)  
  b) \( 4,5 \times 10^{-5} \)  
  c) \( 45 \times 10^{-6} \)  
  d) \( 4,5 \times 10^{-3} \)

  ### **Question 5** : Comment calcule-t-on la résistance si l'intensité est de \(5,0 \times 10^{-2}\) A et la tension aux bornes est de 3,5 V ?

  1) \(R = \frac{U}{I}\), soit \(70 \, \Omega\).  
  2) \(R = \frac{I}{U}\), soit \(0,07 \, \Omega\).  
  3) \(R = U \times I\), soit \(0,175 \, \Omega\).  
  4) \(R = U - I\), soit \(3,45 \, \Omega\).

  `;

export const INSTRUCTION_A_COPIER = String.raw`Lors de la création d'un QCM, merci de suivre scrupuleusement les instructions ci-dessous :

Thème du QCM : ........................................ (Remplacez les points par le thème spécifié par l'utilisateur).

Rédaction des questions et réponses :

- Utilisation de LaTeX et HTML :
  - Pour représenter les lettres grecques, les fractions, les racines, les exposants, les indices et les vecteurs utilise le LaTeX. Par exemple, \alpha pour α et \frac{numérateur}{dénominateur} pour une fraction.
  
- Notation des nombres :
  - Respecte la notation française pour les nombres : évite les séparateurs pour les milliers et remplace le point par une virgule pour les décimales.

- Unités de mesure :
  - Remplace les unités comme m/s par m.s^{-1} et km/h par km.h^{-1}. Applique cette règle à toutes les unités avec un slash ("/").

Structure du QCM :

- Questions :
  - Chaque question doit commencer par "Question", suivi du numéro de la question et de " : "

- Réponses :
  - Propose quatre réponses différentes pour chaque question.
  - Chaque réponse doit commencer par une lettre minuscule suivie de ")".
  - Place la bonne réponse en première position pour chaque question. Il doit y avoir une seule bonne réponse par question.

Exemple de structure pour une question :

Question 1 : Quelle est la valeur de pi ?
a) 3,14
b) 3
c) 4
d) 2,71

Merci de respecter ces consignes pour assurer la clarté et la précision du QCM créé.
  `;
