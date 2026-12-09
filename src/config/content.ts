export const hero = {
  eyebrow: "Websites • Ads • Growth",
  headline: "We Build Your Website. We Run Your Ads. You Get Customers.",
  supporting:
    "High-converting websites and Google & Meta Ads to bring you more qualified enquiries.",
  highlights: [
    "Mobile-first websites",
    "Google & Meta Ads managed for you",
    "Selected websites live in as little as 48 hours",
  ],
  visual: [
    { id: "ads", label: "Google & Meta Ads" },
    { id: "website", label: "Website" },
    { id: "enquiries", label: "Customer enquiries" },
  ],
} as const;

export const results = {
  eyebrow: "Real Results",
  headline: "Less talk. More proof.",
  supporting: "A few examples of what happens when the website and ads work together.",
  featured: {
    kicker: "Featured case study",
    channel: "Google Ads",
    name: "Electronics Repair Business",
    stats: [
      { value: "678.94", label: "Reported conversions" },
      { value: "11.86%", label: "Conversion rate" },
      { value: "₹3.28L", label: "Ad spend" },
    ],
    image: {
      src: "/google-ads-case-study.webp",
      width: 1024,
      height: 236,
      alt: "Google Ads report showing 678.94 reported conversions, an 11.86% conversion rate, and a cost of ₹328K. The chart runs from August 2025 to October 2026.",
    },
    note: "Google Ads campaigns focused on driving trackable conversions for an electronics repair business.",
  },
  studies: [
    {
      channel: "Meta Ads",
      name: "Health & Wellness",
      stats: [
        { value: "145", label: "Website purchases" },
        { value: "7.40x", label: "Purchase ROAS" },
      ],
    },
    {
      channel: "Meta Ads",
      name: "Interior Design Business",
      stats: [
        { value: "34", label: "Form leads" },
        { value: "₹311.27", label: "Cost per lead" },
      ],
    },
  ],
  confidentiality:
    "Client identities withheld for confidentiality. Results reflect reported advertising platform data.",
} as const;

export const growthPlan = {
  eyebrow: "Your Free Growth Plan",
  lines: ["Let's build a", "plan for your", "business."],
  supporting:
    "Tell us about your business. We'll recommend the right website, Google and Meta Ads strategy, a suggested budget and next steps.",
  note: "Takes about 60 seconds · Free plan on WhatsApp · No commitment",
} as const;

export const problem = {
  eyebrow: "SOUND FAMILIAR?",
  headline: "Your Business Deserves Better Than Waiting for Referrals.",
  supporting:
    "You might be great at what you do. But if people can't find you, trust you, or contact you easily, you're losing opportunities before the first conversation.",
  items: [
    {
      number: "01",
      title: "Depending on Word of Mouth",
      body: "Some months are busy. Others are quiet. Your next customer shouldn't depend entirely on someone recommending you.",
    },
    {
      number: "02",
      title: "A Website That Doesn't Convert",
      body: "People visit your website, but don't enquire. Poor design, confusing messaging, and weak calls to action turn potential customers away.",
    },
    {
      number: "03",
      title: "Spending on Ads Without Clarity",
      body: "You're getting clicks and views, but can't clearly tell how many genuine enquiries your advertising generates.",
    },
  ],
} as const;

export const solution = {
  eyebrow: "THE GROWTH SYSTEM",
  headline: "One Team. One Connected Growth System.",
  supporting:
    "Instead of managing different vendors for your website and advertising, get one team working towards the same goal: generating better business enquiries.",
  items: [
    {
      number: "01",
      title: "A Website Built to Convert",
      points: [
        "Modern responsive design",
        "Clear messaging",
        "Fast loading",
        "Lead capture",
        "Analytics and tracking",
      ],
    },
    {
      number: "02",
      title: "Meta Ads That Reach the Right People",
      points: [
        "Campaign strategy",
        "Target audience research",
        "Creative development",
        "Ad copywriting",
        "Campaign management",
      ],
    },
    {
      number: "03",
      title: "Enquiries You Can Track",
      points: [
        "WhatsApp and form enquiries",
        "Conversion tracking",
        "Campaign reporting",
        "Testing and optimisation",
        "Continuous improvement",
      ],
    },
  ],
  flow: ["Attract", "Convert", "Optimise"],
} as const;

export const work = {
  eyebrow: "SELECTED WORK",
  headline: "Work That Speaks Before We Do.",
  supporting:
    "Good marketing starts with work that looks credible, communicates clearly, and gives people a reason to take action.",
  imageEmpty: "Project image placeholder",
  industryEmpty: "Industry — to be added",
  serviceEmpty: "Service — to be added",
  urlEmpty: "Project URL — to be added",
  resultEmpty: "Verified result — to be added",
  serviceLabel: "Service",
  resultLabel: "Verified result",
} as const;

export const process = {
  eyebrow: "HOW IT WORKS",
  headline: "From Your First Enquiry to Your First Campaign.",
  steps: [
    {
      number: "01",
      title: "Tell Us About Your Business",
      body: "Fill out a short form so we can understand your business, your goals, and what you need.",
    },
    {
      number: "02",
      title: "Get Your Custom Growth Plan",
      body: "We'll discuss your requirements on WhatsApp and recommend the website, advertising approach, budget, and scope that make sense for you.",
    },
    {
      number: "03",
      title: "We Build and Launch",
      body: "Once the scope, content, and approvals are ready, we build your website and prepare your advertising system. Eligible websites can launch in as little as 48 hours.",
    },
    {
      number: "04",
      title: "We Run, Measure, and Improve",
      body: "We manage your Meta campaigns, track enquiries, and continuously optimise performance.",
    },
  ],
} as const;

