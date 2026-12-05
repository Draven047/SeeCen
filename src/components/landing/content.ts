export const githubUrl = "https://github.com/Draven047/SeeCen";
export const demoPath = "/demo/dashboard";

export const navLinks = [
  ["The story", "#story"],
  ["Features", "#features"],
  ["Open source", "#open-source"],
] as const;

/** Short, checkable facts about the project. Each one is true of the repository today. */
export const facts = [
  { value: "6", label: "languages, English and five Indian" },
  { value: "90 days", label: "of sample data to explore" },
  { value: "MIT", label: "licensed, free to fork and run" },
  { value: "0", label: "accounts or keys needed to try it" },
] as const;

/**
 * Industry figures from 2026 vendor and benchmark reports. They are estimates,
 * shown with their sources, and say nothing about SeeCen's own results.
 */
export const problems = [
  {
    figure: "21–39%",
    claim: "of orders came back to the seller",
    detail: "The range of return-to-origin rates reported for Indian D2C brands in 2026, from the best-run operations to those struggling.",
    source: { label: "D2C benchmarks India 2026", href: "https://rahuldsarker.co/d2c-ecommerce-benchmarks-india" },
  },
  {
    figure: "24 hours",
    claim: "to rescue a failed delivery",
    detail: "Acting on a failed delivery within a day is estimated to cut avoidable returns by 8 to 15 percent in the first month.",
    source: { label: "Base, RTO tools for Indian sellers", href: "https://base.com/en-IN/blog/top-10-tools-to-reduce-rto-for-indian-sellers-in-2026/" },
  },
  {
    figure: "3–5 days",
    claim: "a month matching courier cash",
    detail: "The time brands working with several couriers typically spend reconciling cash-on-delivery payouts by hand.",
    source: { label: "Terra Insight, COD reconciliation", href: "https://www.terra-insight.com/insights/warehouse-cod-reconciliation-3pl-india/" },
  },
] as const;

export type ChapterId = "placed" | "checked" | "dispatched" | "rescued" | "reconciled" | "profit";

export const chapters: { id: ChapterId; step: string; title: string; body: string; path: string; cta: string }[] = [
  {
    id: "placed",
    step: "Placed",
    title: "An order lands.",
    body: "A ₹9,870 cash-on-delivery order from Instagram. SeeCen starts the dispatch clock and puts it in one queue with everything else that needs you.",
    path: "/demo/orders",
    cta: "See the order queue",
  },
  {
    id: "checked",
    step: "Checked",
    title: "Risk is checked before it ships.",
    body: "High value, cash, first order from this buyer. SeeCen flags it and drafts the WhatsApp message, so one quick confirmation saves a parcel that would have come back.",
    path: "/demo/orders?view=confirm",
    cta: "See orders to confirm",
  },
  {
    id: "dispatched",
    step: "Dispatched",
    title: "Packed against the clock.",
    body: "Every order shows how long is left on its promise. The most urgent work is always at the top, and the next step is one click away.",
    path: "/demo/dashboard",
    cta: "Open the Hub",
  },
  {
    id: "rescued",
    step: "Rescued",
    title: "A failed delivery is not a lost one.",
    body: "The courier could not reach the buyer. You have about a day to act. SeeCen counts it down and lines up the reattempt and the message.",
    path: "/demo/ndr",
    cta: "See failed deliveries",
  },
  {
    id: "reconciled",
    step: "Reconciled",
    title: "Cash, matched to the courier.",
    body: "See what each courier collected, what they have paid out, and how late the rest is. Chase the right one with the numbers in hand.",
    path: "/demo/finance?tab=cod",
    cta: "See the cash ledger",
  },
  {
    id: "profit",
    step: "Profit",
    title: "What you actually made.",
    body: "Revenue is not profit. After product cost, shipping and fees, you see what each order really earned, and which ones are worth winning again.",
    path: "/demo/finance",
    cta: "Open Finance",
  },
];

export const features = [
  { id: "queue", title: "One queue for the whole day", body: "Late dispatches, failed deliveries, cash to chase and stock running low, ranked by what costs you most if it waits." },
  { id: "command", title: "Press ⌘K and go anywhere", body: "Find any order, customer or product, jump to any page, or finish the next task without touching the mouse." },
  { id: "languages", title: "In the language your team reads", body: "The workspace speaks English, Hindi, Tamil, Telugu, Bengali and Marathi. Switch at any time." },
  { id: "invoice", title: "GST invoices and pack slips", body: "Print a pack slip when you pack and a GST invoice when you bill. Both come straight from the order." },
  { id: "counter", title: "A counter mode for walk-ins", body: "Scan or tap products, take payment, and hand over a receipt. Counter sales land in the same order book." },
  { id: "coach", title: "A coach that reads your numbers", body: "Daily suggestions drawn from your own orders and stock. In the demo it runs on built-in rules, with no AI key." },
] as const;

export const runModes = [
  { name: "Try the demo", setup: "Nothing to set up", detail: "A sample store with 90 days of orders, saved in your browser." },
  { name: "Run it locally", setup: "Clone and start", detail: "Your own store on your own machine. Your data never leaves it." },
  { name: "Host it for a team", setup: "About 15 minutes", detail: "Connect your own Supabase project for shared data, roles and sign-in." },
] as const;

export const quickStart = [
  "git clone https://github.com/Draven047/SeeCen.git",
  "cd SeeCen",
  "bun install",
  "bun run dev",
] as const;

export const questions: [string, string][] = [
  [
    "What can I do with SeeCen?",
    "Manage orders, products, inventory, fulfillment, shipping, returns, customers, and finances. The Hub brings open work together; analytics helps you understand your sales.",
  ],
  [
    "Do I need an account to try it?",
    "No. The demo opens a sample store in your browser. Its orders, customers, and integrations are synthetic, so you can explore without connecting a real business.",
  ],
  [
    "Where is my data stored?",
    "The demo and My Store modes save data in this browser. Use the backup controls before clearing browser data or changing devices. A configured Supabase deployment provides shared data and real accounts.",
  ],
  [
    "Can my team work together?",
    "Yes, with your own hosted deployment and a configured Supabase backend. The source includes roles and approval workflows. The browser-local demo does not synchronize between devices or team members.",
  ],
  [
    "Are integrations and AI live in the demo?",
    "Demo integrations and AI guidance are simulated. Real integrations require credentials and setup. Live AI is configured on the server using AI_PROVIDER_API_KEY; no secret key is needed to explore the demo.",
  ],
  [
    "Can I customize or self-host it?",
    "Yes. SeeCen is MIT-licensed. Download or fork the source, adapt it to your business, and follow the installation and self-hosting guides. You manage your hosting and any third-party service costs.",
  ],
];
