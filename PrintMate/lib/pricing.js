// Base rates are editable here. Amounts are KES per printed page per copy.
const rates = {
  bw: { A4: 5, A3: 15, A5: 4 },
  colour: { A4: 20, A3: 50, A5: 15 }
};
const finishingRates = { none: 0, stapling: 20, spiral: 100, lamination: 80 };
function quote(o) {
  const rate = rates[o.printType]?.[o.paperSize];
  if (!rate) throw new Error("Invalid print or paper option");
  const pages = Number(o.pages), copies = Number(o.copies);
  if (!Number.isInteger(pages) || pages < 1 || pages > 1000 || !Number.isInteger(copies) || copies < 1 || copies > 1000) throw new Error("Invalid page or copy count");
  if (!Object.hasOwn(finishingRates, o.finishing)) throw new Error("Invalid finishing option");
  const print = rate * pages * copies * (o.sides === "double" ? 0.85 : 1);
  const finishing = finishingRates[o.finishing] * copies;
  const delivery = o.fulfilment === "delivery" ? 250 : 0;
  const subtotal = Math.round(print + finishing);
  return { subtotal, delivery, total: subtotal + delivery };
}
module.exports = { quote };