const form = document.querySelector("#lomake");
const tila = document.querySelector("#tila");
const tyhjaa = document.querySelector("#tyhjaa")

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
        return "Valitse today or a later date.";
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
        localStorage.removeItem("hakola");
        const data = Object.fromEntries(new FormData(form));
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