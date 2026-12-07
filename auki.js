const API = "https://vectorsigma.org/briefer/api/v1"
const asiakasNumero = 4
const tila = document.querySelector("#tila")
const lista = document.querySelector("#aukioloajat");
const auki = document.querySelector("#auki");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TEST = "";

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
            naytaTila(`Aukioloaikoja ei voitu hakea, odota ${sekunnit}s`);
            await wait(sekunnit * 1000);
        }
    }
}

async function haeJSON() {
    const res = await fetch(aURL("/customer", {lang: "fi"})); 
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const error = new Error(body.error ?? `HTTP ${res.status}`);
        error.status = res.status;
        error.retryAfter = Number(res.headers.get("Retry-After")) || 3;
        throw error;
    }
    return res.json();
}

async function hae() {
    auki.hidden = true;
    naytaTila("Haetaan aukioloaikoja");
    lista.setAttribute("aria-busy", "true");
    try {
        const res = await haeU();
        lista.replaceChildren();
        if (res.hours == null || res.hours.length === 0) {
            naytaTila("Aukioloaikoja ei ole :(");
        }
        else {
            const arki = document.createElement("p");
            arki.textContent = `${res.hours[0].days}: ${res.hours[0].open}-${res.hours[0].close}`;
            const lau = document.createElement("p");
            lau.textContent = `${res.hours[1].days}: ${res.hours[1].note}`;
            const kiinni = document.createElement("p");
            kiinni.textContent = `Päivät jolloin olemme kiinni:`;
            lista.appendChild(arki);
            lista.appendChild(lau);
            lista.appendChild(document.createElement("br"))
            lista.appendChild(kiinni);
            for (const item of res.closed_dates) {
                const i = document.createElement("p");
                i.textContent = item;
                lista.appendChild(i)
            }
            naytaTila("");
            auki.hidden = false;
        }
    }
    catch (error) {
        console.error(error);
        naytaTila("Aukioloaikojen hakemisessa tapahtui virhe.", true);
    }
    finally {
        lista.removeAttribute("aria-busy");
    }
}
hae();