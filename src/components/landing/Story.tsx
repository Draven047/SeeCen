import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { chapters } from './content';
import { captionOpacity, chapterStop, chapterTrack, panelPose } from './motion';
import { StoryPanel } from './panels';

const COUNT = chapters.length;

/** One panel in the stack, placed in depth by its distance from the chapter in view. */
function DepthPanel({ index, track }: { index: number; track: MotionValue<number> }) {
  const pose = (value: number) => panelPose(index - value);
  const x = useTransform(track, value => pose(value).x);
  const y = useTransform(track, value => pose(value).y);
  const z = useTransform(track, value => pose(value).z);
  const rotateX = useTransform(track, value => pose(value).rotateX);
  const opacity = useTransform(track, value => pose(value).opacity);
  // Panels behind the one in view dim slightly, like objects further from a light.
  const shade = useTransform(track, value => Math.min(0.5, Math.max(0, index - value) * 0.2));
  const visibility = useTransform(opacity, value => (value <= 0.01 ? 'hidden' : 'visible'));
  return (
    <motion.div className="lp-depth-panel" style={{ x, y, z, rotateX, opacity, visibility, zIndex: COUNT - index }}>
      <StoryPanel id={chapters[index].id} />
      <motion.div aria-hidden="true" className="lp-depth-shade" style={{ opacity: shade }} />
    </motion.div>
  );
}

function Caption({ index, track }: { index: number; track: MotionValue<number> }) {
  const opacity = useTransform(track, value => captionOpacity(index, value));
  const y = useTransform(track, value => (value - index) * -28);
  const pointerEvents = useTransform(opacity, value => (value > 0.6 ? 'auto' : 'none'));
  const chapter = chapters[index];
  return (
    <motion.div className="lp-caption" style={{ opacity, y, pointerEvents }}>
      <p className="lp-step"><span>{String(index + 1).padStart(2, '0')}</span>{chapter.step}</p>
      <h3>{chapter.title}</h3>
      <p>{chapter.body}</p>
      <Link to={chapter.path} className="lp-text-link">{chapter.cta}<ArrowRight aria-hidden="true" /></Link>
    </motion.div>
  );
}

/**
 * Desktop: the section pins while six product panels travel through depth,
 * one chapter per stretch of scroll. Scrolling stays native; the page is
 * never taken over.
 */
function PinnedStory() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const track = useTransform(scrollYProgress, value => chapterTrack(value, COUNT));
  const fill = useTransform(track, value => `${(value / (COUNT - 1)) * 100}%`);
  const sway = useTransform(scrollYProgress, [0, 1], [-15, -9]);
  useMotionValueEvent(track, 'change', value => setActive(Math.round(value)));

  const jump = (index: number) => {
    const node = ref.current;
    if (!node) return;
    const top = node.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + chapterStop(index, COUNT) * (node.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  return (
    <div ref={ref} className="lp-story-track" style={{ height: `${COUNT * 85 + 100}vh` }}>
      <div className="lp-story-pin">
        <div className="lp-container lp-story-grid">
          <div className="lp-story-copy">
            <ol className="lp-rail" aria-label="Chapters of the order's journey">
              <span aria-hidden="true" className="lp-rail-line"><motion.span style={{ height: fill }} /></span>
              {chapters.map((chapter, index) => (
                <li key={chapter.id}>
                  <button type="button" onClick={() => jump(index)} aria-current={active === index ? 'step' : undefined} data-done={index < active || undefined}>
                    <span aria-hidden="true" className="lp-rail-dot" />{chapter.step}
                  </button>
                </li>
              ))}
            </ol>
            <div className="lp-captions">
              {chapters.map((chapter, index) => <Caption key={chapter.id} index={index} track={track} />)}
            </div>
          </div>
          <div className="lp-depth" aria-hidden="true">
            <motion.div className="lp-depth-world" style={{ rotateY: sway }}>
              {chapters.map((chapter, index) => <DepthPanel key={chapter.id} index={index} track={track} />)}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Phones, paused motion and reduced motion: the same six chapters, in order, standing still. */
function StackedStory() {
  return (
    <ol className="lp-container lp-stacked">
      {chapters.map((chapter, index) => (
        <li key={chapter.id}>
          <div className="lp-stacked-copy">
            <p className="lp-step"><span>{String(index + 1).padStart(2, '0')}</span>{chapter.step}</p>
            <h3>{chapter.title}</h3>
            <p>{chapter.body}</p>
            <Link to={chapter.path} className="lp-text-link">{chapter.cta}<ArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="lp-stacked-panel" aria-hidden="true"><StoryPanel id={chapter.id} /></div>
        </li>
      ))}
    </ol>
  );
}

export function Story({ pinned }: { pinned: boolean }) {
  return pinned ? <PinnedStory /> : <StackedStory />;
}
