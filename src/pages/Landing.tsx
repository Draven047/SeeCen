import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Copy, Download, Github, Menu, Pause, Play } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { useIsMobile } from "@/hooks/use-mobile";
import { demoPath, facts, features, githubUrl, navLinks, problems, questions, quickStart, runModes } from "@/components/landing/content";
import { ProductStage } from "@/components/landing/ProductStage";
import { Story } from "@/components/landing/Story";
import { CoachTile, CommandTile, CounterTile, InvoiceTile, LanguageTile, QueueTile } from "@/components/landing/tiles";
import "@/components/landing/landing.css";

const TILES = { queue: QueueTile, command: CommandTile, languages: LanguageTile, invoice: InvoiceTile, counter: CounterTile, coach: CoachTile };
const MOTION_KEY = "seecen-landing-motion";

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
        <span>Terminal</span>
        <button type="button" onClick={copy} aria-label="Copy the quick start commands">
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? "Copied" : "Copy"}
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

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const tilt = useTransform(scrollYProgress, [0, 0.5], [16, 0]);
  const lift = useTransform(scrollYProgress, [0, 0.5], [0, -36]);
  const grow = useTransform(scrollYProgress, [0, 0.5], [0.94, 1]);

  // The page is dark from edge to edge, including the overscroll area.
  useEffect(() => {
    document.documentElement.classList.add("lp-page");
    const onScroll = () => setScrolled(window.scrollY > 12);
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
    <div className="lp dark" data-motion={animated ? "on" : "off"}>
      <a href="#story" className="lp-skip">Skip to the product story</a>

      <header className="lp-nav" data-scrolled={scrolled || undefined}>
        <div className="lp-container lp-nav-inner">
          <a href="#home" className="lp-brand" aria-label="SeeCen home"><BrandMark className="h-7 w-7 rounded-lg" /><span>SeeCen</span></a>
          <nav aria-label="Main navigation" className="lp-nav-links">
            {navLinks.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="lp-nav-actions">
            <button type="button" className="lp-icon-btn" onClick={toggleMotion} disabled={!!reduced} aria-pressed={!animated} aria-label={animated ? "Pause motion" : "Enable motion"} title={reduced ? "Your device asks for reduced motion" : undefined}>
              {animated ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
            <a className="lp-icon-btn" href={githubUrl} target="_blank" rel="noreferrer" aria-label="SeeCen on GitHub"><Github aria-hidden="true" /></a>
            <Link to={demoPath} className="lp-btn lp-btn-primary lp-btn-sm">Open the demo</Link>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button type="button" className="lp-icon-btn lp-menu-btn" aria-label="Open navigation"><Menu aria-hidden="true" /></button>
              </SheetTrigger>
              <SheetContent side="right" className="dark w-[280px] border-white/10 bg-[#0b0b0e] text-white">
                <SheetTitle className="text-white">SeeCen</SheetTitle>
                <SheetDescription className="sr-only">Jump to a section of this page.</SheetDescription>
                <nav aria-label="Mobile navigation" className="mt-6 grid gap-1 text-[17px]">
                  {navLinks.map(([label, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-md px-2 py-3 text-white/80 hover:bg-white/5 hover:text-white">{label}</a>)}
                  <a href={githubUrl} target="_blank" rel="noreferrer" className="rounded-md px-2 py-3 text-white/80 hover:bg-white/5 hover:text-white">GitHub</a>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main>
        <section id="home" ref={heroRef} className="lp-hero">
          <div aria-hidden="true" className="lp-hero-light" />
          <div className="lp-container lp-hero-copy">
            <p className="lp-pill"><span aria-hidden="true" />Open source<i aria-hidden="true">·</i>MIT licensed<i aria-hidden="true">·</i>No signup</p>
            <h1>Every order,<br /><em>from placed to paid.</em></h1>
            <p className="lp-lead">SeeCen is the command center for online sellers in India. It shows what needs you today, catches risky cash orders before they ship, and tells you exactly where your money is.</p>
            <div className="lp-cta-row">
              <Link to={demoPath} className="lp-btn lp-btn-primary">Open the live demo<ArrowRight aria-hidden="true" /></Link>
              <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-btn lp-btn-ghost"><Github aria-hidden="true" />Get the source</a>
            </div>
            <p className="lp-note">A sample store is included. Nothing to install.</p>
          </div>
          <div className="lp-container lp-hero-stage">
            <motion.div className="lp-tilt" style={animated ? { rotateX: tilt, y: lift, scale: grow } : undefined}>
              <ProductStage />
            </motion.div>
            <p className="lp-caption-line">The actual interface, running on synthetic sample data.</p>
          </div>
        </section>

        <section className="lp-facts" aria-label="At a glance">
          <dl className="lp-container">
            {facts.map(fact => <div key={fact.label}><dt>{fact.value}</dt><dd>{fact.label}</dd></div>)}
          </dl>
        </section>

        <section className="lp-section lp-problem" aria-labelledby="lp-problem">
          <div className="lp-container">
            <p className="lp-eyebrow">Why SeeCen exists</p>
            <h2 id="lp-problem">Selling is the easy part.<br /><em>The money is lost afterwards.</em></h2>
            <p className="lp-lead">In the parcels that come back, the failed deliveries nobody chased, and the courier cash that was never counted.</p>
            <ul className="lp-stats">
              {problems.map(item => (
                <li key={item.figure}>
                  <p className="lp-stat-figure">{item.figure}</p>
                  <p className="lp-stat-claim">{item.claim}</p>
                  <p className="lp-stat-detail">{item.detail}</p>
                  <a href={item.source.href} target="_blank" rel="noreferrer" className="lp-source">{item.source.label}<ArrowUpRight aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
            <p className="lp-footnote">Industry estimates from 2026 reports by commerce and logistics firms. Figures vary by source and describe the market, not SeeCen's results.</p>
          </div>
        </section>

        <section id="story" className="lp-story" aria-labelledby="lp-story">
          <div className="lp-container lp-story-head">
            <p className="lp-eyebrow">Follow one order</p>
            <h2 id="lp-story">Six moments where<br /><em>an order makes or loses money.</em></h2>
            <p className="lp-lead">Order SC-1223 is worth ₹9,870. Here is what happens to it, and what SeeCen does at each step.</p>
          </div>
          <Story pinned={animated && !narrow} />
        </section>

        <section id="features" className="lp-section" aria-labelledby="lp-features">
          <div className="lp-container">
            <p className="lp-eyebrow">Built for the working day</p>
            <h2 id="lp-features">Everything a seller touches,<br /><em>in one calm workspace.</em></h2>
            <ul className="lp-bento">
              {features.map(feature => {
                const Tile = TILES[feature.id];
                return (
                  <li key={feature.id} data-tile={feature.id}>
                    <div className="lp-bento-copy"><h3>{feature.title}</h3><p>{feature.body}</p></div>
                    <div className="lp-bento-visual" aria-hidden="true" inert><Tile /></div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section id="open-source" className="lp-section lp-open" aria-labelledby="lp-open">
          <div className="lp-container lp-open-grid">
            <div>
              <p className="lp-eyebrow">Open source</p>
              <h2 id="lp-open">Free, open,<br /><em>and yours to run.</em></h2>
              <p className="lp-lead">No subscription and no lock-in. SeeCen is MIT licensed: read the code, change it, put your own name on it, and keep your data where you want it.</p>
              <ul className="lp-modes">
                {runModes.map(mode => (
                  <li key={mode.name}>
                    <p>{mode.name}<span>{mode.setup}</span></p>
                    <p>{mode.detail}</p>
                  </li>
                ))}
              </ul>
              <div className="lp-cta-row">
                <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-btn lp-btn-primary"><Github aria-hidden="true" />View on GitHub</a>
                <a href={`${githubUrl}/archive/refs/heads/main.zip`} className="lp-btn lp-btn-ghost"><Download aria-hidden="true" />Source ZIP</a>
              </div>
              <p className="lp-links">
                <a href={`${githubUrl}/blob/main/SELF_HOSTING.md`} target="_blank" rel="noreferrer">Self-hosting guide<ArrowUpRight aria-hidden="true" /></a>
                {canInstall && !isStandalone
                  ? <button type="button" onClick={() => void install()}>Install as an app<ArrowUpRight aria-hidden="true" /></button>
                  : <a href={`${githubUrl}/blob/main/INSTALL.md`} target="_blank" rel="noreferrer">Install on Windows, Mac or Linux<ArrowUpRight aria-hidden="true" /></a>}
              </p>
            </div>
            <div>
              <QuickStart />
              <div className="lp-honest">
                <h3>What the demo is, and is not</h3>
                <p>The demo keeps browser-local data: a sample store saved on your device, with backups you can export. Marketplace and courier connections in the demo are simulated, and the AI coach runs on built-in rules. Connecting real services takes your own credentials and setup.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section lp-faq" aria-labelledby="lp-faq">
          <div className="lp-container lp-faq-grid">
            <div>
              <p className="lp-eyebrow">Good to know</p>
              <h2 id="lp-faq">Questions, <em>answered plainly.</em></h2>
            </div>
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

        <section className="lp-close" aria-labelledby="lp-close">
          <div aria-hidden="true" className="lp-close-light" />
          <div className="lp-container">
            <BrandMark className="mx-auto h-12 w-12 rounded-xl" />
            <h2 id="lp-close">See what needs you today.</h2>
            <p className="lp-lead">Open the sample store and look around. It takes about a minute.</p>
            <div className="lp-cta-row">
              <Link to={demoPath} className="lp-btn lp-btn-primary">Open the live demo<ArrowRight aria-hidden="true" /></Link>
              <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-btn lp-btn-ghost"><Github aria-hidden="true" />Star on GitHub</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-brand">
            <a href="#home" className="lp-brand"><BrandMark className="h-6 w-6 rounded-md" /><span>SeeCen</span></a>
            <p>The open-source command center for online sellers.</p>
          </div>
          <nav aria-label="Footer">
            <div><p>Product</p><Link to={demoPath}>Live demo</Link><a href="#story">The story</a><a href="#features">Features</a></div>
            <div><p>Run it</p><a href={`${githubUrl}/blob/main/INSTALL.md`} target="_blank" rel="noreferrer">Install guide</a><a href={`${githubUrl}/blob/main/SELF_HOSTING.md`} target="_blank" rel="noreferrer">Self-hosting</a><a href={`${githubUrl}/archive/refs/heads/main.zip`}>Source ZIP</a></div>
            <div><p>Project</p><a href={githubUrl} target="_blank" rel="noreferrer">GitHub</a><a href={`${githubUrl}/issues`} target="_blank" rel="noreferrer">Report an issue</a><a href={`${githubUrl}/blob/main/LICENSE`} target="_blank" rel="noreferrer">MIT license</a></div>
          </nav>
          <p className="lp-legal">© {new Date().getFullYear()} SeeCen contributors. Sample data on this page is synthetic.</p>
        </div>
      </footer>
    </div>
  );
}
