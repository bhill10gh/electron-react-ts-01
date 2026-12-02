interface Props {
  onNewGame: () => void;
  onUndo: () => void;
  canUndo: boolean;
}

export default function GameHeader({ onNewGame, onUndo, canUndo }: Props) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold">♠ Solitaire</h1>
        <p className="text-emerald-200 text-sm mt-1">
          Classic Klondike Card Game
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:cursor-not-allowed
            disabled:opacity-40 text-white font-bold px-5 py-3 rounded-lg"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onNewGame}
          className="bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-bold px-5 py-3 rounded-lg"
        >
          New Game
        </button>
      </div>
    </div>
  );
}
