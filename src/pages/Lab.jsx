import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/shared.jsx';
import TrainingCard from '../components/TrainingCard.jsx';
import { PIPELINE_STAGES } from '../lib/testingStages.js';

// Tools for the people who build NetCord. Players never need this page.
export default function Lab() {
  return (
    <>
      <PageHeader title="Lab" sub="For the people who build NetCord: check every step of the reading, and teach it the names of the shots." />
      <h2 className="mb-2 text-lg font-bold text-foreground">Check each step</h2>
      <ol className="mb-10 max-w-3xl rounded-xl border border-border bg-background px-5">
        {PIPELINE_STAGES.map((s) => (
          <li key={s.id} className="border-b border-border last:border-b-0">
            <Link to={`/testing/${s.id}`} className="group flex items-center gap-4 py-3.5">
              <span className="numbers w-5 text-[15px] text-muted-foreground">{s.id}</span>
              <span className="flex-1 text-base font-semibold text-foreground">{s.navLabel}</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ol>
      <div className="max-w-3xl"><TrainingCard /></div>
    </>
  );
}
