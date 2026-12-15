import type { Card } from "../types/blackjack";
import PlayingCard from "./PlayingCard";

interface PlayerHandProps {
  cards: Card[];
  score: number;
  title: string;
  active?: boolean;
  bet?: number;
  complete?: boolean;
}

export default function PlayerHand({
  cards,
  score,
  title,
  active = false,
  bet,
  complete = false,
}: PlayerHandProps) {
  return (
    <div
      className={`flex flex-col items-center gap-4 rounded-xl px-4 py-3 ${
        active ? "ring-2 ring-yellow-400 bg-black/20" : ""
      } ${complete && !active ? "opacity-75" : ""}`}
    >
      <h2 className="text-xl font-bold text-white">
        {title}
        {bet !== undefined && (
          <span className="ml-2 text-sm font-normal text-yellow-200">
            (${bet})
          </span>
        )}
      </h2>

      <div className="flex flex-wrap justify-center gap-2">
        {cards.map((card) => (
          <PlayingCard key={card.id} card={card} />
        ))}
      </div>

      <div className="text-white text-lg font-semibold">Score: {score}</div>
    </div>
  );
}
