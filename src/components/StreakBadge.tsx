import { motion } from "framer-motion";
import { Flame } from "lucide-react";

interface Props {
  streak: number;
  /** Small inline chip (e.g. next to a heading) instead of a card. */
  compact?: boolean;
}

export default function StreakBadge({ streak, compact }: Props) {
  if (streak <= 0) return null;
  if (compact) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-500"
        title={`${streak}-day logging streak`}
      >
        <Flame className="h-3 w-3" /> {streak}
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="vault-card p-4 flex items-center gap-3"
    >
      <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
        <Flame className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm font-bold text-foreground">{streak} Day Streak!</p>
        <p className="text-xs text-muted-foreground">Keep logging to build your streak</p>
      </div>
    </motion.div>
  );
}
