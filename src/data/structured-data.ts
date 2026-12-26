import { companyProgramme } from "./company";
import { cohorts, siteConfig } from "./site-config";

// Only facts already shown on the page. Do not add ratings, reviews, clients,
// results or opening hours unless they are real and published on the site.
export const structuredData = {
  "@context": "https://schema.org",
  "@type": ["LocalBusiness", "EducationalOrganization"],
  "@id": `${siteConfig.url}#academy`,
  name: siteConfig.name,
  url: siteConfig.url,
  description: siteConfig.social.description,
  parentOrganization: {
    "@type": "Organization",
    name: siteConfig.parent,
    url: siteConfig.parentUrl,
  },
  telephone: `+${siteConfig.whatsapp}`,
  address: {
    "@type": "PostalAddress",
    streetAddress: siteConfig.shortLocation,
    addressLocality: siteConfig.addressLocality,
    addressCountry: siteConfig.addressCountry,
    postalCode: siteConfig.postalCode,
  },
  makesOffer: [
    ...cohorts.map((cohort) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: cohort.name,
        description: cohort.description,
        audience: { "@type": "Audience", audienceType: cohort.audience },
      },
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: cohort.monthlyFee,
        priceCurrency: "INR",
        unitText: "month",
      },
    })),
    {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: companyProgramme.name,
        description: companyProgramme.description,
        audience: {
          "@type": "Audience",
          audienceType: companyProgramme.audience,
        },
      },
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        minPrice: companyProgramme.priceFrom,
        priceCurrency: "INR",
        unitText: "half day",
      },
    },
  ],
};
