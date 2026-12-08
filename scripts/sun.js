//! Le soleil qui traverse le ciel du header (le dessin du trajet est dans styles/sun.css)

// doit rester égal à --sun-duration dans styles/sun.css (en millisecondes)
const SUN_DURATION = 4000;
const SKY = document.querySelector(".sky");
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

/**
 * Lance (ou relance) la course du soleil.
 * Renvoie une promesse qui se termine quand le soleil est couché :
 *   await playSun();
 */
const playSun = () => {
  if (!SKY || REDUCED_MOTION.matches) {
    return Promise.resolve();
  }
  // pour rejouer une animation CSS : on retire la classe, on force le
  // navigateur à recalculer la page, puis on remet la classe
  SKY.classList.remove("playing");
  void SKY.offsetWidth;
  SKY.classList.add("playing");
  return new Promise((resolve) => setTimeout(resolve, SUN_DURATION));
};

// une première course à l'ouverture de chaque page
playSun();
