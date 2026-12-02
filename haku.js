const kaikkiPalvelut = document.querySelector("#palvelut");
const tila = document.querySelector("#tila")
const formi = document.querySelector("#formi");

const API = "https://vectorsigma.org/briefer/api/v1"
const asiakasNumero = 4

const TEST = "";

function aURL(path, params = {}) {
    const url = new URL(API + path);
    url.searchParams.set("customer", asiakasNumero);
    if (TEST) url.searchParams.set("simulate", TEST);
    for (const [name, value] of Object.entries(params)) {
        if (value != null && value !== "") {
            url.searchParams.set(name, value);
        }
    }
    return url;
}

async function haeJSON() {
    const res = await fetch(aURL("/items?customer")); 
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const error = new Error(body.error ?? `HTTP ${res.status}`);
        error.status = res.status;
        error.retryAfter = Number(res.headers.get("Retry-After")) || 3;
        throw error;
    }
    return res.json();
}

const template = document.querySelector("#palvelu-template");
function teeTuote(tuote) {
    const klooni = template.content.firstElementChild.cloneNode(true);
    klooni.querySelector("h3").textContent = tuote.name;
    if (tuote.price_from !== null) {
        klooni.querySelector(".hinta").textContent = `Hinta: ${tuote.price_from}e`;
    }
    else {
        klooni.querySelector(".hinta").textContent = "Hinta: Ota yhteyttä";
    }
    if (tuote.duration_h !== null) {
        klooni.querySelector(".kesto").textContent = `Kesto: ${tuote.duration_h} tuntia`;
    }
    else {
        klooni.querySelector(".kesto").textContent = "Kesto: Ota yhteyttä";
    }
    klooni.querySelector("p").textContent = tuote.includes.join(", ");
    return klooni;
}

async function hae() {
    try {
        const res = await haeJSON();
        for (const item of res.items) {
            console.log(item);
            const d = teeTuote(item);
            kaikkiPalvelut.appendChild(d);
        }
        const pituus = kaikkiPalvelut.querySelectorAll(".palvelu").length;
        tila.textContent = `Näytetään ${pituus}/${pituus} palvelua`;
    }
    catch (error) {
        console.error(error);
    }
}
hae();

console.log("haku");

formi.addEventListener("input", (event) => {
    const palvelut = kaikkiPalvelut.querySelectorAll(".palvelu");
    const text = event.target.value.toLowerCase();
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