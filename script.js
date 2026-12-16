// ==========================================
// BUILDING MANAGER
// Tableau de bord, bâtiments, occupants,
// loyers et paiements
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // OUTILS GÉNÉRAUX

    function lireDonnees(cle) {
        try {
            return JSON.parse(localStorage.getItem(cle)) || [];
        } catch (erreur) {
            return [];
        }
    }

    function enregistrerDonnees(cle, donnees) {
        localStorage.setItem(cle, JSON.stringify(donnees));
    }

    function formaterMontant(montant) {
        return Number(montant || 0).toLocaleString("fr-FR") + " GNF";
    }

    function securiser(texte) {
        return String(texte ?? "").replace(/[&<>"']/g, function (caractere) {
            const correspondances = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return correspondances[caractere];
        });
    }

    function dateAujourdhui() {
        const date = new Date();
        const annee = date.getFullYear();
        const mois = String(date.getMonth() + 1).padStart(2, "0");
        const jour = String(date.getDate()).padStart(2, "0");

        return `${annee}-${mois}-${jour}`;
    }

    // ==========================================
    // TABLEAU DE BORD
    // ==========================================

    function chargerTableauDeBord() {

        const batiments = lireDonnees("batiments");
        const occupants = lireDonnees("occupants");
        const loyers = lireDonnees("loyers");
        const equipements = lireDonnees("equipements");
        const maintenances = lireDonnees("maintenances");
        const depenses = lireDonnees("depenses");

        const montantLoyers = loyers.reduce(function (total, loyer) {
            return total + Number(loyer.montantPaye || 0);
        }, 0);

        const montantDepenses = depenses.reduce(function (total, depense) {
            return total + Number(depense.montant || 0);
        }, 0);

        const statistiques = {
            totalBatiments: batiments.length,
            totalOccupants: occupants.length,
            totalLoyers: formaterMontant(montantLoyers),
            totalMaintenance: maintenances.length,
            totalEquipements: equipements.reduce((total, equipement) => total + Number(equipement.quantite || 0), 0),
            totalDepenses: formaterMontant(montantDepenses),
            nombrePaiements: loyers.length
        };

        Object.keys(statistiques).forEach(function (id) {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = statistiques[id];
            }
        });
    }

    // ==========================================
    // GESTION DES BÂTIMENTS
    // ==========================================

    let listeBatiments = lireDonnees("batiments");

    const formulaireBatiment = document.getElementById("formBatiment");

    function actualiserStatistiquesBatiments() {

        const total = document.getElementById("nombreBatiments");

        if (!total) return;

        total.textContent = listeBatiments.length;

        document.getElementById("nombreLogements").textContent =
            listeBatiments.reduce(function (somme, batiment) {
                return somme + Number(batiment.nombreLogements || 0);
            }, 0);

        document.getElementById("nombreConstruction").textContent =
            listeBatiments.filter(b => b.statut === "En construction").length;
    }

    function afficherBatiments(recherche = "") {

        const tableau = document.getElementById("tableauBatiments");

        if (!tableau) return;

        tableau.innerHTML = "";

        const terme = recherche.toLowerCase().trim();

        const resultats = listeBatiments.filter(function (batiment) {
            return (
                batiment.nom.toLowerCase().includes(terme) ||
                batiment.adresse.toLowerCase().includes(terme) ||
                batiment.type.toLowerCase().includes(terme) ||
                batiment.statut.toLowerCase().includes(terme)
            );
        });

        document.getElementById("compteurResultats").textContent =
            resultats.length + (resultats.length > 1 ? " bâtiments" : " bâtiment");

        const message = document.getElementById("messageVide");

        if (message) {
            message.hidden = resultats.length !== 0;
            message.textContent = terme
                ? "Aucun bâtiment ne correspond à votre recherche."
                : "Aucun bâtiment enregistré pour le moment.";
        }

        resultats.forEach(function (batiment) {

            const ligne = document.createElement("tr");

            let classe = "status-active";

            if (batiment.statut === "En construction") {
                classe = "status-maintenance";
            }

            if (batiment.statut === "En rénovation") {
                classe = "status-renovation";
            }

            ligne.innerHTML = `
                <td><strong>${securiser(batiment.nom)}</strong></td>
                <td>${securiser(batiment.adresse)}</td>
                <td>${securiser(batiment.type)}</td>
                <td>${securiser(batiment.nombreEtages)}</td>
                <td>${securiser(batiment.nombreLogements)}</td>
                <td><span class="status ${classe}">${securiser(batiment.statut)}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="edit-button" data-action="modifier" data-id="${batiment.id}">Modifier</button>
                        <button class="delete-button" data-action="supprimer" data-id="${batiment.id}">Supprimer</button>
                    </div>
                </td>
            `;

            tableau.appendChild(ligne);
        });

        actualiserStatistiquesBatiments();
    }

    function reinitialiserFormulaireBatiment() {

        formulaireBatiment.reset();

        document.getElementById("batimentId").value = "";
        document.getElementById("titreFormulaire").textContent = "Ajouter un bâtiment";
        document.getElementById("boutonEnregistrer").textContent = "Enregistrer le bâtiment";
        document.getElementById("boutonAnnuler").hidden = true;
    }

    if (formulaireBatiment) {

        formulaireBatiment.addEventListener("submit", function (evenement) {

            evenement.preventDefault();

            const id = document.getElementById("batimentId").value;

            const batiment = {
                id: id || String(Date.now()),
                nom: document.getElementById("nomBatiment").value.trim(),
                adresse: document.getElementById("adresseBatiment").value.trim(),
                type: document.getElementById("typeBatiment").value,
                nombreEtages: Number(document.getElementById("nombreEtages").value),
                nombreLogements: Number(document.getElementById("nombreLogementsBatiment").value),
                statut: document.getElementById("statutBatiment").value
            };

            if (id) {

                const index = listeBatiments.findIndex(b => b.id === id);

                if (index !== -1) {
                    listeBatiments[index] = batiment;
                }

                alert("Le bâtiment a été modifié avec succès.");

            } else {

                listeBatiments.push(batiment);
                alert("Le bâtiment a été ajouté avec succès.");
            }

            enregistrerDonnees("batiments", listeBatiments);

            reinitialiserFormulaireBatiment();
            afficherBatiments();
            chargerTableauDeBord();
            remplirListeBatiments();
        });
    }

    const tableauBatiments = document.getElementById("tableauBatiments");

    if (tableauBatiments) {

        tableauBatiments.addEventListener("click", function (evenement) {

            const bouton = evenement.target.closest("button[data-action]");

            if (!bouton) return;

            const id = bouton.dataset.id;
            const batiment = listeBatiments.find(b => b.id === id);

            if (!batiment) return;

            if (bouton.dataset.action === "modifier") {

                document.getElementById("batimentId").value = batiment.id;
                document.getElementById("nomBatiment").value = batiment.nom;
                document.getElementById("adresseBatiment").value = batiment.adresse;
                document.getElementById("typeBatiment").value = batiment.type;
                document.getElementById("nombreEtages").value = batiment.nombreEtages;
                document.getElementById("nombreLogementsBatiment").value = batiment.nombreLogements;
                document.getElementById("statutBatiment").value = batiment.statut;

                document.getElementById("titreFormulaire").textContent = "Modifier le bâtiment";
                document.getElementById("boutonEnregistrer").textContent = "Enregistrer les modifications";
                document.getElementById("boutonAnnuler").hidden = false;

                formulaireBatiment.scrollIntoView({ behavior: "smooth" });
            }

            if (bouton.dataset.action === "supprimer") {

                const occupants = lireDonnees("occupants");

                if (occupants.some(o => String(o.batimentId) === String(id))) {
                    alert("Impossible de supprimer ce bâtiment : des occupants y sont associés.");
                    return;
                }

                if (confirm("Voulez-vous vraiment supprimer ce bâtiment ?")) {

                    listeBatiments = listeBatiments.filter(b => b.id !== id);

                    enregistrerDonnees("batiments", listeBatiments);

                    afficherBatiments(
                        document.getElementById("rechercheBatiment").value
                    );

                    chargerTableauDeBord();
                    remplirListeBatiments();
                }
            }
        });
    }

    const boutonAnnulerBatiment = document.getElementById("boutonAnnuler");

    if (boutonAnnulerBatiment) {
        boutonAnnulerBatiment.addEventListener("click", reinitialiserFormulaireBatiment);
    }

    const rechercheBatiment = document.getElementById("rechercheBatiment");

    if (rechercheBatiment) {
        rechercheBatiment.addEventListener("input", function () {
            afficherBatiments(this.value);
        });
    }

    // ==========================================
    // GESTION DES OCCUPANTS
    // ==========================================

    let listeOccupants = lireDonnees("occupants");

    const formulaireOccupant = document.getElementById("formOccupant");

    function remplirListeBatiments() {

        const select = document.getElementById("batimentOccupant");

        if (!select) return;

        const ancienneValeur = select.value;

        select.innerHTML = '<option value="">Sélectionner un bâtiment</option>';

        listeBatiments.forEach(function (batiment) {

            const option = document.createElement("option");

            option.value = batiment.id;
            option.textContent = batiment.nom + " — " + batiment.adresse;

            select.appendChild(option);
        });

        if (ancienneValeur && listeBatiments.some(b => b.id === ancienneValeur)) {
            select.value = ancienneValeur;
        }
    }

    function actualiserStatistiquesOccupants() {

        const total = document.getElementById("nombreOccupants");

        if (!total) return;

        total.textContent = listeOccupants.length;

        document.getElementById("occupantsActifs").textContent =
            listeOccupants.filter(o => o.statut === "Actif").length;

        document.getElementById("batimentsOccupes").textContent =
            new Set(
                listeOccupants
                    .filter(o => o.statut === "Actif")
                    .map(o => o.batimentId)
            ).size;
    }

    function afficherOccupants(recherche = "") {

        const tableau = document.getElementById("tableauOccupants");

        if (!tableau) return;

        tableau.innerHTML = "";

        const terme = recherche.toLowerCase().trim();

        const resultats = listeOccupants.filter(function (occupant) {

            const batiment = listeBatiments.find(b => b.id === occupant.batimentId);
            const nomBatiment = batiment ? batiment.nom : "Bâtiment inconnu";

            return (
                occupant.nom.toLowerCase().includes(terme) ||
                occupant.telephone.toLowerCase().includes(terme) ||
                nomBatiment.toLowerCase().includes(terme) ||
                occupant.logement.toLowerCase().includes(terme)
            );
        });

        document.getElementById("compteurOccupants").textContent =
            resultats.length + (resultats.length > 1 ? " occupants" : " occupant");

        const message = document.getElementById("messageOccupantsVide");

        message.hidden = resultats.length !== 0;
        message.textContent = terme
            ? "Aucun occupant ne correspond à votre recherche."
            : "Aucun occupant enregistré pour le moment.";

        resultats.forEach(function (occupant) {

            const batiment = listeBatiments.find(b => b.id === occupant.batimentId);
            const nomBatiment = batiment ? batiment.nom : "Bâtiment inconnu";

            const classe = occupant.statut === "Actif"
                ? "status-active"
                : "status-maintenance";

            const ligne = document.createElement("tr");

            ligne.innerHTML = `
                <td><strong>${securiser(occupant.nom)}</strong></td>
                <td>${securiser(occupant.telephone)}</td>
                <td>${securiser(nomBatiment)}</td>
                <td>${securiser(occupant.logement)}</td>
                <td>${securiser(occupant.dateEntree)}</td>
                <td><span class="status ${classe}">${securiser(occupant.statut)}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="edit-button" data-action="modifier-occupant" data-id="${occupant.id}">Modifier</button>
                        <button class="delete-button" data-action="supprimer-occupant" data-id="${occupant.id}">Supprimer</button>
                    </div>
                </td>
            `;

            tableau.appendChild(ligne);
        });

        actualiserStatistiquesOccupants();
    }

    function reinitialiserFormulaireOccupant() {

        formulaireOccupant.reset();

        document.getElementById("occupantId").value = "";
        document.getElementById("titreFormulaireOccupant").textContent = "Ajouter un occupant";
        document.getElementById("boutonOccupant").textContent = "Enregistrer l'occupant";
        document.getElementById("annulerOccupant").hidden = true;
    }

    if (formulaireOccupant) {

        remplirListeBatiments();

        formulaireOccupant.addEventListener("submit", function (evenement) {

            evenement.preventDefault();

            if (listeBatiments.length === 0) {
                alert("Vous devez d'abord enregistrer un bâtiment.");
                return;
            }

            const id = document.getElementById("occupantId").value;

            const occupant = {
                id: id || String(Date.now()),
                nom: document.getElementById("nomOccupant").value.trim(),
                telephone: document.getElementById("telephoneOccupant").value.trim(),
                email: document.getElementById("emailOccupant").value.trim(),
                batimentId: document.getElementById("batimentOccupant").value,
                logement: document.getElementById("numeroLogement").value.trim(),
                dateEntree: document.getElementById("dateEntree").value,
                statut: document.getElementById("statutOccupant").value
            };

            const batimentChoisi = listeBatiments.find(b => b.id === occupant.batimentId);

            if (occupant.statut === "Actif" && batimentChoisi) {

                const occupantsActifs = listeOccupants.filter(function (element) {
                    return element.batimentId === occupant.batimentId &&
                           element.statut === "Actif" &&
                           element.id !== id;
                }).length;

                if (!id && occupantsActifs >= Number(batimentChoisi.nombreLogements)) {
                    alert("Ce bâtiment a atteint le nombre de logements déclaré.");
                    return;
                }
            }

            if (id) {

                const index = listeOccupants.findIndex(o => o.id === id);

                if (index !== -1) {
                    listeOccupants[index] = occupant;
                }

                alert("Les informations ont été modifiées.");

            } else {

                listeOccupants.push(occupant);
                alert("L'occupant a été enregistré avec succès.");
            }

            enregistrerDonnees("occupants", listeOccupants);

            reinitialiserFormulaireOccupant();
            afficherOccupants();
            remplirListeOccupantsLoyer();
            chargerTableauDeBord();
        });
    }

    const tableauOccupants = document.getElementById("tableauOccupants");

    if (tableauOccupants) {

        tableauOccupants.addEventListener("click", function (evenement) {

            const bouton = evenement.target.closest("button[data-action]");

            if (!bouton) return;

            const id = bouton.dataset.id;
            const occupant = listeOccupants.find(o => o.id === id);

            if (!occupant) return;

            if (bouton.dataset.action === "modifier-occupant") {

                document.getElementById("occupantId").value = occupant.id;
                document.getElementById("nomOccupant").value = occupant.nom;
                document.getElementById("telephoneOccupant").value = occupant.telephone;
                document.getElementById("emailOccupant").value = occupant.email;
                document.getElementById("batimentOccupant").value = occupant.batimentId;
                document.getElementById("numeroLogement").value = occupant.logement;
                document.getElementById("dateEntree").value = occupant.dateEntree;
                document.getElementById("statutOccupant").value = occupant.statut;

                document.getElementById("titreFormulaireOccupant").textContent = "Modifier un occupant";
                document.getElementById("boutonOccupant").textContent = "Enregistrer les modifications";
                document.getElementById("annulerOccupant").hidden = false;

                formulaireOccupant.scrollIntoView({ behavior: "smooth" });
            }

            if (bouton.dataset.action === "supprimer-occupant") {

                const possedeLoyers = lireDonnees("loyers").some(
                    l => String(l.occupantId) === String(id)
                );

                if (possedeLoyers) {
                    alert("Impossible de supprimer cet occupant : son historique de loyers doit être conservé.");
                    return;
                }

                if (confirm("Voulez-vous vraiment supprimer cet occupant ?")) {

                    listeOccupants = listeOccupants.filter(o => o.id !== id);

                    enregistrerDonnees("occupants", listeOccupants);

                    afficherOccupants(
                        document.getElementById("rechercheOccupant").value
                    );

                    remplirListeOccupantsLoyer();
                    chargerTableauDeBord();
                }
            }
        });
    }

    const annulerOccupant = document.getElementById("annulerOccupant");

    if (annulerOccupant) {
        annulerOccupant.addEventListener("click", reinitialiserFormulaireOccupant);
    }

    const rechercheOccupant = document.getElementById("rechercheOccupant");

    if (rechercheOccupant) {
        rechercheOccupant.addEventListener("input", function () {
            afficherOccupants(this.value);
        });
    }
        // ==========================================
    // GESTION DES LOYERS ET PAIEMENTS
    // ==========================================

    let listeLoyers = lireDonnees("loyers");

    const formulaireLoyer = document.getElementById("formLoyer");

    function remplirListeOccupantsLoyer() {

        const select = document.getElementById("occupantLoyer");

        if (!select) return;

        const ancienneValeur = select.value;

        select.innerHTML = '<option value="">Sélectionner un occupant</option>';

        listeOccupants
            .filter(o => o.statut === "Actif")
            .forEach(function (occupant) {

                const batiment = listeBatiments.find(b => b.id === occupant.batimentId);

                const option = document.createElement("option");

                option.value = occupant.id;
                option.textContent = occupant.nom +
                    (batiment ? " — " + batiment.nom : "");

                select.appendChild(option);
            });

        if (ancienneValeur && listeOccupants.some(o => o.id === ancienneValeur && o.statut === "Actif")) {
            select.value = ancienneValeur;
        }
    }

    function obtenirStatutLoyer(loyer) {

        const du = Number(loyer.montantDu || 0);
        const paye = Number(loyer.montantPaye || 0);
        const reste = Math.max(0, du - paye);

        if (reste === 0) {
            return {
                nom: "Payé",
                classe: "status-active"
            };
        }

        if (loyer.dateEcheance < dateAujourdhui()) {
            return {
                nom: "En retard",
                classe: "status-maintenance"
            };
        }

        if (paye > 0) {
            return {
                nom: "Partiel",
                classe: "status-renovation"
            };
        }

        return {
            nom: "Impayé",
            classe: "status-maintenance"
        };
    }

    function actualiserStatistiquesLoyers() {

        const total = document.getElementById("totalEncaisse");

        if (!total) return;

        const encaisse = listeLoyers.reduce(function (somme, loyer) {
            return somme + Number(loyer.montantPaye || 0);
        }, 0);

        const restant = listeLoyers.reduce(function (somme, loyer) {
            return somme + Math.max(
                0,
                Number(loyer.montantDu || 0) - Number(loyer.montantPaye || 0)
            );
        }, 0);

        const retards = listeLoyers.filter(function (loyer) {
            return obtenirStatutLoyer(loyer).nom === "En retard";
        }).length;

        total.textContent = formaterMontant(encaisse);

        document.getElementById("totalRestant").textContent =
            formaterMontant(restant);

        document.getElementById("nombreRetards").textContent = retards;
    }

    function afficherLoyers(recherche = "") {

        const tableau = document.getElementById("tableauLoyers");

        if (!tableau) return;

        tableau.innerHTML = "";

        const terme = recherche.toLowerCase().trim();

        const resultats = listeLoyers.filter(function (loyer) {

            const occupant = listeOccupants.find(o => o.id === loyer.occupantId);

            const nomOccupant = occupant ? occupant.nom : "Occupant inconnu";

            return (
                nomOccupant.toLowerCase().includes(terme) ||
                String(loyer.periode).toLowerCase().includes(terme) ||
                obtenirStatutLoyer(loyer).nom.toLowerCase().includes(terme)
            );
        });

        document.getElementById("compteurLoyers").textContent =
            resultats.length + (resultats.length > 1 ? " loyers" : " loyer");

        const message = document.getElementById("messageLoyersVide");

        message.hidden = resultats.length !== 0;

        message.textContent = terme
            ? "Aucun loyer ne correspond à votre recherche."
            : "Aucun loyer enregistré pour le moment.";

        resultats.forEach(function (loyer) {

            const occupant = listeOccupants.find(o => o.id === loyer.occupantId);

            const nomOccupant = occupant ? occupant.nom : "Occupant inconnu";

            const reste = Math.max(
                0,
                Number(loyer.montantDu || 0) - Number(loyer.montantPaye || 0)
            );

            const statut = obtenirStatutLoyer(loyer);

            const ligne = document.createElement("tr");

            ligne.innerHTML = `
                <td><strong>${securiser(nomOccupant)}</strong></td>
                <td>${securiser(loyer.periode)}</td>
                <td>${formaterMontant(loyer.montantDu)}</td>
                <td>${formaterMontant(loyer.montantPaye)}</td>
                <td>${formaterMontant(reste)}</td>
                <td>${securiser(loyer.dateEcheance)}</td>
                <td><span class="status ${statut.classe}">${statut.nom}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="edit-button" data-action="modifier-loyer" data-id="${loyer.id}">Modifier</button>
                        <button class="delete-button" data-action="supprimer-loyer" data-id="${loyer.id}">Supprimer</button>
                    </div>
                </td>
            `;

            tableau.appendChild(ligne);
        });

        actualiserStatistiquesLoyers();
    }

    function reinitialiserFormulaireLoyer() {

        formulaireLoyer.reset();

        document.getElementById("loyerId").value = "";

        document.getElementById("titreFormulaireLoyer").textContent =
            "Enregistrer un loyer";

        document.getElementById("boutonLoyer").textContent =
            "Enregistrer le loyer";

        document.getElementById("annulerLoyer").hidden = true;
    }

    if (formulaireLoyer) {

        remplirListeOccupantsLoyer();

        formulaireLoyer.addEventListener("submit", function (evenement) {

            evenement.preventDefault();

            if (listeOccupants.filter(o => o.statut === "Actif").length === 0) {
                alert("Vous devez d'abord enregistrer un occupant actif.");
                return;
            }

            const id = document.getElementById("loyerId").value;

            const montantDu = Number(document.getElementById("montantDu").value);
            const montantPaye = Number(document.getElementById("montantPaye").value);

            if (montantDu <= 0 || montantPaye < 0 || montantPaye > montantDu) {
                alert("Vérifiez les montants : le montant payé ne peut pas dépasser le loyer dû.");
                return;
            }

            const periode = document.getElementById("periodeLoyer").value;
            const occupantId = document.getElementById("occupantLoyer").value;

            const doublon = listeLoyers.some(function (loyer) {
                return loyer.id !== id &&
                       loyer.occupantId === occupantId &&
                       loyer.periode === periode;
            });

            if (doublon) {
                alert("Un loyer a déjà été enregistré pour cet occupant et cette période.");
                return;
            }

            const loyer = {
                id: id || String(Date.now()),
                occupantId: occupantId,
                periode: periode,
                montantDu: montantDu,
                montantPaye: montantPaye,
                dateEcheance: document.getElementById("dateEcheance").value,
                datePaiement: document.getElementById("datePaiement").value,
                modePaiement: document.getElementById("modePaiement").value
            };

            if (id) {

                const index = listeLoyers.findIndex(l => l.id === id);

                if (index !== -1) {
                    listeLoyers[index] = loyer;
                }

                alert("Le loyer a été modifié avec succès.");

            } else {

                listeLoyers.push(loyer);
                alert("Le loyer a été enregistré avec succès.");
            }

            enregistrerDonnees("loyers", listeLoyers);

            reinitialiserFormulaireLoyer();
            afficherLoyers();
            chargerTableauDeBord();
        });
    }

    const tableauLoyers = document.getElementById("tableauLoyers");

    if (tableauLoyers) {

        tableauLoyers.addEventListener("click", function (evenement) {

            const bouton = evenement.target.closest("button[data-action]");

            if (!bouton) return;

            const id = bouton.dataset.id;

            const loyer = listeLoyers.find(l => l.id === id);

            if (!loyer) return;

            if (bouton.dataset.action === "modifier-loyer") {

                document.getElementById("loyerId").value = loyer.id;
                document.getElementById("occupantLoyer").value = loyer.occupantId;
                document.getElementById("periodeLoyer").value = loyer.periode;
                document.getElementById("montantDu").value = loyer.montantDu;
                document.getElementById("montantPaye").value = loyer.montantPaye;
                document.getElementById("dateEcheance").value = loyer.dateEcheance;
                document.getElementById("datePaiement").value = loyer.datePaiement || "";
                document.getElementById("modePaiement").value = loyer.modePaiement || "";

                document.getElementById("titreFormulaireLoyer").textContent =
                    "Modifier un loyer";

                document.getElementById("boutonLoyer").textContent =
                    "Enregistrer les modifications";

                document.getElementById("annulerLoyer").hidden = false;

                formulaireLoyer.scrollIntoView({ behavior: "smooth" });
            }

            if (bouton.dataset.action === "supprimer-loyer") {

                if (confirm("Voulez-vous vraiment supprimer cet enregistrement de loyer ?")) {

                    listeLoyers = listeLoyers.filter(l => l.id !== id);

                    enregistrerDonnees("loyers", listeLoyers);

                    afficherLoyers(
                        document.getElementById("rechercheLoyer").value
                    );

                    chargerTableauDeBord();

                    alert("Le loyer a été supprimé.");
                }
            }
        });
    }

    const annulerLoyer = document.getElementById("annulerLoyer");

    if (annulerLoyer) {
        annulerLoyer.addEventListener("click", reinitialiserFormulaireLoyer);
    }

    const rechercheLoyer = document.getElementById("rechercheLoyer");

    if (rechercheLoyer) {
        rechercheLoyer.addEventListener("input", function () {
            afficherLoyers(this.value);
        });
    }
        // ==========================================
    // GESTION DES ÉQUIPEMENTS
    // ==========================================

    let listeEquipements = lireDonnees("equipements");

    const formulaireEquipement = document.getElementById("formEquipement");

    function remplirListeBatimentsEquipement() {
        const select = document.getElementById("batimentEquipement");
        if (!select) return;

        const ancienneValeur = select.value;
        select.innerHTML = '<option value="">Choisir un bâtiment</option>';

        listeBatiments.forEach(function (batiment) {
            const option = document.createElement("option");
            option.value = batiment.id;
            option.textContent = batiment.nom + " — " + batiment.adresse;
            select.appendChild(option);
        });

        if (ancienneValeur && listeBatiments.some(b => b.id === ancienneValeur)) {
            select.value = ancienneValeur;
        }
    }

    function actualiserStatistiquesEquipements() {
        const total = document.getElementById("nombreEquipements");
        if (!total) return;

        const quantiteTotale = listeEquipements.reduce(
            (somme, equipement) => somme + Number(equipement.quantite || 0), 0
        );

        const bonEtat = listeEquipements
            .filter(e => e.etat === "Neuf" || e.etat === "Bon état")
            .reduce((somme, e) => somme + Number(e.quantite || 0), 0);

        const enPanne = listeEquipements
            .filter(e => e.etat === "En panne")
            .reduce((somme, e) => somme + Number(e.quantite || 0), 0);

        const horsService = listeEquipements
            .filter(e => e.etat === "Hors service")
            .reduce((somme, e) => somme + Number(e.quantite || 0), 0);

        total.textContent = quantiteTotale;
        document.getElementById("equipementsBonEtat").textContent = bonEtat;
        document.getElementById("equipementsEnPanne").textContent = enPanne;
        document.getElementById("equipementsHorsService").textContent = horsService;
    }

    function nomDuBatimentEquipement(id) {
        const batiment = listeBatiments.find(b => String(b.id) === String(id));
        return batiment ? batiment.nom : "Bâtiment inconnu";
    }

    function afficherEquipements(recherche = "") {
        const tableau = document.getElementById("tableauEquipements");
        if (!tableau) return;

        tableau.innerHTML = "";
        const terme = recherche.toLowerCase().trim();

        const resultats = listeEquipements.filter(function (equipement) {
            const nomBatiment = nomDuBatimentEquipement(equipement.batimentId);

            return (
                String(equipement.nom || "").toLowerCase().includes(terme) ||
                String(equipement.categorie || "").toLowerCase().includes(terme) ||
                nomBatiment.toLowerCase().includes(terme) ||
                String(equipement.etat || "").toLowerCase().includes(terme) ||
                String(equipement.description || "").toLowerCase().includes(terme)
            );
        });

        const compteur = document.getElementById("compteurEquipements");
        if (compteur) {
            compteur.textContent = resultats.length +
                (resultats.length > 1 ? " équipements" : " équipement");
        }

        const message = document.getElementById("messageEquipementsVide");
        if (message) {
            message.hidden = resultats.length !== 0;
            message.textContent = terme
                ? "Aucun équipement ne correspond à votre recherche."
                : "Aucun équipement enregistré pour le moment.";
        }

        resultats.forEach(function (equipement) {
            let classe = "status-active";

            if (equipement.etat === "En panne") {
                classe = "status-maintenance";
            } else if (equipement.etat === "Hors service") {
                classe = "status-renovation";
            }

            const ligne = document.createElement("tr");
            ligne.innerHTML = `
                <td><strong>${securiser(equipement.nom)}</strong></td>
                <td>${securiser(equipement.categorie)}</td>
                <td>${securiser(nomDuBatimentEquipement(equipement.batimentId))}</td>
                <td>${securiser(equipement.quantite)}</td>
                <td>${securiser(equipement.dateAchat || "Non renseignée")}</td>
                <td><span class="status ${classe}">${securiser(equipement.etat)}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="edit-button"
                            data-action="modifier-equipement"
                            data-id="${securiser(equipement.id)}">Modifier</button>
                        <button class="delete-button"
                            data-action="supprimer-equipement"
                            data-id="${securiser(equipement.id)}">Supprimer</button>
                    </div>
                </td>
            `;
            tableau.appendChild(ligne);
        });

        actualiserStatistiquesEquipements();
    }

    function reinitialiserFormulaireEquipement() {
        if (!formulaireEquipement) return;

        formulaireEquipement.reset();
        document.getElementById("equipementId").value = "";
        document.getElementById("quantiteEquipement").value = "1";
        document.getElementById("titreFormulaireEquipement").textContent =
            "Ajouter un équipement";
        document.getElementById("boutonEquipement").textContent =
            "Enregistrer l'équipement";
        document.getElementById("annulerEquipement").hidden = true;
    }

    if (formulaireEquipement) {
        remplirListeBatimentsEquipement();

        formulaireEquipement.addEventListener("submit", function (evenement) {
            evenement.preventDefault();

            if (listeBatiments.length === 0) {
                alert("Vous devez d'abord enregistrer un bâtiment.");
                return;
            }

            const id = document.getElementById("equipementId").value;
            const batimentId = document.getElementById("batimentEquipement").value;
            const quantite = Number(document.getElementById("quantiteEquipement").value);

            if (!listeBatiments.some(b => String(b.id) === String(batimentId))) {
                alert("Veuillez sélectionner un bâtiment valide.");
                return;
            }

            if (!Number.isInteger(quantite) || quantite < 1) {
                alert("La quantité doit être un nombre entier supérieur à zéro.");
                return;
            }

            const equipement = {
                id: id || String(Date.now()),
                nom: document.getElementById("nomEquipement").value.trim(),
                categorie: document.getElementById("categorieEquipement").value,
                batimentId: batimentId,
                quantite: quantite,
                dateAchat: document.getElementById("dateAchatEquipement").value,
                etat: document.getElementById("etatEquipement").value,
                description: document.getElementById("descriptionEquipement").value.trim()
            };

            if (id) {
                const index = listeEquipements.findIndex(e => e.id === id);
                if (index !== -1) {
                    listeEquipements[index] = equipement;
                }
                alert("L'équipement a été modifié avec succès.");
            } else {
                listeEquipements.push(equipement);
                alert("L'équipement a été enregistré avec succès.");
            }

            enregistrerDonnees("equipements", listeEquipements);
            reinitialiserFormulaireEquipement();
            afficherEquipements();
            chargerTableauDeBord();
        });
    }

    const tableauEquipements = document.getElementById("tableauEquipements");

    if (tableauEquipements) {
        tableauEquipements.addEventListener("click", function (evenement) {
            const bouton = evenement.target.closest("button[data-action]");
            if (!bouton) return;

            const id = bouton.dataset.id;
            const equipement = listeEquipements.find(e => e.id === id);
            if (!equipement) return;

            if (bouton.dataset.action === "modifier-equipement") {
                document.getElementById("equipementId").value = equipement.id;
                document.getElementById("nomEquipement").value = equipement.nom;
                document.getElementById("categorieEquipement").value = equipement.categorie;
                document.getElementById("batimentEquipement").value = equipement.batimentId;
                document.getElementById("quantiteEquipement").value = equipement.quantite;
                document.getElementById("dateAchatEquipement").value = equipement.dateAchat || "";
                document.getElementById("etatEquipement").value = equipement.etat;
                document.getElementById("descriptionEquipement").value =
                    equipement.description || "";

                document.getElementById("titreFormulaireEquipement").textContent =
                    "Modifier un équipement";
                document.getElementById("boutonEquipement").textContent =
                    "Enregistrer les modifications";
                document.getElementById("annulerEquipement").hidden = false;

                formulaireEquipement.scrollIntoView({ behavior: "smooth" });
            }

            if (bouton.dataset.action === "supprimer-equipement") {
                if (confirm("Voulez-vous vraiment supprimer cet équipement ?")) {
                    listeEquipements = listeEquipements.filter(e => e.id !== id);
                    enregistrerDonnees("equipements", listeEquipements);

                    const recherche = document.getElementById("rechercheEquipement");
                    afficherEquipements(recherche ? recherche.value : "");
                    chargerTableauDeBord();

                    alert("L'équipement a été supprimé.");
                }
            }
        });
    }

    const annulerEquipement = document.getElementById("annulerEquipement");
    if (annulerEquipement) {
        annulerEquipement.addEventListener("click", reinitialiserFormulaireEquipement);
    }

    const rechercheEquipement = document.getElementById("rechercheEquipement");
    if (rechercheEquipement) {
        rechercheEquipement.addEventListener("input", function () {
            afficherEquipements(this.value);
        });
    }

    // ==========================================
    // INITIALISATION
    // ==========================================

    chargerTableauDeBord();

    afficherBatiments();
    afficherOccupants();
    afficherLoyers();
    afficherEquipements();

});