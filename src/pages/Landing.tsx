import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Download,
  Github,
  Menu,
  PackageCheck,
  Pause,
  Play,
  ShoppingBag,
  Boxes,
  ChartNoAxesCombined,
  ShieldCheck,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import {
  assets,
  githubUrl,
  workflow,
  productGroups,
  type ScreenName,
} from "@/components/landing/content";
import "@/components/landing/landing.css";

const ProductScene = lazy(() => import("@/components/landing/ProductScene"));
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
const nav = [
  ["Product", "#product"],
  ["Workflows", "#workflows"],
  ["Developers", "#developers"],
] as const;
const groupIcons = [ShoppingBag, Boxes, ChartNoAxesCombined, ShieldCheck];
const questions = [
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

function ProductImage({
  screen,
  eager = false,
}: {
  screen: ScreenName;
  eager?: boolean;
}) {
  return (
    <picture>
      <source
        media="(max-width: 767px)"
        srcSet={assets[screen].mobile}
        width="390"
        height="844"
      />
      <img
        src={assets[screen].desktop}
        alt={assets[screen].alt}
        width="1422"
        height="800"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
      />
    </picture>
  );
}

function Reveal({
  children,
  className = "",
  enabled = true,
}: {
  children: ReactNode;
  className?: string;
  enabled?: boolean;
}) {
  const reduced = useReducedMotion();
  if (reduced || !enabled) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function Landing() {
  const reduced = useReducedMotion();
  const [motionOn, setMotionOn] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [workflowTab, setWorkflowTab] = useState("orders");
  const [productTab, setProductTab] = useState("sell");
  const { canInstall, install, isStandalone } = usePwaInstall();
  const animated = motionOn && !reduced;
  useEffect(() => {
    if (!animated) return;
    const timer = window.setTimeout(() => setSceneReady(true), 700);
    return () => window.clearTimeout(timer);
  }, [animated]);

  return (
    <main className={`lp ${animated ? "" : "lp-still"}`}>
      <a className="lp-skip" href="#product">
        Skip to product
      </a>
      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <a href="#home" className="lp-brand" aria-label="SeeCen home">
            <BrandMark className="lp-brand-mark" />
            SeeCen
            <span className="lp-brand-divider" />
            <span className="lp-brand-note">Seller workspace</span>
          </a>
          <nav aria-label="Main navigation" className="lp-desktop-nav">
            {nav.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="lp-header-actions">
            <button
              type="button"
              className="lp-motion"
              aria-label={animated ? "Pause motion" : "Enable motion"}
              aria-pressed={animated}
              onClick={() => setMotionOn((value) => !value)}
              disabled={!!reduced}
              title={
                reduced
                  ? "Reduced motion is enabled on your device"
                  : animated
                    ? "Pause motion"
                    : "Enable motion"
              }
            >
              {animated ? <Pause /> : <Play />}
            </button>
            <a
              className="lp-github"
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="SeeCen on GitHub"
            >
              <Github size={18} />
            </a>
            <Button asChild className="lp-header-demo">
              <Link to="/demo/dashboard">
                Try the demo <ArrowUpRight />
              </Link>
            </Button>
            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="lp-menu"
                  aria-label="Open navigation"
                >
                  <Menu />
                </button>
              </SheetTrigger>
              <SheetContent>
                <SheetTitle>
                  <span className="flex items-center gap-2">
                    <BrandMark className="h-7 w-7" />
                    SeeCen
                  </span>
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Product, workflows, and developer resources.
                </SheetDescription>
                <nav className="lp-mobile-nav" aria-label="Mobile navigation">
                  {nav.map(([label, href]) => (
                    <SheetClose key={href} asChild>
                      <a href={href}>
                        {label}
                        <ArrowUpRight size={16} />
                      </a>
                    </SheetClose>
                  ))}
                  <a href={githubUrl} target="_blank" rel="noreferrer">
                    GitHub <Github size={16} />
                  </a>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <section id="home" className="lp-hero">
        <div className="lp-container lp-hero-copy">
          <p className="lp-eyebrow">
            <span className="lp-live-dot" />
            Open source. Ready for your working day.
          </p>
          <h1>
            SeeCen<span>.</span>
          </h1>
          <p className="lp-hero-subtitle">One workspace. Every order.</p>
          <p className="lp-hero-description">
            From the first sale to the final settlement.
            <br />
            Bring your orders, stock, customers, and finances together.
          </p>
          <div className="lp-hero-actions">
            <Button asChild>
              <Link to="/demo/dashboard">
                Explore the demo <ArrowRight />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <a href={githubUrl} target="_blank" rel="noreferrer">
                <Github />
                Build with SeeCen
              </a>
            </Button>
          </div>
          <p className="lp-hero-note">
            Sample store included
            <span />
            No signup needed
          </p>
        </div>
        <div
          className="lp-scene-slot lp-scene-hero"
          data-screen="hub"
          data-scene="hero"
        >
          <div className="lp-scene-poster">
            <ProductImage screen="hub" eager />
          </div>
        </div>
        <div className="lp-hero-caption">
          <span>THE SEECEN WORKSPACE</span>
          <a href="#workflows">
            Take a closer look <ArrowDown size={14} />
          </a>
        </div>
      </section>
      {sceneReady && animated && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <ProductScene />
          </Suspense>
        </SceneBoundary>
      )}

      <section className="lp-overview lp-container">
        <p className="lp-eyebrow">Less switching. More doing.</p>
        <h2>
          The whole day,
          <br />
          <span>in one place.</span>
        </h2>
        <div className="lp-overview-items">
          {[
            {
              icon: ShoppingBag,
              title: "Keep orders moving",
              copy: "Find the next order, check its status, and take action.",
            },
            {
              icon: Boxes,
              title: "Stay ahead of stock",
              copy: "Know what is available and what needs replenishing.",
            },
            {
              icon: ChartNoAxesCombined,
              title: "See the full picture",
              copy: "Track sales, settlements, and work that needs attention.",
            },
          ].map((item) => (
            <Reveal
              enabled={animated}
              key={item.title}
              className="lp-overview-item"
            >
              <item.icon size={21} />
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="workflows" className="lp-workflows">
        <div className="lp-container">
          <div className="lp-section-title">
            <div>
              <p className="lp-eyebrow">Connected workflows</p>
              <h2>
                From placed
                <br />
                to on its way.
              </h2>
            </div>
            <p>
              A clear handoff at every step.
              <br />
              The right information, where you need it.
            </p>
          </div>
          <Tabs
            value={workflowTab}
            onValueChange={setWorkflowTab}
            className="lp-workflow-tabs"
          >
            <TabsList aria-label="Order workflow" className="lp-workflow-list">
              {workflow.map((item, i) => (
                <TabsTrigger key={item.screen} value={item.screen}>
                  <span className="lp-step-number">0{i + 1}</span>
                  <span>{item.label}</span>
                  <ArrowUpRight size={16} />
                </TabsTrigger>
              ))}
            </TabsList>
            {workflow.map((item) => (
              <TabsContent
                key={item.screen}
                value={item.screen}
                className="lp-workflow-panel"
              >
                <div className="lp-workflow-copy">
                  <PackageCheck size={22} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <Link className="lp-text-link" to={item.path}>
                    Explore {item.label.toLowerCase()} <ArrowRight size={16} />
                  </Link>
                  <p className="lp-proof-label">
                    Actual interface. Synthetic sample data.
                  </p>
                </div>
                <div className="lp-product-frame">
                  <div className="lp-frame-toolbar">
                    <span className="lp-window-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>SeeCen / {item.label}</span>
                    <ArrowUpRight size={12} />
                  </div>
                  <ProductImage screen={item.screen} />
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </section>

      <section id="product" className="lp-product lp-container">
        <div className="lp-section-title">
          <div>
            <p className="lp-eyebrow">Made for the moving parts</p>
            <h2>
              Your business.
              <br />A little more connected.
            </h2>
          </div>
          <p>
            Start with the task in front of you.
            <br />
            Find everything else alongside it.
          </p>
        </div>
        <Tabs value={productTab} onValueChange={setProductTab}>
          <TabsList className="lp-product-tabs" aria-label="Product areas">
            {productGroups.map((group, i) => {
              const Icon = groupIcons[i];
              return (
                <TabsTrigger key={group.id} value={group.id}>
                  <Icon size={17} />
                  {group.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {productGroups.map((group) => (
            <TabsContent
              key={group.id}
              value={group.id}
              className="lp-product-panel"
            >
              <div className="lp-product-frame">
                <ProductImage screen={group.screen} />
              </div>
              <div className="lp-product-details">
                <h3>{group.title}</h3>
                <ul>
                  {group.points.map((point) => (
                    <li key={point}>
                      <Check size={16} />
                      {point}
                    </li>
                  ))}
                </ul>
                <Button variant="outline" asChild>
                  <Link to={group.path}>
                    {group.cta}
                    <ArrowUpRight />
                  </Link>
                </Button>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </section>

      <section id="developers" className="lp-start">
        <div className="lp-container">
          <div className="lp-section-title">
            <div>
              <p className="lp-eyebrow">Two ways in</p>
              <h2>
                Run your store.
                <br />
                Or make it your own.
              </h2>
            </div>
            <span className="lp-license">
              <Code2 size={16} /> MIT licensed
            </span>
          </div>
          <div className="lp-start-grid">
            <Reveal enabled={animated} className="lp-start-option">
              <ShoppingBag size={25} />
              <p className="lp-eyebrow">For sellers & teams</p>
              <h3>
                Start with a store,
                <br />
                not a setup guide.
              </h3>
              <p>
                Explore a working sample store. Try an order, check the stock,
                and see how the pieces fit before connecting your business.
              </p>
              <div className="lp-start-links">
                <Button asChild>
                  <Link to="/demo/dashboard">
                    Open the demo
                    <ArrowRight />
                  </Link>
                </Button>
                {canInstall && !isStandalone ? (
                  <Button variant="outline" onClick={() => void install()}>
                    <Download />
                    Install app
                  </Button>
                ) : (
                  <a
                    className="lp-text-link"
                    href={`${githubUrl}/blob/main/INSTALL.md`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Installation options
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
              <p className="lp-fine-print">
                Browser-local data. Export backups from the app.
              </p>
            </Reveal>
            <Reveal enabled={animated} className="lp-start-option">
              <Code2 size={25} />
              <p className="lp-eyebrow">For developers & builders</p>
              <h3>
                Your workflow.
                <br />
                Your source code.
              </h3>
              <p>
                Fork the React app, adapt the workflows, and connect your
                Supabase backend for shared data, team access, and real
                accounts.
              </p>
              <div className="lp-code-line">
                <span>React</span>
                <span>TypeScript</span>
                <span>Supabase</span>
                <span>shadcn/ui</span>
              </div>
              <div className="lp-start-links">
                <Button variant="outline" asChild>
                  <a href={githubUrl} target="_blank" rel="noreferrer">
                    <Github />
                    Get the source
                    <ArrowUpRight />
                  </a>
                </Button>
                <a
                  className="lp-text-link"
                  href={`${githubUrl}/archive/refs/heads/main.zip`}
                >
                  <Download size={15} />
                  Source ZIP
                </a>
              </div>
              <a
                className="lp-text-link lp-docs-link"
                href={`${githubUrl}/blob/main/SELF_HOSTING.md`}
                target="_blank"
                rel="noreferrer"
              >
                Read the self-hosting guide
                <ArrowRight size={15} />
              </a>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="lp-faq lp-container">
        <div>
          <p className="lp-eyebrow">Good to know</p>
          <h2>
            A few things,
            <br />
            before you start.
          </h2>
          <a
            className="lp-text-link"
            href={`${githubUrl}/blob/main/SELF_HOSTING.md`}
            target="_blank"
            rel="noreferrer"
          >
            Read the docs
            <ArrowUpRight size={15} />
          </a>
        </div>
        <Accordion type="single" collapsible>
          {questions.map(([question, answer], i) => (
            <AccordionItem value={`faq-${i}`} key={question}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent>{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
      <section className="lp-closing">
        <div className="lp-container">
          <BrandMark className="h-10 w-10" />
          <h2>
            A clearer way
            <br />
            to run your day.
          </h2>
          <div className="lp-hero-actions">
            <Button asChild>
              <Link to="/demo/dashboard">
                Try SeeCen
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a href={githubUrl} target="_blank" rel="noreferrer">
                <Github />
                Build with SeeCen
              </a>
            </Button>
          </div>
        </div>
      </section>
      <footer className="lp-footer lp-container">
        <a className="lp-brand" href="#home">
          <BrandMark className="lp-brand-mark" />
          SeeCen
        </a>
        <p>Open-source seller operations.</p>
        <nav aria-label="Footer">
          <a
            href={`${githubUrl}/blob/main/SELF_HOSTING.md`}
            target="_blank"
            rel="noreferrer"
          >
            Documentation
          </a>
          <a href={githubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a
            href={`${githubUrl}/blob/main/LICENSE`}
            target="_blank"
            rel="noreferrer"
          >
            MIT license
          </a>
        </nav>
        <small>{new Date().getFullYear()} SeeCen</small>
      </footer>
    </main>
  );
}
