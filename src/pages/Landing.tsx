import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  AmazonLogo, ArrowRight, ArrowUpRight, Check, Copy, DownloadSimple, GithubLogo, Globe, InstagramLogo, List, Pause, Play,
  ShoppingBagOpen, Storefront, WhatsappLogo, Package, CurrencyInr, Stack, Translate, Lightning, Sparkle,
} from "@phosphor-icons/react";
import { BrandMark } from "@/components/BrandMark";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { useIsMobile } from "@/hooks/use-mobile";
import { demoPath, facts, features, githubUrl, navLinks, problems, questions, quickStart, runModes } from "@/components/landing/content";
import { ProductStage } from "@/components/landing/ProductStage";
import { Story } from "@/components/landing/Story";
import { HeroOrbit } from "@/components/landing/HeroOrbit";
import { Magnetic, Marquee, Reveal, WordRoll } from "@/components/landing/fx";
import { CoachTile, CommandTile, CounterTile, InvoiceTile, LanguageTile, QueueTile } from "@/components/landing/tiles";
import "@/components/landing/landing.css";

const TILES = { queue: QueueTile, command: CommandTile, languages: LanguageTile, invoice: InvoiceTile, counter: CounterTile, coach: CoachTile };
const MOTION_KEY = "seecen-landing-motion";
const CHANNELS = [
  { name: "Instagram", icon: InstagramLogo }, { name: "WhatsApp", icon: WhatsappLogo }, { name: "Amazon", icon: AmazonLogo },
  { name: "Flipkart", icon: ShoppingBagOpen }, { name: "Myntra", icon: ShoppingBagOpen }, { name: "ONDC", icon: Globe },
  { name: "Your website", icon: Globe }, { name: "Walk-in counter", icon: Storefront },
];

function QuickStart() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(quickStart.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="lp-terminal">
      <div className="lp-terminal-bar">
        <span className="lp-dots" aria-hidden="true"><i /><i /><i /></span>
        <span>Terminal</span>
        <button type="button" onClick={copy} aria-label="Copy the quick start commands" data-copied={copied || undefined}>
          {copied ? <Check aria-hidden="true" weight="bold" /> : <Copy aria-hidden="true" />}{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre><code>{quickStart.map(line => <span key={line}><i aria-hidden="true">$</i>{line}{"\n"}</span>)}</code></pre>
      <p>Opens at <b>localhost:8080</b> with the sample store ready.</p>
    </div>
  );
}

