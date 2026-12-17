const UNITS = [
  "",
  "Un",
  "Dos",
  "Tres",
  "Cuatro",
  "Cinco",
  "Seis",
  "Siete",
  "Ocho",
  "Nueve",
];

const TEENS = [
  "Diez",
  "Once",
  "Doce",
  "Trece",
  "Catorce",
  "Quince",
  "Dieciséis",
  "Diecisiete",
  "Dieciocho",
  "Diecinueve",
];

const TWENTIES = [
  "Veinte",
  "Veintiún",
  "Veintidós",
  "Veintitrés",
  "Veinticuatro",
  "Veinticinco",
  "Veintiséis",
  "Veintisiete",
  "Veintiocho",
  "Veintinueve",
];

const TENS = [
  "",
  "Diez",
  "Veinte",
  "Treinta",
  "Cuarenta",
  "Cincuenta",
  "Sesenta",
  "Setenta",
  "Ochenta",
  "Noventa",
];

const HUNDREDS = [
  "",
  "Ciento",
  "Doscientos",
  "Trescientos",
  "Cuatrocientos",
  "Quinientos",
  "Seiscientos",
  "Setecientos",
  "Ochocientos",
  "Novecientos",
];

function convertHundreds(num: number): string {
  if (num === 0) return "";
  if (num === 100) return "Cien";

  const h = Math.floor(num / 100);
  const rem = num % 100;
  const parts: string[] = [];

  if (h > 0) {
    parts.push(HUNDREDS[h]);
  }

  if (rem > 0) {
    if (rem < 10) {
      parts.push(UNITS[rem]);
    } else if (rem < 20) {
      parts.push(TEENS[rem - 10]);
    } else if (rem < 30) {
      parts.push(TWENTIES[rem - 20]);
    } else {
      const t = Math.floor(rem / 10);
      const u = rem % 10;
      if (u === 0) {
        parts.push(TENS[t]);
      } else {
        parts.push(`${TENS[t]} Y ${UNITS[u]}`);
      }
    }
  }

  return parts.join(" ");
}

function convertIntegerToSpanishWords(num: number): string {
  if (num === 0) return "Cero";

  const parts: string[] = [];

  const billions = Math.floor(num / 1_000_000_000);
  let remainder = num % 1_000_000_000;

  if (billions > 0) {
    if (billions === 1) {
      parts.push("Mil");
    } else {
      parts.push(`${convertHundreds(billions)} Mil`);
    }
    if (Math.floor(remainder / 1_000_000) === 0) {
      parts.push("Millones");
    }
  }

  const millions = Math.floor(remainder / 1_000_000);
  remainder = remainder % 1_000_000;

  if (millions > 0) {
    if (millions === 1 && billions === 0) {
      parts.push("Un Millón");
    } else {
      parts.push(`${convertHundreds(millions)} Millones`);
    }
  }

  const thousands = Math.floor(remainder / 1_000);
  const rest = remainder % 1_000;

  if (thousands > 0) {
    if (thousands === 1) {
      parts.push("Mil");
    } else {
      parts.push(`${convertHundreds(thousands)} Mil`);
    }
  }

  if (rest > 0) {
    parts.push(convertHundreds(rest));
  }

  return parts.join(" ").trim();
}

export function formatCopAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.abs(amount) : 0;
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decPart === "00" ? `$${groupedInt}` : `$${groupedInt},${decPart}`;
}

export function numberToColombianPesosWords(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.abs(amount) : 0;
  const rounded = Math.round(safe * 100);
  const integerPart = Math.floor(rounded / 100);
  const cents = rounded % 100;

  const words = convertIntegerToSpanishWords(integerPart);
  const isExactMillions = integerPart >= 1_000_000 && integerPart % 1_000_000 === 0;
  const currencyLabel =
    integerPart === 1
      ? "Peso"
      : isExactMillions
        ? "De Pesos"
        : "Pesos";

  const centsPadded = String(cents).padStart(2, "0");
  return `${words} ${currencyLabel} Con ${centsPadded}/100`;
}

export function formatPercentageDisplay(percentage: number | string | null | undefined): string | null {
  if (percentage === null || percentage === undefined) return null;
  const raw = String(percentage).trim().replace(",", ".");
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return raw;
  return Number.isInteger(num) ? String(num) : String(num);
}

export function formatSpanishDate(date: Date): string {
  const months = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];

  // Format in America/Bogota (UTC-5) consistently without depending on host locale
  const bogotaDate = new Date(date.getTime() - 5 * 60 * 60 * 1000);
  const day = bogotaDate.getUTCDate();
  const month = months[bogotaDate.getUTCMonth()] ?? "enero";
  const year = bogotaDate.getUTCFullYear();
  return `${day} de ${month} de ${year}`;
}
