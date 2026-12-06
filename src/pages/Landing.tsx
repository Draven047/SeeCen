import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Copy, DownloadSimple, GithubLogo, List, Pause, Play, Translate } from "@phosphor-icons/react";
import { BrandMark } from "@/components/BrandMark";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { useIsMobile } from "@/hooks/use-mobile";
import { demoPath, facts, features, githubUrl, navLinks, problems, questions, quickStart, runModes } from "@/components/landing/content";
import { ProductStage } from "@/components/landing/ProductStage";
import { Story } from "@/components/landing/Story";
import { CardFan, GradientField, LiveFeed, TypeTester } from "@/components/landing/hero";
import { Magnetic, Marquee, Reveal, WeightText } from "@/components/landing/fx";
import { CoachTile, CommandTile, CounterTile, InvoiceTile, LanguageTile, QueueTile } from "@/components/landing/tiles";
import "@/components/landing/landing.css";

const TILES = { queue: QueueTile, command: CommandTile, languages: LanguageTile, invoice: InvoiceTile, counter: CounterTile, coach: CoachTile };
const MOTION_KEY = "seecen-landing-motion";
const CHANNELS = ["Instagram", "WhatsApp", "Amazon", "Flipkart", "Myntra", "ONDC", "Your website", "Walk-in counter"];
/** The market figures and project facts, laid out as brand swatches. */
const SWATCH_TONES = ["offwhite", "orange", "indigo"] as const;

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
  const copyLift = useTransform(heroProgress, [0, 1], [0, -80]);
  const columnsLift = useTransform(heroProgress, [0, 1], [0, -120]);

  const stageRef = useRef<HTMLElement>(null);
  const { scrollYProgress: stageProgress } = useScroll({ target: stageRef, offset: ["start end", "center center"] });
  const stageScale = useTransform(stageProgress, [0, 1], [0.92, 1]);
  const stageRadius = useTransform(stageProgress, [0, 1], [56, 20]);

  const closeRef = useRef<HTMLElement>(null);
  const { scrollYProgress: closeProgress } = useScroll({ target: closeRef, offset: ["start end", "center center"] });

  useEffect(() => {
    document.documentElement.classList.add("lp-page");
    const onScroll = () => setScrolled(window.scrollY > 40);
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
            <Link to={demoPath} className="lp-pill-btn lp-pill-orange lp-hide-sm">Open the demo<span className="lp-pill-orb"><ArrowUpRight weight="bold" aria-hidden="true" /></span></Link>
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
          <GradientField className="lp-hero-field">
            <div className="lp-rules" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="lp-labels" aria-hidden="true">
              <span>SeeCen / Seller OS</span><span>Orders</span><span>Cash</span><span>Stock</span>
            </div>
            <motion.div className="lp-hero-grid" style={animated ? { y: copyLift } : undefined}>
              <div className="lp-hero-main">
                <p className="lp-chip"><span aria-hidden="true" />Open source<i aria-hidden="true">/</i>MIT<i aria-hidden="true">/</i>No signup</p>
                <TypeTester
                  still={still}
                  label="Every order, from placed to paid."
                  className="lp-hero-title"
                  lines={[
                    { text: 'Every order,', base: 200 },
                    { text: 'from placed to', base: 300, className: 'lp-type-mid' },
                    { text: 'paid.', base: 760, className: 'lp-type-hot' },
                  ]}
                />
              </div>
              <LiveFeed still={still} className="lp-hero-feed" />
              <div className="lp-hero-foot">
                <p className="lp-hero-lead">The command center for online sellers in India. See what needs you today, catch risky cash orders before they ship, and know exactly where your money is.</p>
                <div className="lp-cta-row">
                  <Magnetic still={still}>
                    <Link to={demoPath} className="lp-pill-btn lp-pill-orange lp-pill-lg">Open the live demo<span className="lp-pill-orb"><ArrowRight weight="bold" aria-hidden="true" /></span></Link>
                  </Magnetic>
                  <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-line-dark lp-pill-lg"><GithubLogo weight="fill" aria-hidden="true" />Get the source</a>
                </div>
                <p className="lp-hero-note">A sample store is included. Nothing to install.{!still && !narrow && <span className="lp-hint"> Move your pointer over the headline.</span>}</p>
              </div>
              <motion.div className="lp-hero-fan" style={animated && !narrow ? { y: columnsLift } : undefined}>
                <CardFan cards={[2, 6, 4]} still={still} />
              </motion.div>
            </motion.div>
            <dl className="lp-hero-specs">
              {facts.map(fact => <div key={fact.label}><dt>{fact.value}</dt><dd>{fact.label}</dd></div>)}
            </dl>
          </GradientField>
        </section>

        {/* ------------------------------------------------------- Channels */}
        <section className="lp-channels" aria-label="Where SeeCen sellers sell">
          <p className="lp-label">Orders from every place you sell, in one queue</p>
          <Marquee still={still} speed={46}>
            {CHANNELS.map(name => <span key={name} className="lp-channel">{name}<i aria-hidden="true" /></span>)}
          </Marquee>
          <p className="lp-fine">Demo connectors are simulated. Live connections use your own accounts.</p>
        </section>

        {/* -------------------------------------------------------- Product */}
        <section ref={stageRef} className="lp-section lp-product" aria-labelledby="lp-product">
          <div className="lp-container lp-split-head">
            <Reveal still={still}>
              <p className="lp-label">01 / The Hub</p>
              <h2 id="lp-product">One screen tells you <em>what needs you today.</em></h2>
            </Reveal>
            <Reveal still={still} delay={0.1}><p className="lp-lead">Late dispatches, failed deliveries, cash couriers still owe and stock running low, ranked by what costs you most if it waits. Act on each one right there.</p></Reveal>
          </div>
          <motion.div className="lp-stage" style={animated ? { scale: stageScale, borderRadius: stageRadius } : undefined}>
            <div className="lp-stage-labels" aria-hidden="true"><span>Live interface</span><span>Sample data</span><span>Light theme</span></div>
            <ProductStage />
          </motion.div>
          <p className="lp-caption-line">The actual interface, running on synthetic sample data.</p>
        </section>

        {/* ------------------------------------------------------------ Why */}
        <section className="lp-section lp-why" aria-labelledby="lp-problem">
          <div className="lp-container">
            <div className="lp-split-head">
              <Reveal still={still}>
                <p className="lp-label">02 / Why SeeCen exists</p>
                <h2 id="lp-problem">Selling is the easy part. <em>The money is lost afterwards.</em></h2>
              </Reveal>
              <Reveal still={still} delay={0.1}><p className="lp-lead">In parcels that come back, deliveries nobody chased, and courier cash that was never counted.</p></Reveal>
            </div>
            <ul className="lp-swatches">
              {problems.map((item, index) => (
                <Reveal key={item.figure} as="li" still={still} delay={index * 0.08} className={`lp-swatch lp-swatch-${SWATCH_TONES[index]}`}>
                  <p className="lp-swatch-name">{item.claim.charAt(0).toUpperCase() + item.claim.slice(1)}.</p>
                  <p className="lp-swatch-figure">{item.figure}</p>
                  <div className="lp-swatch-meta">
                    <p>{item.detail}</p>
                    <a href={item.source.href} target="_blank" rel="noreferrer" className="lp-source">{item.source.label}<ArrowUpRight aria-hidden="true" /></a>
                  </div>
                </Reveal>
              ))}
              <Reveal as="li" still={still} delay={0.24} className="lp-swatch lp-swatch-gradient">
                <p className="lp-swatch-name">What SeeCen costs.</p>
                <p className="lp-swatch-figure">₹0</p>
                <div className="lp-swatch-meta"><p>Free and MIT licensed. Runs in your browser or on your own computer, with no account and no keys to try it.</p></div>
              </Reveal>
            </ul>
            <p className="lp-footnote">Industry estimates from 2026 reports by commerce and logistics firms. Figures vary by source and describe the market, not SeeCen's results.</p>
          </div>
        </section>

        {/* ---------------------------------------------------------- Story */}
        <section id="story" className="lp-dark-stage" aria-labelledby="lp-story">
          <div className="lp-story">
            <div className="lp-container lp-story-head">
              <p className="lp-label">03 / Follow one order</p>
              <h2 id="lp-story">Six moments where<br /><em>an order makes or loses money.</em></h2>
              <p className="lp-lead">Order SC-1223 is worth ₹9,870. Here is what happens to it, and what SeeCen does at each step.</p>
            </div>
            <Story pinned={animated && !narrow} />
          </div>
        </section>

        {/* ------------------------------------------------------- Features */}
        <section id="features" className="lp-section" aria-labelledby="lp-features">
          <div className="lp-container">
            <Reveal still={still}>
              <p className="lp-label">04 / Built for the working day</p>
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
              <p className="lp-label">05 / Open source</p>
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
                <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-orange"><GithubLogo weight="fill" aria-hidden="true" />View on GitHub</a>
                <a href={`${githubUrl}/archive/refs/heads/main.zip`} className="lp-pill-btn lp-pill-line-dark"><DownloadSimple aria-hidden="true" />Source ZIP</a>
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
              <p className="lp-label">06 / Good to know</p>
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
        <section ref={closeRef} className="lp-close" aria-labelledby="lp-close">
          <div className="lp-close-copy">
            <p className="lp-label">Start here</p>
            <h2 id="lp-close" aria-label="See what needs you today.">
              <WeightText still={still} from={120} to={600} progress={animated ? closeProgress : undefined}>See what needs</WeightText>
              <br />
              <WeightText still={still} from={120} to={600} progress={animated ? closeProgress : undefined}>you today.</WeightText>
            </h2>
            <div className="lp-close-row">
              <p>Open the sample store and look around. It takes about a minute.</p>
              <div className="lp-cta-row">
                <Magnetic still={still}><Link to={demoPath} className="lp-pill-btn lp-pill-black lp-pill-lg">Open the live demo<span className="lp-pill-orb"><ArrowRight weight="bold" aria-hidden="true" /></span></Link></Magnetic>
                <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-glass lp-pill-lg"><GithubLogo weight="fill" aria-hidden="true" />Star on GitHub</a>
              </div>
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
