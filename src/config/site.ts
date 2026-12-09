import { metaPixelId } from "@/lib/meta/public";

/**
 * Brand, contact, navigation, tracking, and proof placeholders.
 * TODO: Replace every placeholder before launch. Do not invent these details in components.
 */

export const site = {
  name: "MOGT",
  logoSrc: "/logo.png",
  logoOnDarkSrc: "/logo-on-dark.png",
  logoAlt: "MOGT. Ministry of Good Tech",
  tagline: "Websites. Advertising. Better business.",
  url: "",
  contact: {
    email: "ministryofgoodtech@gmail.com",
    whatsapp: "+91 91373 23029",
    whatsappHref: "https://wa.me/919137323029",
    phone: "+91 91373 23029",
    phoneHref: "tel:+919137323029",
    whatsappChatMessage:
      "Hi MOGT, I came across your website. I'm interested in your services and wanted to ask a few questions.",
    location: ["Kalbadevi, Mumbai – 400002", "Maharashtra, India"],
  },
  cta: {
    label: "Get My Free Growth Plan",
    href: "/#get-plan",
    support: "Free custom plan. No upfront commitment.",
  },
  legal: {
    privacyHref: "/privacy",
    privacyLabel: "Privacy Policy",
    termsHref: "/terms",
    termsLabel: "Terms & Conditions",
  },
  tracking: {
    metaPixelId: metaPixelId(),
    /** TODO: Add the real Google Analytics measurement ID. Do not use a placeholder ID. */
    googleAnalyticsId: null as string | null,
  },
  seo: {
    title: "Website Development, Google Ads & Meta Ads",
    description:
      "We build conversion-focused websites and manage Google & Meta Ads to help businesses generate more qualified enquiries. Get your free custom growth plan.",
  },
} as const;

export type ClientLogo = {
  name: string;
  src: string;
};

export type ProofMetric = {
  value: string;
  label: string;
  note: string;
};

export type Endorsement = {
  quote: string;
  name: string;
  business: string;
};

export type Project = {
  id: string;
  name: string;
  industry: string;
  service: string;
  description: string;
  url: string;
  result: string;
  imageSrc: string;
  imageAlt: string;
};

/** Verified logos only. Leave empty until real assets are supplied. */
export const clientLogos: ClientLogo[] = [];

/** Verified metrics only. Do not add estimated or invented figures. */
export const proofMetrics: ProofMetric[] = [];

/** Verified endorsements only. Do not add fictional quotes. */
export const endorsements: Endorsement[] = [];

export const projects: Project[] = [
  {
    id: "splitero",
    name: "Splitero",
    industry: "Home equity",
    service: "Website",
    description: "Home equity investment. Access cash from your home, with no additional monthly payments.",
    url: "https://www.splitero.com/",
    result: "",
    imageSrc: "/work/splitero.jpg",
    imageAlt: "Splitero homepage",
  },
  {
    id: "hyphen",
    name: "Hyphen",
    industry: "Foodservice",
    service: "Website",
    description: "Automated meal production for restaurant kitchens.",
    url: "https://usehyphen.com/",
    result: "",
    imageSrc: "/work/hyphen.jpg",
    imageAlt: "Hyphen homepage",
  },
  {
    id: "tentree",
    name: "Tentree",
    industry: "Apparel",
    service: "Website",
    description: "Sustainable clothing. Every item plants 10 trees.",
    url: "https://www.tentree.com/",
    result: "",
    imageSrc: "/work/tentree.jpg",
    imageAlt: "Tentree homepage",
  },
  {
    id: "atlasdore",
    name: "Atlasdore",
    industry: "Travel",
    service: "Website",
    description: "Understated travel, engineered properly.",
    url: "https://atlasdore.com/",
    result: "",
    imageSrc: "/work/atlasdore.jpg",
    imageAlt: "Atlasdore homepage",
  },
  {
    id: "leafway",
    name: "LeafWay",
    industry: "Software",
    service: "Website",
    description: "Engineering web apps, platforms, and AI systems.",
    url: "https://leafway.tech/",
    result: "",
    imageSrc: "/work/leafway.jpg",
    imageAlt: "LeafWay homepage",
  },
  {
    id: "infytion",
    name: "Infytion",
    industry: "Platforms",
    service: "Website",
    description: "Architecture-first engineering for platforms, edge APIs, and AI systems.",
    url: "https://infytion.com/",
    result: "",
    imageSrc: "/work/infytion.jpg",
    imageAlt: "Infytion homepage",
  },
];
