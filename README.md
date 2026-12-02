# EloCraft — Personal Chess Coach & Training Studio

**EloCraft** is a clean, 100% browser-powered chess coaching website designed strictly for legitimate chess improvement (e.g., climbing your rating on Chess.com). It runs **Stockfish 18 NNUE WebAssembly** directly in your browser—requiring zero backend servers and deploying effortlessly as a static site on **GitHub Pages**.

## Key Features

- **Play with Coach (400–2800 ELO Sparring Bot)**
  - Play against 6 human-calibrated sparring personas (*Leo 450*, *Maya 850*, *Viktor 1200*, *Sofia 1550*, *Coach Anton 1950*, and *Stockfish Max 2600*) or enable **Auto-Adjusting ELO**.
  - **Real-Time Move Grading & Plain-English Explanations**: Every move is evaluated (`Brilliant`, `Great`, `Best`, `Book`, `Good`, `Inaccuracy`, `Mistake`, `Blunder`) with clear tactical and positional coaching.
  - **Blunder Guard**: Catches mistakes immediately and lets you take back & find the right move yourself before the bot replies.
  - **3-Stage Socratic Hints & Threat Radar**: Progressive hints (*Concept Nudge → Highlight Piece → Best Move Arrow*) plus Focus Mode (hide the evaluation bar to simulate real Chess.com games).
- **Chess.com Completed Game Review**
  - Enter any Chess.com username to fetch recent **completed** public games (or paste any PGN / pick a 1-click sample game).
  - Full Stockfish 18 Accuracy %, Estimated Performance Rating, interactive Advantage Timeline graph, and **1-Click "Drill My Mistakes"**.
- **Blunder Clinic (Personal Mistake Bank + Rating-Climber Patterns)**
  - Automatically saves mistakes from your sparring games and Chess.com game reviews into your personal Mistake Bank, alongside curated tactical & anti-trap drills (*Scholar's Mate Defense*, *Two Knights Defense*, *Royal Forks*, *Back-Rank Mates*, *King+Pawn Opposition*).
- **Opening Lab**
  - Interactive move-by-move repertoire courses for White and Black with plain-English explanations of *why* each move is played, Memory Test mode, and **1-click "Spar vs. Coach Bot from Here"**.

## Publishing on GitHub Pages (2-Click Setup)

This repository includes an automated workflow at `.github/workflows/deploy.yml` and uses relative asset paths (`base: './'`) so it works out-of-the-box on GitHub Pages (`https://<username>.github.io/<repo>/`).

1. Push / merge this branch to `main`.
2. On GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. The **Deploy to GitHub Pages** workflow will automatically build the static `dist/` bundle (including Stockfish 18 Lite Single-Threaded WASM) and publish your live website URL.

## Local Development

```bash
npm install
npm run dev
```

To build the static production site (`./dist`):

```bash
npm run build
```

## Fair Play Notice

EloCraft is built strictly for training, sparring, opening study, and post-game analysis of finished games. Never use any chess engine or external assistance during live online games.
