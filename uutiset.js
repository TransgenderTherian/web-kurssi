const kaikkiPalvelut = document.querySelector("#palvelut");
const tila = document.querySelector("#tila");
const uutiset = document.querySelector("#news");
const temp = document.querySelector("#uutis_template");

const API = "https://vectorsigma.org/briefer/api/v1"
const asiakasNumero = 4

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const euros = new Intl.NumberFormat("en-FI", {style: "currency", currency: "EUR"});

const TEST = "";
console.log("k")

const data = JSON.parse(localStorage.getItem("uutiset"));
if (data) {
    for (const e of Object.entries(data).luetut) {
        console.log(e);
    }
}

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
            naytaTila(`Uutisia ei voitu hakea, odota ${sekunnit}s`);
            await wait(sekunnit * 1000);
        }
    }
}

let seurv = null;

async function haeJSON() {
    const res = await fetch(aURL("/news?customer", {limit: 3, cursor: seurv, lang: "fi"})); 
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const error = new Error(body.error ?? `HTTP ${res.status}`);
        error.status = res.status;
        error.retryAfter = Number(res.headers.get("Retry-After")) || 3;
        throw error;
    }
    return res.json();
}

function teeUutinen(item) {
    console.log(item);
    const uutinen = temp.content.firstElementChild.cloneNode(true);
    uutinen.setAttribute("data-id", item.id);
    uutinen.querySelector("h3").textContent = item.title;
    uutinen.querySelector(".paivanmaara").textContent = "";
    uutinen.querySelector(".teksti").textContent = item.text;
    uutinen.querySelector(".uutisNappi").addEventListener("click", () => {
        uutinen.classList.add("luettu");
    })
    return uutinen;
}

async function hae(seuraava = false) {
    naytaTila("Haetaan palveluita");
    if (!seuraava) {
        uutiset.replaceChildren()
    }
    uutiset.setAttribute("aria-busy", "true");
    try {
        const res = await haeU();
        if (res.total === 0) {
            naytaTila("Uutisia ei ole.");
        }
        else {
            for (const item of res.items) {
                const d = teeUutinen(item);
                uutiset.appendChild(d);
            }
            seurv = res.next;
        }
    }
    catch (error) {
        console.error(error);
        naytaTila("Uutisten hakemisessa tapahtui virhe.", true);
    }
    finally {
        uutiset.removeAttribute("aria-busy");
    }
}
hae();