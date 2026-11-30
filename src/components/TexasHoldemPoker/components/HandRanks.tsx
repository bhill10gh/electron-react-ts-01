export default function HandRanks() {
  return (
    <>
      <div className="max-w-3xl mx-auto rounded-xl bg-slate-900 p-6 text-white">
        <h2 className="mb-2 text-3xl font-bold text-center">
          Poker Hand Rankings
        </h2>

        <p className="mb-6 text-center text-slate-400">
          Texas Hold'em • Highest to Lowest
        </p>

        <div className="space-y-3">
          <div className="flex items-center gap-4 rounded-lg bg-amber-500/20 p-4 border border-amber-400">
            <span className="text-2xl font-bold text-amber-400">1</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Royal Flush</h3>
              <p className="text-sm text-slate-300">
                A, K, Q, J, 10 — all the same suit
              </p>
            </div>
            <div className="text-2xl font-bold">
              <span className="text-red-400">♥</span>
              <span style={{ color: "black" }}>♠</span>
              <span className="text-red-400">♦</span>
              <span className="text-red-400" style={{ color: "black" }}>
                ♣
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">2</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Straight Flush</h3>
              <p className="text-sm text-slate-300">
                Five consecutive cards of the same suit
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400">9♥ 8♥ 7♥ 6♥ 5♥</span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">3</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Four of a Kind</h3>
              <p className="text-sm text-slate-300">
                Four cards of the same rank
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                Q♠ Q♥ Q♦ Q♣
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">4</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Full House</h3>
              <p className="text-sm text-slate-300">
                Three of a kind plus a pair
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                J♠ J♥ J♦ 8♣ 8♥
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">5</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Flush</h3>
              <p className="text-sm text-slate-300">
                Five cards of the same suit, not consecutive
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400">A♥ J♥ 8♥ 5♥ 2♥</span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">6</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Straight</h3>
              <p className="text-sm text-slate-300">
                Five consecutive cards of mixed suits
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                10♠ 9♥ 8♦ 7♣ 6♠
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">7</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Three of a Kind</h3>
              <p className="text-sm text-slate-300">
                Three cards of the same rank
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                7♠ 7♥ 7♦ K♣ 4♠
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">8</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Two Pair</h3>
              <p className="text-sm text-slate-300">Two different pairs</p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                K♠ K♥ 4♦ 4♣ 9♠
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">9</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">One Pair</h3>
              <p className="text-sm text-slate-300">
                Two cards of the same rank
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                A♠ A♥ 10♦ 6♣ 3♠
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-lg bg-slate-800 p-4">
            <span className="text-2xl font-bold text-amber-400">10</span>
            <div className="flex-1">
              <h3 className="font-bold text-lg">High Card</h3>
              <p className="text-sm text-slate-300">
                No pair or other qualifying hand
              </p>
            </div>
            <div className="text-xl">
              <span className="text-red-400" style={{ color: "black" }}>
                A♠ J♥ 8♦ 5♣ 2♠
              </span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">
          When players have the same hand type, compare the highest relevant
          cards and then kickers.
        </p>
      </div>
    </>
  );
}
