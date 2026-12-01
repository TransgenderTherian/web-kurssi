const kaikkiPalvelut = document.querySelector("#palvelut");
const tila = document.querySelector("#tila")
const palvelut = kaikkiPalvelut.querySelectorAll(".palvelu");
const formi = document.querySelector("#formi");

tila.textContent = `Näytetään ${palvelut.length}/${palvelut.length} palvelua`;

formi.addEventListener("input", (event) => {
    const text = event.target.value.toLowerCase();
    console.log(text);
    if (text === "") {
        tila.textContent = `Näytetään ${palvelut.length}/${palvelut.length} palvelua`;
        for (const palvelu of palvelut) {
            palvelu.hidden = false;
        }
    }
    else {
        let maara = 0;
        for (const palvelu of palvelut) {
            const nimi = palvelu.querySelector("h3").textContent.toLowerCase();
            if (nimi.includes(text)) {
                maara++;
                palvelu.hidden = false;
            }
            else {
                palvelu.hidden = true;
            }
        }
        tila.textContent = `Näytetään ${maara}/${palvelut.length} palvelua`;
    }
});