import { useRef } from 'react';
import type { ReactNode } from 'react';
import { PublicPageHeader } from '../PublicNavigation';
import buddy from '../assets/ai-buddy-laptop-lockup.png';
import iic from '../assets/section-iic.png';
import iit from '../assets/iitkgp-crest.png';
import { laptopScene, useLaptopScrollAnimation } from './useLaptopScrollAnimation';
import { studentMotion } from './student-motion-art';
import './laptop-collaboration.css';

export function LaptopCollaboration({ image, children, following }: { image: string; children: ReactNode; following: ReactNode }) {
  const story = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const hands = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<HTMLCanvasElement>(null);
  useLaptopScrollAnimation(story, photo, screen, hands, portrait);
  const { imageWidth, imageHeight, width, height, clip, markWidths, centerY } = laptopScene;

  return <div className="laptop-story" ref={story}>
    <div className="laptop-stage">
      <PublicPageHeader onHomepage />
      <section className="landing-hero" aria-labelledby="landing-title">
        <img ref={photo} className="ridgeline-hero-image" src={image} alt="" fetchPriority="high"
          width={imageWidth} height={imageHeight} />
        <div ref={screen} className="laptop-screen" role="img" aria-label="AI Buddy × IIC × IIT Kharagpur"
          style={{ width, height, clipPath: clip }}>
          <img src={buddy} alt="" style={{ width: markWidths[0], top: centerY }} />
          <span className="laptop-cross" aria-hidden="true" style={{ width: markWidths[1], top: centerY }}>×</span>
          <img className="laptop-iic" src={iic} alt="" style={{ width: markWidths[2], top: centerY }} />
          <span className="laptop-cross" aria-hidden="true" style={{ width: markWidths[3], top: centerY }}>×</span>
          <img src={iit} alt="" style={{ width: markWidths[4], top: centerY }} />
        </div>
        <canvas ref={hands} className="laptop-student-layer laptop-student-hands" aria-hidden="true"
          width={studentMotion.hands.width} height={studentMotion.hands.height} />
        <canvas ref={portrait} className="laptop-student-layer laptop-student-portrait" aria-hidden="true"
          width={studentMotion.portrait.width} height={studentMotion.portrait.height} />
        {children}
      </section>
      {following}
    </div>
  </div>;
}
