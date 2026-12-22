const jours = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const date = new Date(); // la semaine affichée
let nom;     // nom de la sauvegarde
let semaine; // contenu de la semaine

// Numéro de la semaine et son année
function numeroSemaine() {
  const jeudi = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  jeudi.setDate(jeudi.getDate() + 3 - ((jeudi.getDay() + 6) % 7));
  const debut = new Date(jeudi.getFullYear(), 0, 4);
  const numero = 1 + Math.round(((jeudi - debut) / 86400000 - 3 + ((debut.getDay() + 6) % 7)) / 7);
  return { numero: numero, annee: jeudi.getFullYear() };
}

function enregistrer() {
  localStorage.setItem(nom, JSON.stringify(semaine));
}

// Ouvrir la semaine affichée
function ouvrir() {
  const s = numeroSemaine();
  nom = "planner-" + s.annee + "-" + s.numero;
  semaine = JSON.parse(localStorage.getItem(nom)) || { note: "", jours: [[], [], [], [], [], [], []] };
  document.getElementById("titre").textContent = " Semaine " + s.numero + " (" + s.annee + ") ";
  document.getElementById("note").value = semaine.note;
  afficher();
}

// Barre de progression de la semaine
function progression() {
  const toutes = semaine.jours.flat();
  const faites = toutes.filter(function (a) { return a.fait; }).length;
  document.getElementById("barre").value = toutes.length ? (faites / toutes.length) * 100 : 0;
  document.getElementById("bilan").textContent = faites + " / " + toutes.length + " activités terminées";
}

// Dessiner les 7 cases
function afficher() {
  const zone = document.getElementById("cases");
  zone.innerHTML = "";
  progression();
  const lundi = new Date(date);
  lundi.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  jours.forEach(function (jour, i) {
    const d = new Date(lundi);
    d.setDate(lundi.getDate() + i);
    const carte = document.createElement("div");
    carte.className = "case";
    carte.innerHTML = "<h2>" + jour + " " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + "</h2><form><input type='text' placeholder='Activité + Entrée'></form>";

    if (d.toDateString() === new Date().toDateString()) carte.classList.add("aujourdhui");

    semaine.jours[i].forEach(function (activite, j) {
      const ligne = document.createElement("div");
      ligne.className = "activite";
      ligne.innerHTML = "<input type='checkbox'><span></span><button>×</button>";
      const coche = ligne.querySelector("input");
      coche.checked = activite.fait;
      ligne.querySelector("span").textContent = activite.texte;
      coche.onchange = function () {
        activite.fait = coche.checked;
        enregistrer();
        progression();
      };
      ligne.querySelector("button").onclick = function () {
        semaine.jours[i].splice(j, 1);
        enregistrer();
        afficher();
      };
      carte.appendChild(ligne);
    });

    carte.querySelector("form").onsubmit = function (e) {
      e.preventDefault();
      const texte = carte.querySelector("input").value.trim();
      if (texte === "") return;
      semaine.jours[i].push({ texte: texte, fait: false });
      enregistrer();
      afficher();
      zone.children[i].querySelector("input").focus();
    };
    zone.appendChild(carte);
  });
}

document.getElementById("note").oninput = function () {
  semaine.note = this.value;
  enregistrer();
};
document.getElementById("avant").onclick = function () {
  date.setDate(date.getDate() - 7);
  ouvrir();
};
document.getElementById("apres").onclick = function () {
  date.setDate(date.getDate() + 7);
  ouvrir();
};
document.getElementById("ici").onclick = function () {
  date.setTime(Date.now());
  ouvrir();
};

// Mode sombre (le choix est gardé)
const boutonSombre = document.getElementById("sombre");
function theme(actif) {
  document.body.classList.toggle("sombre", actif);
  boutonSombre.textContent = actif ? "Mode clair" : "Mode sombre";
  localStorage.setItem("theme", actif ? "sombre" : "clair");
}
boutonSombre.onclick = function () {
  theme(!document.body.classList.contains("sombre"));
};
theme(localStorage.getItem("theme") === "sombre");

// Sauvegarder toutes les semaines dans un fichier
document.getElementById("exporter").onclick = function () {
  const tout = {};
  Object.keys(localStorage).forEach(function (cle) {
    if (cle.startsWith("planner-")) tout[cle] = localStorage.getItem(cle);
  });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(tout)], { type: "application/json" }));
  lien.download = "study-planner-sauvegarde.json";
  lien.click();
};

// Restaurer depuis ce fichier
document.getElementById("importer").onchange = async function () {
  try {
    const tout = JSON.parse(await this.files[0].text());
    const valides = Object.entries(tout).filter(function (e) {
      return e[0].startsWith("planner-") && JSON.parse(e[1]).jours.length === 7;
    });
    if (valides.length === 0) throw new Error();
    if (!confirm("Remplacer les semaines présentes dans le fichier ?")) return;
    valides.forEach(function (e) { localStorage.setItem(e[0], e[1]); });
    ouvrir();
  } catch (erreur) {
    alert("Ce fichier n'est pas une sauvegarde Study Planner.");
  }
  this.value = "";
};

ouvrir();