export default function Landing() {
  const reduced = useReducedMotion();
  const narrow = useIsMobile(1024);
  const [motionOn, setMotionOn] = useState(() => {
    try { return localStorage.getItem(MOTION_KEY) !== "off"; } catch { return true; }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { canInstall, install, isStandalone } = usePwaInstall();
  const animated = motionOn && !reduced;
  const still = !animated;

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const ringTilt = useTransform(heroProgress, [0, 1], [10, -6]);
  const copyLift = useTransform(heroProgress, [0, 1], [0, -90]);
  const copyFade = useTransform(heroProgress, [0, 0.55], [1, 0]);

  const stageRef = useRef<HTMLElement>(null);
  const { scrollYProgress: stageProgress } = useScroll({ target: stageRef, offset: ["start end", "center center"] });
  const stageTilt = useTransform(stageProgress, [0, 1], [22, 0]);
  const stageScale = useTransform(stageProgress, [0, 1], [0.9, 1]);

  useEffect(() => {
    document.documentElement.classList.add("lp-page");
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.72);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { document.documentElement.classList.remove("lp-page"); window.removeEventListener("scroll", onScroll); };
  }, []);

  const toggleMotion = () => {
    setMotionOn(value => {
      try { localStorage.setItem(MOTION_KEY, value ? "off" : "on"); } catch { /* storage unavailable */ }
      return !value;
    });
  };

  return (
    <div className="lp" data-motion={animated ? "on" : "off"}>
      <a href="#story" className="lp-skip">Skip to the product story</a>

      <header className="lp-nav" data-solid={scrolled || undefined}>
        <div className="lp-nav-inner">
          <a href="#home" className="lp-brand" aria-label="SeeCen home"><BrandMark className="h-8 w-8 rounded-[10px]" /><span>SeeCen</span></a>
          <nav aria-label="Main navigation" className="lp-nav-links">
            {navLinks.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="lp-nav-actions">
            <button type="button" className="lp-icon-btn" onClick={toggleMotion} disabled={!!reduced} aria-pressed={!animated} aria-label={animated ? "Pause motion" : "Enable motion"} title={reduced ? "Your device asks for reduced motion" : undefined}>
              {animated ? <Pause weight="fill" aria-hidden="true" /> : <Play weight="fill" aria-hidden="true" />}
            </button>
            <a className="lp-icon-btn lp-hide-sm" href={githubUrl} target="_blank" rel="noreferrer" aria-label="SeeCen on GitHub"><GithubLogo weight="fill" aria-hidden="true" /></a>
            <Link to={demoPath} className="lp-pill-btn lp-pill-signal lp-hide-sm">Open the demo<span className="lp-pill-orb"><ArrowUpRight weight="bold" aria-hidden="true" /></span></Link>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button type="button" className="lp-icon-btn lp-menu-btn" aria-label="Open navigation"><List weight="bold" aria-hidden="true" /></button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] rounded-l-3xl border-0">
                <SheetTitle>SeeCen</SheetTitle>
                <SheetDescription className="sr-only">Jump to a section of this page.</SheetDescription>
                <nav aria-label="Mobile navigation" className="mt-6 grid gap-1 text-[17px]">
                  {navLinks.map(([label, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 hover:bg-muted">{label}</a>)}
                  <a href={githubUrl} target="_blank" rel="noreferrer" className="rounded-xl px-3 py-3 hover:bg-muted">GitHub</a>
                  <Link to={demoPath} className="mt-4 rounded-full bg-foreground px-5 py-3 text-center text-[15px] font-medium text-background">Open the live demo</Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main>
        {/* ---------------------------------------------------------------- Hero */}
        <section id="home" ref={heroRef} className="lp-hero">
          <div className="lp-sky" aria-hidden="true">
            <span className="lp-cloud lp-cloud-a" /><span className="lp-cloud lp-cloud-b" /><span className="lp-cloud lp-cloud-c" /><span className="lp-cloud lp-cloud-d" />
            <span className="lp-sun" /><span className="lp-grain" />
          </div>
          <motion.div className="lp-hero-copy" style={animated ? { y: copyLift, opacity: copyFade } : undefined}>
            <p className="lp-chip"><span aria-hidden="true" />Open source<i aria-hidden="true">·</i>MIT licensed<i aria-hidden="true">·</i>No signup</p>
            <h1 aria-label="Every order, from placed to paid.">
              <span className="lp-h1-line" aria-hidden="true">Every order,</span>
              <span className="lp-h1-line lp-h1-soft" aria-hidden="true">from placed <span className="whitespace-nowrap">to <WordRoll words={["packed.", "shipped.", "delivered.", "paid."]} still={still} /></span></span>
            </h1>
            <p className="lp-hero-lead">SeeCen is the command center for online sellers in India. It shows what needs you today, catches risky cash orders before they ship, and tells you exactly where your money is.</p>
            <div className="lp-cta-row">
              <Magnetic still={still}>
                <Link to={demoPath} className="lp-pill-btn lp-pill-signal lp-pill-lg">Open the live demo<span className="lp-pill-orb"><ArrowRight weight="bold" aria-hidden="true" /></span></Link>
              </Magnetic>
              <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-glass lp-pill-lg"><GithubLogo weight="fill" aria-hidden="true" />Get the source</a>
            </div>
            <p className="lp-hero-note">A sample store is included. Nothing to install.</p>
          </motion.div>
          <HeroOrbit still={still} scrollTilt={ringTilt} />
        </section>

        {/* ------------------------------------------------------- Channels */}
        <section className="lp-channels" aria-label="Where SeeCen sellers sell">
          <p>Orders from every place you sell, in one queue</p>
          <Marquee still={still}>
            {CHANNELS.map(({ name, icon: Icon }) => <span key={name} className="lp-channel"><Icon weight="duotone" aria-hidden="true" />{name}</span>)}
          </Marquee>
          <p className="lp-fine">Demo connectors are simulated. Live connections use your own accounts.</p>
        </section>

        {/* -------------------------------------------------------- Product */}
        <section ref={stageRef} className="lp-section lp-product" aria-labelledby="lp-product">
          <div className="lp-container">
            <Reveal still={still} className="lp-center">
              <p className="lp-eyebrow"><span />The Hub</p>
              <h2 id="lp-product">One screen tells you<br /><em>what needs you today.</em></h2>
            </Reveal>
          </div>
          <div className="lp-stage-wrap">
            <div className="lp-stage-sky" aria-hidden="true"><span className="lp-cloud lp-cloud-a" /><span className="lp-cloud lp-cloud-c" /><span className="lp-grain" /></div>
            <div className="lp-stage-perspective">
              <motion.div className="lp-stage-tilt" style={animated ? { rotateX: stageTilt, scale: stageScale } : undefined}>
                <ProductStage />
              </motion.div>
            </div>
            <p className="lp-caption-line">The actual interface, running on synthetic sample data.</p>
          </div>
        </section>

        {/* ------------------------------------------------------------ Why */}
        <section className="lp-section lp-why" aria-labelledby="lp-problem">
          <div className="lp-container">
            <Reveal still={still} className="lp-center">
              <p className="lp-eyebrow"><span />Why SeeCen exists</p>
              <h2 id="lp-problem" className="lp-inline-h">
                Selling is the easy part. The money is lost in
                <span className="lp-ichip lp-ichip-violet"><Package weight="fill" aria-hidden="true" /></span> parcels that come back,
                <span className="lp-ichip lp-ichip-ink"><Lightning weight="fill" aria-hidden="true" /></span> deliveries nobody chased
                <em> and <span className="lp-ichip lp-ichip-signal"><CurrencyInr weight="bold" aria-hidden="true" /></span> cash never counted.</em>
              </h2>
            </Reveal>
            <ul className="lp-why-bento">
              {problems.map((item, index) => (
                <Reveal key={item.figure} as="li" still={still} delay={index * 0.08} className={`lp-why-tile lp-why-${index}`}>
                  <p className="lp-why-claim">{item.claim}</p>
                  <p className="lp-why-figure">{item.figure}</p>
                  <p className="lp-why-detail">{item.detail}</p>
                  <a href={item.source.href} target="_blank" rel="noreferrer" className="lp-source">{item.source.label}<ArrowUpRight aria-hidden="true" /></a>
                </Reveal>
              ))}
              <Reveal as="li" still={still} delay={0.24} className="lp-why-tile lp-why-facts">
                <p className="lp-why-claim">SeeCen, in four numbers</p>
                <dl>
                  {facts.map(fact => <div key={fact.label}><dt>{fact.value}</dt><dd>{fact.label}</dd></div>)}
                </dl>
              </Reveal>
            </ul>
            <p className="lp-footnote">Industry estimates from 2026 reports by commerce and logistics firms. Figures vary by source and describe the market, not SeeCen's results.</p>
          </div>
        </section>

        {/* ---------------------------------------------------------- Story */}
        <section id="story" className="lp-dark-stage" aria-labelledby="lp-story">
          <div className="lp-story">
            <div className="lp-container lp-story-head">
              <p className="lp-eyebrow"><span />Follow one order</p>
              <h2 id="lp-story">Six moments where<br /><em>an order makes or loses money.</em></h2>
              <p className="lp-lead">Order SC-1223 is worth ₹9,870. Here is what happens to it, and what SeeCen does at each step.</p>
            </div>
            <Story pinned={animated && !narrow} />
          </div>
        </section>

        {/* ------------------------------------------------------- Features */}
        <section id="features" className="lp-section" aria-labelledby="lp-features">
          <div className="lp-container">
            <Reveal still={still} className="lp-center">
              <p className="lp-eyebrow"><span />Built for the working day</p>
              <h2 id="lp-features">Everything a seller touches,<br /><em>in one calm workspace.</em></h2>
            </Reveal>
            <ul className="lp-bento">
              {features.map((feature, index) => {
                const Tile = TILES[feature.id];
                return (
                  <Reveal key={feature.id} as="li" still={still} delay={(index % 3) * 0.07} className="lp-bento-item">
                    <div data-tile={feature.id} className="lp-bento-card">
                      <div className="lp-bento-copy"><h3>{feature.title}</h3><p>{feature.body}</p></div>
                      <div className="lp-bento-visual" aria-hidden="true" inert><Tile /></div>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        {/* --------------------------------------------------- Open source */}
        <section id="open-source" className="lp-section lp-open" aria-labelledby="lp-open">
          <div className="lp-container lp-open-grid">
            <Reveal still={still}>
              <p className="lp-eyebrow"><span />Open source</p>
              <h2 id="lp-open">Free, open,<br /><em>and yours to run.</em></h2>
              <p className="lp-lead">No subscription and no lock-in. SeeCen is MIT licensed: read the code, change it, put your own name on it, and keep your data where you want it.</p>
              <ul className="lp-modes">
                {runModes.map((mode, index) => (
                  <li key={mode.name}>
                    <span className="lp-mode-num">{String(index + 1).padStart(2, "0")}</span>
                    <div><p>{mode.name}<span>{mode.setup}</span></p><p>{mode.detail}</p></div>
                  </li>
                ))}
              </ul>
              <div className="lp-cta-row">
                <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-ink"><GithubLogo weight="fill" aria-hidden="true" />View on GitHub</a>
                <a href={`${githubUrl}/archive/refs/heads/main.zip`} className="lp-pill-btn lp-pill-line"><DownloadSimple aria-hidden="true" />Source ZIP</a>
              </div>
              <p className="lp-links">
                <a href={`${githubUrl}/blob/main/SELF_HOSTING.md`} target="_blank" rel="noreferrer">Self-hosting guide<ArrowUpRight aria-hidden="true" /></a>
                {canInstall && !isStandalone
                  ? <button type="button" onClick={() => void install()}>Install as an app<ArrowUpRight aria-hidden="true" /></button>
                  : <a href={`${githubUrl}/blob/main/INSTALL.md`} target="_blank" rel="noreferrer">Install on Windows, Mac or Linux<ArrowUpRight aria-hidden="true" /></a>}
              </p>
            </Reveal>
            <Reveal still={still} delay={0.1}>
              <QuickStart />
              <div className="lp-honest">
                <h3>What the demo is, and is not</h3>
                <p>The demo keeps browser-local data: a sample store saved on your device, with backups you can export. Marketplace and courier connections in the demo are simulated, and the AI coach runs on built-in rules. Connecting real services takes your own credentials and setup.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------ FAQ */}
        <section className="lp-section lp-faq" aria-labelledby="lp-faq">
          <div className="lp-container lp-faq-grid">
            <Reveal still={still}>
              <p className="lp-eyebrow"><span />Good to know</p>
              <h2 id="lp-faq">Questions, <em>answered plainly.</em></h2>
            </Reveal>
            <Accordion type="single" collapsible className="lp-accordion">
              {questions.map(([question, answer], index) => (
                <AccordionItem key={question} value={`q${index}`}>
                  <AccordionTrigger>{question}</AccordionTrigger>
                  <AccordionContent>{answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* ---------------------------------------------------------- Close */}
        <section className="lp-close" aria-labelledby="lp-close">
          <div className="lp-sky" aria-hidden="true"><span className="lp-cloud lp-cloud-a" /><span className="lp-cloud lp-cloud-b" /><span className="lp-cloud lp-cloud-d" /><span className="lp-sun" /><span className="lp-grain" /></div>
          <div className="lp-fan" aria-hidden="true">
            <div className="lp-fan-card lp-fan-l"><p><Stack weight="duotone" />Stock watch</p><b>4 left</b><span>Reorder before Saturday</span></div>
            <div className="lp-fan-card lp-fan-r"><p><Sparkle weight="duotone" />Today</p><b>7 to do</b><span>Most urgent first</span></div>
          </div>
          <div className="lp-close-copy">
            <BrandMark className="mx-auto h-14 w-14 rounded-2xl shadow-[0_18px_40px_-12px_rgba(20,10,60,0.6)]" />
            <h2 id="lp-close">See what needs you today.</h2>
            <p>Open the sample store and look around. It takes about a minute.</p>
            <div className="lp-cta-row">
              <Magnetic still={still}><Link to={demoPath} className="lp-pill-btn lp-pill-signal lp-pill-lg">Open the live demo<span className="lp-pill-orb"><ArrowRight weight="bold" aria-hidden="true" /></span></Link></Magnetic>
              <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-glass lp-pill-lg"><GithubLogo weight="fill" aria-hidden="true" />Star on GitHub</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-top">
            <div className="lp-footer-brand">
              <a href="#home" className="lp-brand"><BrandMark className="h-7 w-7 rounded-[9px]" /><span>SeeCen</span></a>
              <p>The open-source command center for online sellers.</p>
              <p className="lp-footer-langs"><Translate weight="duotone" aria-hidden="true" />English · हिन्दी · தமிழ் · తెలుగు · বাংলা · मराठी</p>
            </div>
            <nav aria-label="Footer">
              <div><p>Product</p><Link to={demoPath}>Live demo</Link><a href="#story">The story</a><a href="#features">Features</a></div>
              <div><p>Run it</p><a href={`${githubUrl}/blob/main/INSTALL.md`} target="_blank" rel="noreferrer">Install guide</a><a href={`${githubUrl}/blob/main/SELF_HOSTING.md`} target="_blank" rel="noreferrer">Self-hosting</a><a href={`${githubUrl}/archive/refs/heads/main.zip`}>Source ZIP</a></div>
              <div><p>Project</p><a href={githubUrl} target="_blank" rel="noreferrer">GitHub</a><a href={`${githubUrl}/issues`} target="_blank" rel="noreferrer">Report an issue</a><a href={`${githubUrl}/blob/main/LICENSE`} target="_blank" rel="noreferrer">MIT license</a></div>
            </nav>
          </div>
          <p className="lp-wordmark" aria-hidden="true">SeeCen</p>
          <p className="lp-legal">© {new Date().getFullYear()} SeeCen contributors. Sample data on this page is synthetic.</p>
        </div>
      </footer>
    </div>
  );
}
