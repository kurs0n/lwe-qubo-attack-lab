# LWE → QUBO Interactive Article — Final Text Snapshot

All sections below are applied in the React components with zero em-dashes (`—`) and plain, direct technical phrasing.

---

## S1 — Title & Opening (`App.tsx`)

**Title & Subtitle:**
> Attacking Learning With Errors via QUBO Optimization
> How a little bit of noise protects post-quantum encryption, and what happens when we try to break it by turning it into an optimization problem.

**S1-P1:**
> Looking at the latest headlines around cryptographic security, it's fair to ask whether today's internet is really safe, and for how much longer. Rapid progress in quantum computing, increasingly sped up by AI-assisted research, raises real questions about how long today's public-key encryption will hold up. The next generation of algorithms is post-quantum cryptography, built in large part around Learning With Errors (LWE). In its full form, it powers modern standards like ML-KEM (formerly CRYSTALS-Kyber). The core idea behind it is surprisingly simple: hide a secret inside linear equations by adding a small amount of noise.

**S1-P2:**
> In this article, we'll tackle a simplified version of that problem. Full LWE is built around the equation As + e ≡ b (mod q), which is used in asymmetric cryptography, where (A, b) serves as the public key and s stays private. Here, we'll drop the modular arithmetic and keep the secret small and binary, working directly with As + e = b so we can actually see every bit and every valley. From there, we'll rewrite the problem as a QUBO matrix, treat recovering the key as finding the lowest point on an energy landscape, and watch different solvers search for it.

---

## S2 — What goes into one observation? (`ObservationPreview.tsx`)

**S2-P1 (above widget):**
> Before we try to break anything, let's see how an LWE instance is actually built. Think of the public matrix A as a grid of known weights, and the secret bits s as switches sitting on top of its columns. Flip a bit to 1 and its column lights up, adding its numbers into each row's weighted sum As; leave it at 0 and that column is skipped. Before publishing the result as b, we nudge each sum slightly with a tiny, hidden error from e. Try toggling a few bits of s below and dragging the noise slider to see how b reacts.

**S2-P2 (below widget):**
> Leave the noise at 0, and there isn't much of a secret at all: As = b is just an ordinary system of linear equations that Gaussian elimination solves immediately, even for large matrices. As soon as you move that slider above 0, that falls apart. Each number in b is now slightly off, and an attacker looking only at A and b has no way to separate the real signal from the hidden error in e. Direct linear algebra stops working, so to recover s we need a different approach.

---

## S3 — Turning guessing into a score (`GuessScore.tsx`)

**S3-P1 (above widget):**
> Now look at the problem from the attacker's side. You are given the public matrix A and the noisy observations b, while the true secret s stays hidden. You can't invert the equation directly, so instead you test a candidate guess s_hat: multiply A*s_hat to see what it predicts, subtract the real b row by row, square each difference so positive and negative misses don't cancel out, and add them up. That single sum is our energy: E(s_hat) = ||A*s_hat - b||^2 = sum_i (A*s_hat - b)_i^2. The closer a guess comes to matching the observations, the lower its energy drops.

**S3-P2 (below widget):**
> Try flipping the bits of s_hat above until the energy gets as low as possible. Even when you find the best guess, the score bottoms out at 3, not 0. When s_hat matches the true secret s bit for bit, the hidden noise still separates A*s_hat from b by -e, leaving a floor of ||e||^2 = 1^2 + (-1)^2 + 0^2 + 1^2 = 3. As long as the noise stays small, though, the true secret still has the lowest score. Cracking the key now comes down to finding the guess with the lowest energy.

---

## S4 — Seeing every possibility at once (`CandidateEnergies.tsx`)

**S4-P1:**
> With only four bits in the secret, there are just 2^4 = 16 possible keys, which is small enough to score every single one at once. Below is the full search space for the same problem. Click any card to inspect its squared differences, switch the order from Binary to Search to sort by energy, and toggle E_min to highlight the winner at 3.

---

## S5 — Why brute force hits a wall (`SearchSpace.tsx`)

**S5-P1 (above widget):**
> Checking 16 candidates is easy, but that doesn't last once the secret gets longer. Every extra bit you add to s doubles the number of candidates, turning n bits into 2^n possibilities. Drag the slider below to see how fast the grid grows. At 12 bits, you already have 4,096 tiles. Past that, each tile has to represent multiple secrets at once, reaching over a million per tile at 32 bits. Real post-quantum keys are hundreds of bits long, far beyond what any computer can enumerate.

**S5-P2 (below widget):**
> When checking every candidate is out of the question, we need algorithms that search for good solutions without visiting the whole space. Classical heuristics like simulated annealing and tabu search, as well as quantum-inspired optimizers, are built for this, as long as we write the problem in a format they accept. For binary optimization, that standard format is QUBO.

---

## S6 — Rewriting the attack as QUBO (`QuboScore.tsx`)

