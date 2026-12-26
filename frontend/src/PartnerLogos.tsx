import iic from './assets/section-iic.png';
import iitKgp from './assets/iitkgp-crest.png';

export function PartnerLogos({ decorative = false }: { decorative?: boolean }) {
  return <span className="partner-logos">
    <img src={iic} alt={decorative ? '' : 'Innovation and Incubation Cell'} width="32" height="32" />
    <img src={iitKgp} alt={decorative ? '' : 'IIT Kharagpur'} width="32" height="32" />
  </span>;
}
