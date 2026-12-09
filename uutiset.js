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

let luetut = {luetut: []};
const data = JSON.parse(localStorage.getItem("luetut"));
if (data) {
    for (id of data.luetut) {
        luetut.luetut.push(id);
    }
    console.log(luetut);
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

function paiva(jono) {
  const [vuosi, kuukausi, paiva] = jono.split('-');
  return `${Number(paiva)}.${Number(kuukausi)}.${vuosi}`;
}

function teeUutinen(item) {
    const uutinen = temp.content.firstElementChild.cloneNode(true);
    uutinen.setAttribute("data-id", item.id);
    uutinen.querySelector("h4").textContent = item.title;
    uutinen.querySelector(".paivanmaara").textContent = paiva(item.date);
    uutinen.querySelector(".teksti").textContent = item.text;
    if (luetut.luetut.includes(item.id)) {
        uutinen.setAttribute("data-read", "true");
    }
    uutinen.querySelector(".uutisNappi").addEventListener("click", () => {
        uutinen.setAttribute("data-read", "true");
        luetut.luetut.push(item.id)
        localStorage.setItem("luetut", JSON.stringify(luetut))
    })
    return uutinen;
}

async function hae(seuraava = false) {
    naytaTila("Haetaan uutisia");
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
            tila.hidden = true;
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