// Three hero options for the landing page. Each is clean and flat: solid
// brand colours, solid text, the real product as the picture.

import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, GithubLogo } from '@phosphor-icons/react';
import { TodayQueue } from '@/components/hub/TodayQueue';
import { MoneyRail } from '@/components/hub/MoneyRail';
import { demoPath, facts, githubUrl } from './content';
import { ProductStage } from './ProductStage';
import { sampleCash, sampleTasks } from './fixtures';
import { Magnetic } from './fx';

export type HeroOption = 'a' | 'b' | 'c';
export const HERO_OPTIONS: { key: HeroOption; name: string; note: string }[] = [
  { key: 'a', name: 'Editorial', note: 'Big type, product below' },
  { key: 'b', name: 'Centred product', note: 'Headline over the live Hub' },
  { key: 'c', name: 'Split', note: 'Promise left, work queue right' },
];

const EASE = [0.16, 1, 0.3, 1] as const;
const rise = (still: boolean, delay = 0) => (still ? {} : {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

const LEAD = 'The command center for online sellers in India. See what needs you today, catch risky cash orders before they ship, and know exactly where your money is.';

function Ctas({ still, centred = false }: { still: boolean; centred?: boolean }) {
  return (
    <div className={centred ? 'lp-cta-row lp-cta-centre' : 'lp-cta-row'}>
      <Magnetic still={still}>
        <Link to={demoPath} className="lp-pill-btn lp-pill-orange lp-pill-lg">Open the live demo<span className="lp-pill-orb"><ArrowRight weight="bold" aria-hidden="true" /></span></Link>
      </Magnetic>
      <a href={githubUrl} target="_blank" rel="noreferrer" className="lp-pill-btn lp-pill-line lp-pill-lg"><GithubLogo weight="fill" aria-hidden="true" />Get the source</a>
    </div>
  );
}

function Chip() {
  return <p className="lp-chip"><span aria-hidden="true" />Open source<i aria-hidden="true">/</i>MIT licensed<i aria-hidden="true">/</i>No signup</p>;
}

/** A. Editorial: the promise set large, the product rising beneath it. */
export function HeroEditorial({ still }: { still: boolean }) {
  return (
    <div className="lp-ha">
      <div className="lp-container">
        <motion.div {...rise(still)}><Chip /></motion.div>
        <motion.h1 className="lp-ha-title" {...rise(still, 0.05)}>
          Every order, <span className="lp-muted">from placed to</span> <span className="lp-accent">paid.</span>
        </motion.h1>
        <div className="lp-ha-row">
          <motion.p className="lp-hero-lead" {...rise(still, 0.15)}>{LEAD}</motion.p>
          <motion.div {...rise(still, 0.22)}>
            <Ctas still={still} />
            <p className="lp-hero-note">A sample store is included. Nothing to install.</p>
          </motion.div>
        </div>
      </div>
      <motion.div className="lp-ha-stage" {...rise(still, 0.3)}>
        <div className="lp-container"><ProductStage /></div>
      </motion.div>
    </div>
  );
}

/** B. Centred: a calm headline, then the live Hub on a flat indigo block. */
export function HeroCentred({ still }: { still: boolean }) {
  return (
    <div className="lp-hb">
      <div className="lp-container lp-hb-copy">
        <motion.div {...rise(still)}><Chip /></motion.div>
        <motion.h1 className="lp-hb-title" {...rise(still, 0.05)}>
          Every order,<br /><span className="lp-muted">from placed to paid.</span>
        </motion.h1>
        <motion.p className="lp-hero-lead" {...rise(still, 0.15)}>{LEAD}</motion.p>
        <motion.div {...rise(still, 0.22)}><Ctas still={still} centred /></motion.div>
        <motion.p className="lp-hero-note" {...rise(still, 0.26)}>A sample store is included. Nothing to install.</motion.p>
      </div>
      <motion.div className="lp-container" {...rise(still, 0.32)}>
        <div className="lp-hb-block"><ProductStage /></div>
      </motion.div>
    </div>
  );
}

const OUTCOMES = [
  { tone: 'orange', title: 'Know what needs you today', body: 'One ranked queue across orders, deliveries, cash and stock.' },
  { tone: 'indigo', title: 'Stop returns before they ship', body: 'Risky cash orders are flagged and confirmed on WhatsApp.' },
  { tone: 'ink', title: 'See where your money is', body: 'What each courier collected, paid out and still owes you.' },
] as const;

/** C. Split: the promise and three outcomes, beside the real work queue. */
export function HeroSplit({ still }: { still: boolean }) {
  return (
    <div className="lp-hc">
      <div className="lp-container lp-hc-grid">
        <div className="lp-hc-copy">
          <motion.div {...rise(still)}><Chip /></motion.div>
          <motion.h1 className="lp-hc-title" {...rise(still, 0.05)}>
            Every order, from placed to <span className="lp-accent">paid.</span>
          </motion.h1>
          <motion.p className="lp-hero-lead" {...rise(still, 0.12)}>{LEAD}</motion.p>
          <motion.ul className="lp-hc-outcomes" {...rise(still, 0.18)}>
            {OUTCOMES.map((item, index) => (
              <li key={item.title}>
                <span className={`lp-hc-mark lp-hc-${item.tone}`} aria-hidden="true">{index + 1}</span>
                <span><b>{item.title}</b>{item.body}</span>
              </li>
            ))}
          </motion.ul>
          <motion.div {...rise(still, 0.24)}><Ctas still={still} /></motion.div>
        </div>
        <motion.div className="lp-hc-visual" aria-hidden="true" inert {...rise(still, 0.2)}>
          <div className="lp-hc-panel" />
          <div className="light-scope lp-hc-queue"><TodayQueue tasks={sampleTasks} inert limit={5} /></div>
          <div className="light-scope lp-hc-cash"><MoneyRail inert outstanding={sampleCash.outstanding} buckets={sampleCash.buckets} payoutsDue={6571} payoutCount={1} disputes={{ count: 1, amount: 120 }} /></div>
        </motion.div>
      </div>
      <div className="lp-container">
        <dl className="lp-hc-facts">
          {facts.map(fact => <div key={fact.label}><dt>{fact.value}</dt><dd>{fact.label}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}

export const HEROES: Record<HeroOption, ComponentType<{ still: boolean }>> = { a: HeroEditorial, b: HeroCentred, c: HeroSplit };