**S6-P1:**
> QUBO stands for Quadratic Unconstrained Binary Optimization: minimize a quadratic score over binary variables, with everything packed into a single square matrix Q. Our energy formula is already almost there. Expand the squared norm the same way you would expand (x - y)^2:
> ||A*s_hat - b||^2 = s_hat^T (A^T A) s_hat - 2 (A^T b)^T s_hat + b^T b
> Look at the three pieces. First, b^T b doesn't depend on s_hat at all. It is just a constant offset (150 in our example) that shifts every guess by the same amount without changing which one wins. Second, because every bit is 0 or 1, squaring it does nothing: s_hat_i^2 = s_hat_i. That lets us fold the linear -2(A^T b)_i s_hat_i terms directly onto the diagonal of Q, and combine each symmetric off-diagonal pair (A^T A)_ij and (A^T A)_ji into the upper triangle:
> Q_ii = (A^T A)_ii - 2(A^T b)_i, Q_ij = 2(A^T A)_ij (i < j)

**S6-P2:**
> With that, the entire attack collapses into E(s_hat) = s_hat^T Q s_hat + b^T b. In the matrix below, switching a bit s_hat_i to 1 activates its diagonal cell Q_ii (pulling the energy down), while switching on two bits also activates their coupling cell Q_ij (penalizing overshooting b). Toggle any guess below and compare the total with Score a guess above. It gives the exact same energy every time.

---

## S7 — Mapping the search space (`ExhaustiveSearch.tsx`)

**S7-P1:**
> Before running heuristics on Q, it helps to see what the search space looks like. Most binary solvers explore by flipping one bit at a time, so instead of listing candidates in a flat row, we can fold them onto a 2D grid using a Gray code, an ordering where neighboring cells differ by just a single bit. Now blue pockets mark low-energy valleys and red patches mark high-energy peaks.

**S7-P2:**
> Our baseline is exhaustive search (brute force): start at one corner, step through every single candidate, and remember the lowest energy E_min seen along the way. For small secrets (n <= 16), it is guaranteed to find the true global optimum, which makes it our ground truth for testing smarter solvers. Scrub the slider on the left, then switch between 4, 6, and 8 bits on the right. Notice how it has to check every high-energy region one by one just to be certain it didn't miss anything.

---

## S8 — Escaping traps with randomness (`AnnealingLandscape.tsx`)

**S8-P1:**
> Turn that 2D grid into a 3D surface where height represents energy, and the problem becomes clear. The landscape isn't one smooth bowl; it is full of ridges and false valleys. A simple greedy solver that only accepts downhill bit flips will slide into the nearest dip and stop there, stuck in a local minimum that isn't the real secret.

**S8-P2:**
> Simulated annealing is inspired by metallurgy: heat a material up, then cool it slowly. From a random starting guess, the solver proposes flipping one bit at a time. Any move that lowers energy (Delta E <= 0) is always accepted. Moves that go uphill (Delta E > 0) can still be accepted, with probability P(accept) = e^(-Delta E / T). While the temperature T is high, even steep climbs get accepted often enough to escape local traps. As T cools, uphill moves become rare and the search settles into a deep valley. Because a 6-bit state has 6 single-bit neighbors (more than the 4 adjacent cells on a flat grid), flips to non-adjacent cells are drawn as arcs over the surface.

**S8-P3:**
> Press play to watch the annealer search, or drag the slider beside the landscape to step through its moves one at a time. The slider underneath turns the view.

---

## S9 — Escaping traps with memory (`TabuLandscape.tsx`)

**S9-P1:**
> Randomness isn't the only way out of a local minimum. Tabu search uses short-term memory instead. From a starting guess, it checks every single-bit flip at once and takes the best allowed move, even if every allowed option goes uphill. To stop the search from immediately stepping back into the valley it just left, the bit it flipped goes onto a tabu list, locking it out for a fixed number of moves called the tenure.

**S9-P2:**
> There is one exception, called aspiration: if flipping a locked bit would beat the lowest energy seen so far in the run, the solver overrides the lock and takes it anyway. Step through the search below to see every flip it evaluates on the surface (faint lines were passed over, dashed lines were tabu) and watch the timeline underneath track which bits are locked at each move. On the default 6-bit board, you can see it climb out of a local minimum and trigger an aspiration override.

---

## S10 — Finding the minimum isn't always finding the secret (`App.tsx`)

**S10-P1:**
> It is worth separating two different outcomes here. Every solver on this page minimizes the QUBO energy ||A*s_hat - b||^2, not the distance to the hidden key directly. When the noise e is small, the true secret s sits at the lowest point, so finding the global minimum recovers s. If the noise gets large enough, however, a wrong candidate s_hat can end up closer to b than the true secret did. In that case, even an exact brute-force solver finds the global minimum and still returns the wrong key.

**S10-P2:**
> That brings us back to real-world post-quantum cryptography. Standards like ML-KEM don't just scale the secret up to hundreds of dimensions; they also use non-binary secrets and perform every operation modulo a prime q. Wrapping values around a modulus breaks plain Euclidean distance ||A*s_hat - b||^2 altogether, because two numbers that look far apart as integers can sit right next to each other on the clock face. Still, working with a small binary version makes the core mechanism easy to see. Adding a small amount of noise turns straightforward linear algebra into a hard combinatorial search problem, where brute force quickly runs out of steam and heuristic solvers have to navigate a landscape full of local traps.
