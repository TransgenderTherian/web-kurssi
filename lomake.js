const form = document.querySelector("#lomake");
const tila = document.querySelector("#tila");
const tyhjaa = document.querySelector("#tyhjaa");

const API = "https://vectorsigma.org/briefer/api/v1";
const asiakasNumero = 4;
let paivat = [];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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

function paiva(jono) {
  const [vuosi, kuukausi, paiva] = jono.split('-');
  return `${Number(paiva)}.${Number(kuukausi)}.${vuosi}`;
}

async function hae() {
    try {
        const res = await haeU();
        if (res.closed_dates !== null) {
            paivat = res.closed_dates;
        }
        if (paivat.length > 0) {
            let uudet = []
            for (let p of paivat) {
                uudet.push(paiva(p));
            }
            document.querySelector("#Paivat").textContent = `Suljetut päivät: ${uudet.join(", ")}`;
        }
    }
    catch (error) {

    }
}
hae()

const data = JSON.parse(localStorage.getItem("hakola"));
if (data) {
    for (const [avain, arvo] of Object.entries(data)) {
        form.elements[avain].value = arvo;
    }
}

const inputs = form.querySelectorAll("input, textarea");

function showError(input, message) {
    const label = form.querySelector(`#${input.id}-error`);
    label.textContent = messageFor(input);
    input.setAttribute("aria-invalid", "true");
}

function clearError(input) {
    const label = form.querySelector(`#${input.id}-error`)
    label.textContent = "";
    input.removeAttribute("aria-invalid");
}

function messageFor(input) {
    const v = input.validity;
    if (v.valueMissing) {
        return `${input.id} on pakollinen.`;
    }
    else if (v.typeMismatch) {
        return "Syötä sähköpostiosoite, esim matti@meikailainen.com.";
    }
    else if (v.patternMismatch) {
        if (input.id == "Rekisterinumero") {
            return "Syötä kelvollinen rekisterinumero."
        }
        return "Syötä kelvollinen puhelinnumero.";
    }
    else if (v.rangeUnderflow || v.rangeOverflow) {
        return "Valitse tämä tai tuleva päivä.";
    }
    return "";
}

form.noValidate = true;
form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid;
    for (const input of inputs) {
        let valid = input.validity.valid;
        if (!valid) {
            firstInvalid ??= input;
            showError(input);
        }
    }
    if (firstInvalid) {
        firstInvalid.focus();
    }
    else {
        const data = Object.fromEntries(new FormData(form));
        if (paivat.includes(data.Paiva)) {
            const kentta = document.querySelector("#Paiva");
            const kenttavirhe = document.querySelector("#Paiva-error");
            kenttavirhe.textContent = "Valitse vapaa päivä.";
            kentta.setAttribute("aria-invalid", "true");
            kentta.focus;
            return
        }
        localStorage.removeItem("hakola");
        form.reset();
        for (const input of inputs) {
            if (input.getAttribute("aria-invalid")) {
                clearError(input);
            }
        }
        console.log(data);
        tila.textContent = `Kiitos pyynnöstäsi ${data.Nimi}!`;
    }
});

form.addEventListener("input", (event) => {
    const input = event.target;
    if (input.getAttribute("aria-invalid")) {
        if (input.validity.valid) {
            clearError(input);
        }
    }
    const data = Object.fromEntries(new FormData(form));
    localStorage.setItem('hakola', JSON.stringify(data));
});

tyhjaa.addEventListener("close", (event) => {
    if (tyhjaa.returnValue === "kylla") {
        form.reset();
        for (const input of inputs) {
            if (input.getAttribute("aria-invalid")) {
                clearError(input);
            }
        }
        localStorage.removeItem("hakola");
    }
})