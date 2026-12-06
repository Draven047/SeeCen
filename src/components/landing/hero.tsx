// The landing hero: the promise set large in solid type, the live Hub rising
// beneath it. Flat brand colours, no gradient text.

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, GithubLogo } from '@phosphor-icons/react';
import { demoPath, githubUrl } from './content';
import { ProductStage } from './ProductStage';
import { Magnetic } from './fx';

const EASE = [0.16, 1, 0.3, 1] as const;
const rise = (still: boolean, delay = 0) => (still ? {} : {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

const LEAD = 'The command center for online sellers in India. See what needs you today, catch risky cash orders before they ship, and know exactly where your money is.';

function Ctas({ still }: { still: boolean }) {
  return (
    <div className="lp-cta-row">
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

export function Hero({ still }: { still: boolean }) {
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
