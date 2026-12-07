const kaikkiPalvelut = document.querySelector("#palvelut");
const tila = document.querySelector("#tila")
const formi = document.querySelector("#formi");
const lisaa = document.querySelector("#lisaa");

const API = "https://vectorsigma.org/briefer/api/v1"
const asiakasNumero = 4

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const euros = new Intl.NumberFormat("en-FI", {style: "currency", currency: "EUR"});

const TEST = "";

formi.classList.remove("no-js");
tila.classList.remove("no-js");

formi.addEventListener("submit", (event) => {
    event.preventDefault();
});

function naytaTila(teksti, virhe = false) {
    tila.textContent = teksti;
    tila.classList.toggle("virhe", virhe);
}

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

async function haeU(url, kerrat = 3) {
    for (let kerta = 1; ; kerta++) {
        try {
            return await haeJSON(url);
        }
        catch (error) {
            if (error.status !== 429 || kerta == kerrat) {
                throw error;
            }
            const sekunnit = error.retryAfter;
            naytaTila(`Palveluita ei voitu hakea, odota ${sekunnit}s`);
            await wait(sekunnit * 1000);
        }
    }
}

let seurv = null;

async function haeJSON() {
    const res = await fetch(aURL("/items?customer", {limit: 3, cursor: seurv, lang: "fi"})); 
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
        klooni.querySelector(".hinta").textContent = `Hinta: ${euros.format(tuote.price_from)}`;
    }
    else {
        klooni.querySelector(".hinta").textContent = "Hinta: Ainakin euron";
    }
    if (tuote.duration_h !== null) {
        klooni.querySelector(".kesto").textContent = `Kesto: ${tuote.duration_h} tuntia`;
    }
    else {
        klooni.querySelector(".kesto").textContent = "Kesto: Jonkin aikaa";
    }
    klooni.querySelector("p").textContent = tuote.includes.join(", ");
    return klooni;
}

async function hae(seuraava = false) {
    naytaTila("Haetaan palveluita");
    if (!seuraava) {
        kaikkiPalvelut.replaceChildren()
    }
    kaikkiPalvelut.setAttribute("aria-busy", "true");
    try {
        const res = await haeU();
        if (res.total === 0) {
            naytaTila("Emme palvele tällä hetkellä.");
        }
        else {
            for (const item of res.items) {
                const d = teeTuote(item);
                kaikkiPalvelut.appendChild(d);
            }
            const pituus = kaikkiPalvelut.querySelectorAll(".palvelu").length;
            naytaTila(`Näytetään ${pituus}/${res.total} palvelua`);
            seurv = res.next;
            lisaa.hidden = seurv == null;
        }
    }
    catch (error) {
        console.error(error);
        naytaTila("Palveluiden hakemisessa tapahtui virhe.", true);
    }
    finally {
        kaikkiPalvelut.removeAttribute("aria-busy");
    }
}
hae();

lisaa.addEventListener("click", () => hae(true));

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