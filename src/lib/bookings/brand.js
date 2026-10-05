/** Car brand → official domain, used for Clearbit logo lookup. */
const brandDomains = {
  Audi: "audi.com",
  BMW: "bmw.com",
  Honda: "honda.com",
  Lexus: "lexus.com",
  Tesla: "tesla.com",
  Porsche: "porsche.com",
  Nissan: "nissan.com",
  "Mercedes-Benz": "mercedes-benz.com",
  Mercedes: "mercedes-benz.com",
  Subaru: "subaru.com",
  Jaguar: "jaguar.com",
  Toyota: "toyota.com",
  Ford: "ford.com",
  Infiniti: "infinitiusa.com",
};
export function brandLogo(brand) {
  const domain = brandDomains[brand] ?? `${brand.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`;
  return `https://logo.clearbit.com/${domain}`;
}