export const faq = {
  eyebrow: "FAQs",
  lines: ["Good questions.", "Straight answers."],
  items: [
    {
      id: "free-plan",
      question: "Is the free growth plan really free?",
      answer:
        "Yes. We'll review your business requirements and recommend a suitable website and advertising approach, along with an estimated budget and quote. There's no payment or obligation required to receive your plan.",
    },
    {
      id: "cost",
      question: "How much does a website and advertising cost?",
      answer:
        "It depends on your requirements. Website pricing varies by complexity, while advertising management depends on the platforms and scope of work. Your advertising spend is separate from our fees. We'll explain the costs in your custom plan.",
    },
    {
      id: "channels",
      question: "Do I need both Google Ads and Meta Ads?",
      answer:
        "Not necessarily. Some businesses benefit more from Google Ads, others from Meta Ads, and some from both. We'll recommend the right approach based on your industry, audience and goals.",
    },
    {
      id: "timeline",
      question: "How quickly can my website go live?",
      answer:
        "Timelines depend on the website's requirements. Simpler websites can be delivered faster, while more complex projects need additional development time. We'll provide a clear timeline before getting started.",
    },
    {
      id: "services",
      question: "Can I get just a website or just advertising?",
      answer:
        "Absolutely. You can work with us for website development, Google Ads, Meta Ads, or a combination of services. We tailor our approach to what your business actually needs.",
    },
  ],
} as const;

export const leadForm = {
  headline: "Let's Turn Your Online Presence Into an Enquiry Engine.",
  supporting:
    "Tell us about your business. We'll put together a customised plan for your website and advertising, with a clear recommendation on what to do next.",
  requiredNote: "Fields marked with * are required.",
  detailsLegend: "Your details",
  projectLegend: "The work you need",
  fields: {
    fullName: "Full name",
    whatsapp: "WhatsApp number",
    businessName: "Business name",
    industry: "Type of business / industry",
    need: "What do you need?",
    hasWebsite: "Do you currently have a website?",
    monthlyBudget: "Monthly advertising budget",
  },
  placeholders: {
    fullName: "Your name",
    whatsapp: "10-digit WhatsApp number",
    businessName: "Business name",
    industry: "Optional",
    select: "Select an option",
  },
  needs: [
    { value: "website", label: "Website" },
    { value: "meta-ads", label: "Meta Ads" },
    { value: "website-and-meta-ads", label: "Website + Meta Ads" },
    { value: "not-sure", label: "Not sure yet" },
  ],
  website: [
    { value: "yes", label: "Yes" },
    { value: "no", label: "No" },
    { value: "needs-improvement", label: "Needs improvement" },
  ],
  budgets: [
    { value: "under-20000", label: "Under ₹20,000" },
    { value: "20000-50000", label: "₹20,000–₹50,000" },
    { value: "50000-100000", label: "₹50,000–₹1,00,000" },
    { value: "above-100000", label: "Above ₹1,00,000" },
    { value: "not-sure", label: "Not sure yet" },
  ],
  consent:
    "We'll use your name, WhatsApp number, and business details to contact you about a growth plan.",
  notConfigured:
    "Submission is not configured yet. Your details were not sent.",
  notConfiguredProduction:
    "This form is not connected yet, so your details were not sent.",
  sendError: "We couldn't send your details. Check your connection and try again.",
  success:
    "Your details were sent. We'll contact you on WhatsApp to discuss a growth plan.",
  sending: "Sending",
  errorSummary: "Check the highlighted fields.",
} as const;

export const legal = {
  privacyTitle: "Privacy Policy",
  privacyBody:
    "Ministry of Good Tech (MOGT) uses the free growth plan form to collect the details needed to contact you about that plan.\n\nIf you enter your name and WhatsApp number and choose Continue, we save those details even when you do not finish the next step. If you finish the second step, we add your business name, business type, the services you select, whether you have a website, and an advertising budget when you provide one. We also store when you submitted the form, the page you were on, and campaign information that was already in the page address, such as an ad click identifier.\n\nWe use this information to call or message you about your enquiry, and to keep assignment, notes, and follow-up records in our private customer system. Starting the form does not add you to a promotional mailing list.\n\nWe keep an enquiry while it is needed for that follow-up. We do not sell these details. Other visitors cannot look up what you submitted.\n\nWhen a growth plan request is completed, this site uses the Meta Pixel and Meta's Conversions API to record that completed request. The browser event and the server event share one identifier so Meta can count it once. The server event can include a hashed phone number, a hashed name, a hashed first-party identifier for that enquiry, this visit's IP address, the browser type, and Meta cookies already present on the visit. An unfinished form is not sent to Meta as a Lead. This measurement does not add you to a promotional list.\n\nIf our sales team later marks a completed enquiry as qualified, or records a payment that was actually received, we send that outcome to Meta as well. That update uses the same hashed contact details and the original ad-click information from the enquiry, plus the stage and, for a payment, the amount received in INR. It does not include the device or IP address of the person updating the CRM. We do not send a second website Lead for an enquiry already counted. These updates measure advertising. They do not add you to a promotional list.\n\nQuestions about this page can be sent to ministryofgoodtech@gmail.com.",
  termsTitle: "Terms",
  termsBody:
    "TODO: Add the terms before this page is published. This placeholder is not a legal document.",
  backLabel: "Back to the growth plan page",
} as const;
