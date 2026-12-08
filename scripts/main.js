/** REGEX (pour plus tard : formats DMS, DMM et géohash) :
 * /[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)/g;
 * /[0-9]+?°?\s?[-+]?[0-9]+\.[0-9]+'?[a-zA-Z]?|[0-9]+°[0-9]+'[0-9]+["|'']\s?[a-zA-Z]+/g;
 * ? coordonnées du pic Everest : 27°59'18''N 86°55'31''E
 */
//! récupération des éléments HTML
//? formulaire et inputs (format DD) :
const DD_FORM = document.getElementById("formDD");
const LATITUDE = document.getElementById("latitude");
const LONGITUDE = document.getElementById("longitude");
const INDATE = document.getElementById("indate");
const FORM_ERROR_P = document.getElementById("formerror");
//? divs :
const ANIMATION_DIV = document.getElementById("animationdiv");
const RESULT_DIV = document.getElementById("resultdiv");
const RES_SUNRISE_DIV = document.getElementById("infosunrisediv");
const RES_SUNSET_DIV = document.getElementById("infosunsetdiv");
const RES_DAY_DIV = document.getElementById("infojourdiv");
const NEW_SEARCH_BTN = document.getElementById("newsearch");

ANIMATION_DIV.style.display = "none";
RESULT_DIV.style.display = "none";

//! la date du jour comme valeur par défaut de <input type="date"> (format AAAA-MM-JJ)
const TODAY = new Date();
const pad = (n) => String(n).padStart(2, "0");
INDATE.value = `${TODAY.getFullYear()}-${pad(TODAY.getMonth() + 1)}-${pad(
  TODAY.getDate()
)}`;

//! petites fonctions de mise en forme
/**
 * "5:11:05 AM" → "05:11" et "7:01:12 PM" → "19:01"
 * (l'API répond en format 12 h américain)
 */
const toHour24 = (time) => {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i.exec(time ?? "");
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = match[2];
  const ampm = (match[3] ?? "").toUpperCase();
  if (ampm === "PM" && hours < 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  return `${pad(hours)}:${minutes}`;
};
/** "13:52:13" → "13 h 52" */
const toDuration = (length) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(length ?? "");
  return match ? `${Number(match[1])} h ${match[2]}` : null;
};
const createP = (text) => {
  const p = document.createElement("p");
  p.innerText = text;
  return p;
};
const createImg = (src, alt) => {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  return img;
};

//! vérification des coordonnées
const checkForm = () => {
  const lat = Number(LATITUDE.value);
  const lng = Number(LONGITUDE.value);
  if (!LATITUDE.checkValidity() || lat < -90 || lat > 90) {
    return "La latitude doit être un nombre entre -90 et 90 (ex. : 50.8503).";
  }
  if (!LONGITUDE.checkValidity() || lng < -180 || lng > 180) {
    return "La longitude doit être un nombre entre -180 et 180 (ex. : 4.3517).";
  }
  if (!INDATE.value) {
    return "Choisis une date.";
  }
  return null;
};

//! affichage des informations
const showResults = (results) => {
  const sunrise = toHour24(results.sunrise);
  const sunset = toHour24(results.sunset);
  const firstLight = toHour24(results.first_light);
  const lastLight = toHour24(results.last_light);
  const dayLength = toDuration(results.day_length);

  RES_SUNRISE_DIV.append(
    createImg("./images/sunrise.png", "image d'un soleil qui se lève"),
    createP(
      sunrise ? `lever du soleil : ${sunrise}` : "pas de lever du soleil ce jour-là"
    )
  );
  if (firstLight) RES_SUNRISE_DIV.append(createP(`début de l'aube : ${firstLight}`));

  RES_SUNSET_DIV.append(
    createImg("./images/sunset.png", "image d'un soleil qui se couche"),
    createP(
      sunset ? `coucher du soleil : ${sunset}` : "pas de coucher du soleil ce jour-là"
    )
  );
  if (lastLight) RES_SUNSET_DIV.append(createP(`fin du crépuscule : ${lastLight}`));

  if (dayLength) RES_DAY_DIV.append(createP(`durée du jour : ${dayLength}`));
  if (results.timezone) {
    RES_DAY_DIV.append(createP(`heures locales (fuseau ${results.timezone})`));
  }
};

const clearResults = () => {
  RES_SUNRISE_DIV.replaceChildren();
  RES_SUNSET_DIV.replaceChildren();
  RES_DAY_DIV.replaceChildren();
};

//! format DD : recherche
DD_FORM.addEventListener("submit", async (event) => {
  // sans ça, le formulaire recharge la page
  event.preventDefault();

  const error = checkForm();
  FORM_ERROR_P.innerText = error ?? "";
  if (error) return;

  DD_FORM.style.display = "none";
  ANIMATION_DIV.style.display = "flex";
  clearResults();
  // on remonte en haut de la page pour voir le soleil passer
  window.scrollTo({ top: 0, behavior: "smooth" });

  // la requête et la course du soleil se font en même temps,
  // et on attend que les deux soient finies
  const request = axios
    .get("https://api.sunrisesunset.io/json", {
      // ! pas de "-" devant la longitude, sinon l'est devient l'ouest
      // pas de timezone : l'API répond dans le fuseau horaire du lieu
      params: { lat: LATITUDE.value, lng: LONGITUDE.value, date: INDATE.value },
    })
    .then((res) => res.data)
    .catch(() => null);
  const [data] = await Promise.all([request, playSun()]);

  if (data && data.status === "OK") {
    showResults(data.results);
  } else {
    RES_DAY_DIV.append(createP("Il semblerait qu'il y ait eu un problème..."));
  }
  ANIMATION_DIV.style.display = "none";
  RESULT_DIV.style.display = "flex";
});

//! nouvelle recherche : on revient au formulaire
NEW_SEARCH_BTN.addEventListener("click", () => {
  clearResults();
  RESULT_DIV.style.display = "none";
  DD_FORM.style.display = "flex";
});
