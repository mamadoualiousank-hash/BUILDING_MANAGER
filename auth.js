// ==================================
// CONNEXION - MODE DEMONSTRATION
// ==================================

const formConnexion = document.getElementById("formConnexion");

if (formConnexion) {
    formConnexion.addEventListener("submit", function(event) {
        event.preventDefault();

        const identifiant = document.getElementById("identifiant").value.trim();
        const motDePasse = document.getElementById("motDePasse").value;
        const messageErreur = document.getElementById("messageErreur");

        const identifiantCorrect = "admin";
        const motDePasseCorrect = "Sank2026!";

        if (
            identifiant === identifiantCorrect &&
            motDePasse === motDePasseCorrect
        ) {
            sessionStorage.setItem("buildingManagerConnecte", "oui");
            window.location.href = "index.html";
        } else {
            messageErreur.textContent = "Identifiant ou mot de passe incorrect.";
        }
    });
}
