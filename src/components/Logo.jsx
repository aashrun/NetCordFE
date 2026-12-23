import { cn } from '../lib/utils.js';

// The lime logo. On light pages and on paper it gets darker, or nobody could read it.
export default function Logo({ className }) {
  return <img src="/NetCord-Logo.png" alt="NetCord" className={cn('logo object-contain', className)} />;
}
