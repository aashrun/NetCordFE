import { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.jsx';
import GamePlan from './GamePlan.jsx';
import MovementCard from './MovementCard.jsx';
import PatternsCard from './PatternsCard.jsx';
import PredictionCard from './PredictionCard.jsx';
import StyleCard from './StyleCard.jsx';
import TechniqueCard from './TechniqueCard.jsx';

// What brain.json says about both players: game plan, habits, movement, technique. trusted: the names of the shots are
// good enough for it; otherwise only the movement is shown.
export default function Habits({ match, trusted = true, names }) {
  const [brain, setBrain] = useState(null);
  const url = match.artifacts?.brain;
  useEffect(() => {
    if (url) fetch(url).then((r) => r.json()).then(setBrain).catch(() => setBrain(null));
  }, [url]);
  if (!url || !brain?.players) return null;

  const focusSide = match.playerSide || 'near';
  const oppSide = focusSide === 'near' ? 'far' : 'near';
  const focusName = names?.you || 'You';
  const oppName = names?.them || 'Opponent';
  const focus = brain.players[focusSide];
  const opp = brain.players[oppSide];
  const ref = brain.proReference || {};

  const movement = (
    <div className="grid gap-4 lg:grid-cols-2">
      <MovementCard player={focus} name={focusName} reference={ref} colour="you" />
      <MovementCard player={opp} name={oppName} reference={ref} colour="them" />
    </div>
  );
  if (!trusted) return movement;

  return (
    <Tabs defaultValue="plan">
      <TabsList className="mb-4 h-auto w-full flex-wrap justify-start gap-1 rounded-none border-b border-border bg-transparent px-0 py-1">
        <TabsTrigger value="plan">Game plan</TabsTrigger>
        <TabsTrigger value="patterns">Habits</TabsTrigger>
        <TabsTrigger value="movement">Movement</TabsTrigger>
        <TabsTrigger value="technique">Technique</TabsTrigger>
      </TabsList>
      <TabsContent value="plan" className="m-0 grid gap-4 lg:grid-cols-2">
        <GamePlan plan={brain.gamePlan?.[focusSide]} opponentName={oppName} />
        <StyleCard player={opp} name={oppName} colour="them" />
        <PredictionCard player={opp} name={oppName === 'Opponent' ? 'the opponent' : oppName} />
        <PatternsCard player={opp} name={oppName} />
      </TabsContent>
      <TabsContent value="patterns" className="m-0 grid gap-4 lg:grid-cols-2">
        <StyleCard player={focus} name={focusName} colour="you" />
        <PredictionCard player={focus} name={focusName === 'You' ? 'you' : focusName} />
        <div className="lg:col-span-2"><PatternsCard player={focus} name={focusName} /></div>
      </TabsContent>
      <TabsContent value="movement" className="m-0">{movement}</TabsContent>
      <TabsContent value="technique" className="m-0 grid gap-4 lg:grid-cols-2">
        <TechniqueCard player={focus} name={focusName} reference={ref} />
        <TechniqueCard player={opp} name={oppName} reference={ref} />
      </TabsContent>
      <p className="mt-4 text-sm text-muted-foreground">{(brain.quality?.caveats || []).join(' ')}</p>
    </Tabs>
  );
}
