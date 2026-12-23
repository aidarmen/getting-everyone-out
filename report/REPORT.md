---
title: "Getting everyone out: agents that learn which door to take"
subtitle: "SIS final report, swarm / multi-agent simulation track"
author: "Aidar Batyrbekov, Karlygash Ussen"
header-includes:
  - \usepackage{float}
  - \floatplacement{figure}{H}
  - \usepackage{needspace}
---

## 1. Problem

When a room must be emptied fast, most people run to the nearest door. That door jams while
another one stays half empty. In The Station nightclub fire (2003) about two-thirds of the 440
people went for the main entrance and 100 died (NIST NCSTAR 2). In our 2-door hall the nearest-door
rule sends 67.9 % of 200 people to one door.

We let every person in a simulated room learn with Q-learning which door to take, and we measure
the seconds until the room is empty. Then we test the same agents in buildings with stairs, with
fire and smoke, herding and groups, and in random layouts, and we compare them with 15 other door
rules, among them 4 other learning models.

Why AI: the best door for one person depends on what the other 200 people do, and that changes
every second. A fixed rule such as "go to the nearest door" sends everyone the same way. Q-learning
lets each person learn from trial and error when it pays to walk further to a shorter queue. We use
a table, not a neural network, so we can print what the agents learned and explain it.

The browser demo (`demo/index.html`, opens offline) runs the same model: place furniture, lock a
door, start a fire, or train a table in the browser.

## 2. Simulator

The grid is our own NumPy code (section 2 of `evacuation.ipynb`). One cell is 0.4 m and one step is 0.3 s, so people walk
at 1.33 m/s. Each step a person moves to a free neighbour cell, preferring cells closer to their
door. If two people want the same cell, both stay with chance 0.3 (friction, Kirchner et al. 2003).
Furniture is random blocks; in training they cover 0, 5 or 10 % of the floor. Stairs are slow corridors: on a stair
cell a person steps only with chance 0.4.

We tuned two numbers and checked the rest against data we did not tune on:

| Check | Our model | Real data |
|--------------------|----------|----------|
| Door flow, 0.8 to 1.6 m doors (tuned) | 1.29 to 1.35 people/s/m | 1.33 (IMO limit) |
| Walking down stairs (tuned) | 0.49 m/s | 0.44 to 0.47 m/s (NIST TN 1839 drills) |
| Door flow, 2.0 and 2.4 m doors | 1.32 and 1.33 people/s/m | 1.3 (SFPE) to 1.9 (Jülich lab) |
| Close 2 of 4 doors, 400 people (IMO test 9) | 107.1 s to 198.8 s, ratio 1.86 | about 2 |

![Door flow against door width, 100 people](../figures/fig_validation.png){width=55%}

## 3. Agent

Every person estimates how long it takes to leave through each door: walking distance plus the
number of people ahead of them divided by how fast that door lets people out. Call it the
estimated exit time.

- **Actions:** go to the door with the best or the second-best estimated exit time. A person decides every 5 steps.
- **State (84):** the gap in estimated time between the two best doors (7 bins), whether I am heading to the best door, my distance to my door (near / mid / far), and whether anyone is ahead of me at the best door.
- **Reward:** −1 for every step inside.
- **Learning:** Q-learning with one table shared by everyone, α = 0.1, no discount, softmax exploration. 500 episodes, 5 seeds.

| Trained on | Never in training, only tested |
|------------------------|------------------------|
| hall2, hall3 and lroom, with new random furniture every episode, 50 to 400 people | 6 other rooms, 3 buildings with stairs, 2 halls with 6 and 8 doors, fire and smoke, a door that closes, locked doors, herding, groups, slow people, 60 random rooms |

We compare it with three rules that do not learn: random door, nearest door, and best-response
(always go to the door with the smallest estimated exit time, Ehtamo et al. 2010). The lower bound
lets every door work at its average speed from the moment the first person can reach it, and the
farthest person still has to walk. Because a door lets people out by chance, a lucky run can beat
it: 33 of the 47 880 runs in section 4 did, by at most 4.0 s.

\needspace{22\baselineskip}

Four design choices make one shared table work:

| Simple choice | Our choice | Why |
|------------------|------------------|------------------|
| A person leaves as soon as they reach a door | A door cell lets its person out with chance 0.18 per step | Otherwise a door passes 8.3 people/s/m instead of about 1.3, and no queues form |
| Discount 0.95 per step | No discount, update over the real time between decisions | With discount 0.95 a 30 s wait and a 60 s wait look almost the same |
| ε-greedy, everyone decides at the same step | Softmax, each person on their own step | With one shared table everyone switches door at the same moment |
| Distance and crowd near the 2 closest doors | Gap in estimated exit time and "anyone ahead of me" | A crowd count does not say how fast a door empties |

\needspace{20\baselineskip}

We trained a simple design and three in-between designs, 5 seeds each, and tested them on the
same 57 room and crowd-size pairs (section 4, 30 starts). The first one is the final design without
"anyone ahead of me"; the two rows starting with "..." change one more thing in it:

| Design | Mean seconds until empty | Runs not empty after 5000 steps |
|--------------------|-------|-------|
| Best-response rule | 81.3 | 0 of 1710 |
| Final Q-learning | 83.9 | 0 of 8550 |
| Final without "anyone ahead of me" | 88.4 | 7 of 8550 |
| ... and nearer / farther door as actions | 94.8 | 20 of 8550 |
| ... and ε-greedy instead of softmax | 99.2 | 0 of 8550 |
| Simple design (distance and crowd as state, discount 0.95, ε-greedy, everyone decides at once) | 97.9 | 0 of 8550 |
| Nearest door | 105.1 | 0 of 1710 |

Without "anyone ahead of me", a person alone in the room cannot tell that the second door is free
for them too, and can switch between two doors until the 5000-step limit.

## 4. Results in single rooms

Learning is fast. Every 25 episodes we freeze the table and test it on 9 fixed starts with 200
people. The frozen table needs 225.3 s when it is empty, 102.8 s after 25 episodes and 89.4 s after 500;
the 5 seeds end between 86.3 and 93.3 s. Nearest door needs 112.0 s and best-response 86.9 s on the
same test.

![Learning curves of the frozen table, final design and the other designs, 5 seeds](../figures/fig_learning.png){width=52%}

\needspace{26\baselineskip}

We tested 9 rooms, 6 of which were never used in training, with 30 starts each. Seconds until empty:

| Room | People | Nearest | Random | Best-resp. | Q-learning | Q 95 % CI | Lower bound |
|--------------|----|----|----|----|----|------|----|
| hall2 (train) | 200 | 128.9 | 103.2 | 95.3 | 100.6 | 96.7–104.5 | 84.0 |
| hall3 (train) | 200 | 91.6 | 80.8 | 67.9 | 68.1 | 67.5–68.8 | 56.2 |
| pillar (test) | 200 | 137.4 | 126.4 | 101.7 | 106.6 | 104.8–108.4 | 84.1 |
| asym: 0.8 m and 1.6 m doors (test) | 200 | 95.4 | 93.7 | 70.2 | 73.4 | 67.1–79.6 | 56.1 |
| big4 (test) | 200 | 46.3 | 56.5 | 41.1 | 43.6 | 41.6–45.6 | 31.1 |
| corridor (test) | 200 | 87.3 | 93.4 | 59.3 | 66.6 | 64.1–69.0 | 48.0 |
| hall2 (train) | 500 | 331.7 | 248.9 | 237.4 | 239.3 | 237.1–241.5 | 208.8 |
| asym (test) | 500 | 242.0 | 236.5 | 164.9 | 168.0 | 159.6–176.4 | 139.3 |

The same 30 starts are used for every method, so we compare them pair by pair with the Wilcoxon
signed-rank test (it asks whether one method is faster on most of the same starts).

![25 to 500 people, mean of the 6 rooms that were tested with every crowd size. Left: seconds until empty per person. Right: time divided by the lower bound](../figures/fig_scaling.png){width=80%}

- **Q-learning beats nearest door** in 38 of the 39 room/size pairs with 100 or more people (p < 0.05). The median gain is 2.5 to 31.3 s at 200 people and 5.3 to 93.0 s at 500. It grows with the crowd in every room except blocked, where it peaks at 24.0 s with 200 people and falls to 5.3 s at 500.
- **It does not beat best-response.** It is up to 9.9 s slower; at 200 people it needs 1.05 × the best-response time on average and 1.12 × at most (corridor).
- **With 25 people** it is 1.4 to 4.0 s slower than nearest door in 3 of 9 rooms. There are no queues, so the nearest door is already right.

Why nearest door loses: in asym with 300 people the wide door has nobody left after 78.3 s, while
the narrow door works until 129.3 s. With Q-learning both doors work until the end (91.2 and 94.2 s).

![People out through each door, asym, 300 people, one start](../figures/fig_doorflow.png){width=72%}

\needspace{20\baselineskip}

Other measures, mean of the 9 rooms with 200 people:

| | Nearest | Random | Best-resp. | Q-learning |
|------------------|----|----|----|----|
| Mean exit time of one person (s) | 42.0 | 41.9 | 37.2 | 37.5 |
| 95 % of people out after (s) | 91.4 | 83.3 | 70.0 | 72.3 |
| People out after 60 s (%) | 75.7 | 75.0 | 81.5 | 80.9 |
| Door flow while in use (people/s/m) | 1.31 | 1.21 | 1.31 | 1.27 |
| Door changes per person | 0.04 | 0.03 | 2.83 | 1.96 |

Q-learning reaches almost the same personal times as best-response with 31 % fewer door changes.

## 5. Buildings with stairs

tower2, tower3 and towerasym have 2 or 3 floors. On an upper floor a person chooses between two stair doors. hall6 and hall8 are big one-floor halls with 6 and 8 doors. We
used the table from section 4, which never saw a stair. 30 starts, 400 people, seconds until empty:

| Building | Nearest | Best-resp. | Q-learning | Q vs nearest, median (95 % CI) |
|----------------------|----|----|----|----------|
| tower2: 2 floors, two 1.2 m stairs | 135.4 | 132.6 | 133.8 | −2.0 s (−3.8 to 0.3) |
| tower3: 3 floors, two 1.2 m stairs | 165.2 | 162.1 | 163.1 | −3.4 s (−6.5 to 2.0) |
| towerasym: 0.8 m and 1.6 m stairs | 221.5 | 164.0 | 173.1 | −48.9 s (−52.4 to −43.2) |
| hall6: 6 doors | 85.8 | 54.9 | 57.0 | −26.7 s (−32.7 to −22.4) |
| hall8: 8 doors | 64.5 | 43.3 | 45.3 | −19.5 s (−24.0 to −13.7) |

![Left: the three buildings. Right: mean time against crowd size](../figures/fig_buildings.png){width=90%}

With two equal stairs the choice hardly matters: in tower3 all rules are within 1.9 %, and Q-learning
is not clearly faster than nearest door (the CI includes 0). The stairs are the bottleneck: in one
run with 300 people, up to 136 people stand on them at once. With one narrow and one wide stair,
Q-learning is 48.9 s faster than nearest door. Floor 2 empties last: in tower3 with 300 people and
Q-learning (one run), floor 3 is empty after 52.5 s but floor 2 only after 84.0 s, because the stair
is already full of people from above when floor 2 reaches it.
A table trained on the buildings themselves was not better than ours (towerasym, 400 people: 175.6 s
against 173.1 s; saved run in `results/buildings_log.txt`).

![People on each floor and on the stairs, tower3, 300 people, one run](../figures/fig_floors.png){width=70%}

## 6. Fire, smoke and people

All tests use 200 people and 30 starts, and the agents never saw any of this in training.

How fire works: nobody can enter the cells within 2 cells (0.8 m) of the fire, a door with a cell
within 5 cells (2 m) of it is blocked, and a step within 2 m of the fire counts as 3 steps when
people choose their route and door, so they keep away from it. Smoke spreads from the fire through
the room. A person in smoke walks at 0.9 m/s instead of 1.3 (Fridolf et al. 2013) and sees only
doors within 3.2 m. We found no single value for how fast smoke spreads, so 0.1, 0.3 and 1 m/s are
our assumption. The fire is 3 cells in front of one door.

| Fire next to one door | Room | Nearest | Best-resp. | Q-learning | Q vs nearest, median |
|----------------------|-----|----|----|----|--------|
| No fire | hall3 | 89.4 | 66.3 | 68.6 | |
| Smoke spreads 0.1 m/s | hall3 | 130.6 | 97.9 | 100.8 | −29.7 s |
| Smoke spreads 0.3 m/s | hall3 | 129.7 | 110.8 | 107.7 | −19.5 s |
| Smoke spreads 1 m/s | hall3 | 134.0 | 116.1 | 112.3 | −19.7 s |
| Smoke spreads 0.3 m/s | big4 | 67.5 | 60.8 | 62.9 | −4.1 s |
| Smoke spreads 0.3 m/s | tower3 | 134.6 | 130.9 | 132.8 | −2.0 s (p = 0.20) |

| Other situations | Room | Nearest | Best-resp. | Q-learning |
|------------------------------|-----|----|----|----|
| One door closes at 20 s, no fire | hall3 | 127.2 | 86.3 | 93.1 |
| The widest door closes at 20 s | big4 | 54.8 | 53.0 | 56.2 |
| Herding: follow the neighbours with chance 0 | asym | 97.6 | 68.7 | 72.7 |
| Herding: follow the neighbours with chance 0.8 | asym | 97.3 | 70.5 | 78.6 |
| Half the people walk in groups of 2 to 4 | hall2 | 133.7 | 99.6 | 101.7 |
| Half the people walk in groups of 2 to 4 | tower3 | 113.4 | 110.6 | 111.6 |
| 10 % of people walk at half speed | hall2 | 131.4 | 99.3 | 102.5 |
| 10 % of people walk at half speed | tower3 | 116.2 | 116.9 | 117.4 |

![Left: fire next to one door. Middle: herding. Right: extra time when half the people walk in groups](../figures/fig_crowd.png){width=100%}

- **Fire:** with nearest door, everyone from the blocked door goes to the next nearest one and one long queue forms there. Q-learning stays 19.5 to 29.7 s ahead of nearest door in hall3 (p < 0.001) and is about as fast as best-response. In big4 it is 4.1 to 5.6 s ahead. In tower3 all rules tie, because the stairs are the bottleneck.
- **A door that closes** without fire: people find out only when they come within 2 m of it or a neighbour tells them. In hall3 Q-learning is 33.9 s faster than nearest door (median). In big4 it loses its lead (1.6 s slower, p = 0.25).
- **Herding** (Helbing et al. 2000) does nothing to a nearest-door crowd, because neighbours already pick the same door. In a Q crowd it pulls people back to the busy door: up to 5.9 s slower at chance 0.8 and at most 1.0 s up to chance 0.6 (hall2, asym, big4). In hall3 with smoke it costs 3.9 s at chance 0.6 and 6.2 s at 0.8.
- **Groups and slow people** cost Q-learning little in halls: 1.2 to 2.7 s for groups (median of 30 pairs) and 2.3 to 2.6 s for slow people (difference of means). On the stairs of tower3 they cost 13.4 s and 19.4 s. One group or one slow person on the stairs holds up everyone behind.
- **Not everyone uses the table.** If only 25 % of people use Q and the rest go to the nearest door, the rooms empty in 70.1 s instead of 79.4 s (mean of hall3, asym, big4). That is half of the gain of 100 % use (61.4 s). The people who still go to the nearest door also get out faster (31.2 s to 29.9 s on average).

## 7. Other opponents

We added four more rules to compare against (notebook section 12). Same 11 rooms and buildings, 200
and 400 people, 30 paired starts, the same saved tables.

- **Door by width:** a random door, with a wider door more likely. A cheap rule a printed sign could give.
- **Logit choice:** the usual model of how real people pick an exit: door k with chance proportional to exp(−T_k / 5 steps), where T_k is the estimated exit time. Of 2, 5 and 10 steps, 5 was best.
- **Planner:** sees everyone at the start and gives each person, closest first, the door where they would finish first. Nobody changes door afterwards. Like everyone else, it does not know about a locked door in advance.
- **Exit signs:** one learned sign per zone (3 × 3 zones per floor) shows a door to everyone in its zone. The sign table is trained like our Q table, 500 episodes × 5 seeds.

\needspace{23\baselineskip}

| Rule | × best-resp., 200 people | × best-resp., 400 people | Door changes per person |
|------------------|----|----|----|
| Nearest door | 1.27 | 1.28 | 0.04 |
| Door by width | 1.16 | 1.10 | 0.03 |
| Logit choice | 1.01 | 1.00 | 3.88 |
| Best-response | 1.00 | 1.00 | 3.78 |
| Planner | 1.10 | 1.08 | 0.03 |
| Exit signs | 1.33 | 1.24 | 10.04 |
| Q-learning | 1.04 | 1.02 | 2.78 |
| Q-learning, best action only at test | 1.05 | 1.02 | 2.79 |

![Time until empty divided by the best-response time](../figures/fig_opponents.png){width=100%}

- **Logit choice ties best-response** and is faster than Q-learning in 9 of 20 room/size pairs (p < 0.05), never slower. A little randomness in the choice does not hurt.
- **The planner** is best of all in tower3 (96.9 s at 200 people, best-response 99.0 s), where the walk to the stairs decides the time, and faster than Q-learning in all 4 tower pairs. In open rooms it cannot react once queues form: in the corridor it needs 74.8 s, best-response 59.3 s. With a locked door it sends people to it and they must turn back (blocked room: 118.8 s, Q-learning 99.4 s). Against Q-learning it is faster in 4 pairs and slower in 10.
- **Exit signs are the worst rule at 200 people** (at 400 only nearest door is worse). A sign switches a whole zone at once, so it repeats the problem we fixed for single people: everyone changes door together (10.04 changes per person). In 6 of 3000 runs people were still inside after 5000 steps. They are slower than Q-learning in all 20 pairs.
- **Best action only at test time** changes nothing (mean 120.0 s against 120.1 s). At temperature 0.5 the table already almost always takes its best action, so the door switching does not come from random choices.

\needspace{26\baselineskip}

All 16 rules on one test (notebook section 13): every rule plays exactly the same 110 evacuations, the
11 rooms and buildings with 200 people and 10 starts each. It adds random door, the 4 simpler designs
of our table from section 3 and the 4 other learning models of section 8. A learned rule's time is the
mean of its 5 trained tables or models.

| Rule | Mean, s | × best-resp. | Faster than nearest door (of 110) | Median vs Q-learning, s |
|------------------|----|----|----|----|
| Best-response | 81.2 | 1.00 | 102 | −3.0 |
| Logit choice | 81.6 | 1.01 | 101 | −2.9 |
| Q-learning | 84.4 | 1.05 | 99 | |
| Policy gradient | 85.0 | 1.05 | 99 | +0.2 |
| SARSA | 85.8 | 1.06 | 99 | +2.1 |
| Without "anyone ahead" | 86.3 | 1.08 | 94 | +1.0 |
| Neural-net Q | 86.5 | 1.07 | 96 | +1.7 |
| Planner | 87.2 | 1.08 | 92 | +1.5 |
| Nearer / farther actions | 91.2 | 1.13 | 95 | +7.0 |
| Random door | 94.9 | 1.20 | 71 | +8.9 |
| Decision tree | 96.0 | 1.18 | 69 | +9.3 |
| ε-greedy | 96.3 | 1.21 | 79 | +4.2 |
| Door by width | 97.4 | 1.24 | 77 | +4.8 |
| Simple design | 98.2 | 1.23 | 69 | +14.2 |
| Exit signs | 102.2 | 1.32 | 57 | +11.7 |
| Nearest door | 103.1 | 1.27 | 0 | +19.0 |

- **Q-learning is third of 16.** Only best-response and logit choice are faster, by about 3 s (median), and both compute the estimated exit time at every decision.
- **No other learning model is faster.** Policy gradient ties Q-learning (median +0.2 s, p = 0.12); SARSA, the neural net and the decision tree are slower (p < 0.001). Section 8 has the details.
- **Every simpler design of our table is slower** than the final one, by 1.0 to 14.2 s (median, p < 0.01). The planner is 1.5 s slower (p = 0.033).
- **Exit signs:** 1 of their 550 runs did not finish within 5000 steps. It stays in the mean as 1499.7 s.

## 8. Other ways to learn

We trained 4 other models on the same choice (best or second-best door), with the same rooms, furniture,
crowds, 500 episodes and 5 seeds as our Q-learning (notebook section 7). Then they play the same 110
evacuations as every other rule (section 13).

- **SARSA:** the same 84 × 2 table. The update uses the door the person really picks next, where Q-learning uses the best one.
- **Policy gradient (REINFORCE):** a table of preferences turned into chances with softmax. After each evacuation an action becomes more likely if the person got out sooner than usual in that state. It has no Q values.
- **Neural-net Q (like DQN):** a small network (two layers of 32, scikit-learn) on 5 numbers instead of the 84 bins: the gap T_best − T_second, the walk to the best and to the second door, heading to the best door or not, and the wait at the best door. It learns from a memory of the last 20000 decisions, with a target network copied every 10 episodes.
- **Decision tree (supervised learning):** it does not try anything itself. From 300 planner evacuations (section 7) it learns, from the same 5 numbers, whether the planner sent a person to the best or to the second-best door.

\needspace{12\baselineskip}

| Model | Frozen check after training, s | Mean on 110 starts, s | Median vs Q-learning, s | Wilcoxon p |
|------------------|----|----|----|----|
| Q-learning (ours) | 89.4 | 84.4 | | |
| Policy gradient | 90.3 | 85.0 | +0.2 | 0.12 |
| SARSA | 88.7 | 85.8 | +2.1 | < 0.001 |
| Neural-net Q | 91.7 | 86.5 | +1.7 | < 0.001 |
| Decision tree | 107.2 | 96.0 | +9.3 | < 0.001 |

![Frozen check during training, mean of 5 seeds. The tree is one point per seed after 300 planner evacuations](../figures/fig_learners.png){width=78%}

- **None of the 4 beats our table.** Policy gradient ties it, the others are slower. No run of these models was left unfinished.
- **SARSA** ends training a little lower on the frozen check (88.7 s against 89.4 s), but on the 110 test evacuations it is 2.1 s slower (median). The frozen check has only 9 evacuations, so the bigger test decides.
- **Policy gradient** learns slower at the start (130.9 s after 25 episodes, Q-learning 102.8 s) and ends at the same level.
- **The neural net** is unstable for the first 75 episodes: after 25 episodes its mean frozen check is 505.8 s, worse than an empty table (225.3 s). In the end it is 1.7 s slower than our table. Continuous numbers did not close the gap to best-response, so the 84 bins are not what holds our table back.
- **The decision tree** gives the planner's answer on 98.5 to 99 % of new decisions, yet it needs 96.0 s, more than the planner itself (87.2 s). A likely reason: the planner gives each door once, while the tree decides again every 5 steps and then meets situations the planner never showed it.

\needspace{24\baselineskip}

## 9. Things that did not help

We also tried two more TD targets, two other ways to share the learning, and four changes to the agent.
Each change was trained again with the same schedule as the row it is compared with: 500 episodes and 5
seeds for the first six rows, 1000 episodes on the buildings for the 4-door row, and 1000 episodes and 10
seeds for random rooms. The saved runs are `algos_log.txt`, `learners_log.txt`, `variants_log.txt`,
`sweeps_log.txt` and `generalize_log.txt` in `results/`; their code is not in the notebook. Tests use 30
starts, except random rooms (60 new layouts, one crowd each):

| Change | Without the change | With the change |
|--------------------------|----------|----------|
| Expected SARSA (mean of 5 rooms) | 76.9 s | 83.4 s |
| Double Q-learning (acts on the sum of its two tables) | 76.9 s | 77.2 s |
| One reward for the whole room (10 rooms, 200 and 400 people) | 117.8 s | 348.7 s |
| A table for each person instead of one shared table (same test) | 117.8 s | 404.2 s |
| A separate table for slow people (hall2, retrained baseline) | 103.7 s | 105.4 s |
| Extra cost for standing in a crush (w = 2) | 76.9 s, 961 dense person-s | 78.7 s, 961 dense person-s |
| Choose among the 4 best doors (hall6, 400 people, both trained on buildings) | 63.9 s | 71.0 s |
| Train on random rooms (60 new layouts, × best-resp.) | 1.05 × | 3.18 × |

- **Room reward:** every person gets −(time until the room is empty), so a person cannot tell whether their own choice or someone else's made the room slow. 2 of 5 seeds ended on a good policy (89.4 and 91.4 s on the frozen check), 3 near 170 s. In 340 of 2700 test runs people were still inside after 5000 steps.
- **A table for each person:** each table gets about 1/400 of the experience, and the frozen check still ends between 139.0 and 265.6 s. 347 of 2700 test runs did not finish.
- **Crush cost:** the dense spots are the queues at the doors, and an agent can only pick a door, not wait further back. Plain Q-learning already has 31 % less crush time than nearest door (961 against 1388 person-s), because it splits the crowd.
- **4 doors:** with twice as many actions each one gets half the training.
- **Random rooms:** this made the door switching of section 3 come back. In 33 of 600 runs people were still inside after 5000 steps. Our table, trained on only 3 rooms, empties the 60 new layouts in 64.6 s, against 62.6 s for best-response and 78.0 s for nearest door.

![Left: 14 known rooms, up to 400 people. Right: 60 new random layouts](../figures/fig_generalize.png){width=95%}

## 10. What the agent learned

![Learned policy: share of the 5 tables that pick the second-best door](../figures/fig_policy.png){width=48%}

The figure shows, for every state, how many of the 5 trained tables pick the second-best door
(chance above 0.5 at the test temperature). Each table has seen 83 or 84 of the 84 states, and only
1 to 8 states per table are close calls (chance between 0.05 and 0.95). The tables read as three rules:

1. **Near your door with a queue: keep it.** All tables keep the door they are heading to. Best-response would switch and waste the walk.
2. **Far away (more than 25 steps), heading to the best door with a queue, and the best door is less than 15 steps better: take the second door.** 0.8 to 1.0 of the tables do. This spreads the crowd before the queue grows.
3. **Nobody ahead of you at the best door: go to the best door.** The share of tables that pick the second door is at most 0.6 in these states, mostly 0 to 0.4.

## 11. Browser demo and live code

`demo/index.html` is one HTML file with a JavaScript copy of the simulator and the agents. It opens
offline by double-click. Section 14 of the notebook writes the saved table (seed 0) and the model settings into
`demo/model.js`. Two copies of a room run side by side with the same people and two rules of your
choice. You can add furniture, lock a door, start a fire with spreading smoke, turn on herding, test
every rule on 10 crowds, and train a new table in the browser. None of the edits were in training.

To check the copy, the notebook prints the Python times for 7 cases (20 starts each, the same table)
and `node demo/check.js` prints the browser times for the same cases:

| Case (200 people) | Nearest, Python / browser | Best-resp., Python / browser | Q-learning, Python / browser |
|------------------|------|------|------|
| hall2 | 133.7 / 128.8 | 96.5 / 98.8 | 99.7 / 98.2 |
| asym | 93.8 / 98.9 | 68.5 / 69.1 | 71.0 / 70.9 |
| tower3 | 101.2 / 100.5 | 98.8 / 96.6 | 98.0 / 99.7 |
| towerasym | 128.2 / 126.0 | 99.8 / 99.3 | 104.4 / 105.9 |
| hall3, fire, smoke 0.3 m/s | 134.8 / 131.5 | 112.9 / 107.4 | 108.2 / 105.3 |
| asym, herding 0.6 | 95.5 / 98.7 | 70.9 / 69.5 | 72.8 / 72.3 |
| tower3, fire, smoke 0.3 m/s | 136.5 / 134.8 | 134.3 / 131.7 | 135.9 / 134.8 |

The 21 pairs differ by 0.1 to 5.4 % (median 1.7 %). The two copies draw different random numbers, so
part of this is noise: in asym the time of nearest door varies by 10.3 s from start to start (standard
deviation over 30 starts), so a mean of 20 starts moves by about 2.3 s.

Section 5 of the notebook is the live run for the defense. It trains a new table from zero for 100
episodes (the first 100 of the full training), prints the frozen check every 25 episodes, and tests the new
and the saved table in 3 rooms never used in training:

| 200 people, 5 starts | Nearest | Best-resp. | New table (100 episodes) | Saved table (500 episodes) |
|------------|----|----|------|------|
| asym | 99.1 | 69.7 | 70.3 | 68.2 |
| pillar | 134.6 | 101.1 | 106.3 | 110.2 |
| corridor | 85.7 | 58.6 | 69.7 | 64.9 |

On the frozen check the new table needs 225.3 s before training, 107.5 s after 25 episodes and 90.7 s
after 100 (nearest door 112.0 s, best-response 86.9 s), the same as seed 0 of the full training. After only 100 episodes it is already 16.0 to
28.8 s faster than nearest door in the three new rooms. The run takes 17.4 s on our laptop. The seeds
are fixed, so a live run prints the same numbers as `results/defense_demo_log.txt`.

## 12. Limitations

- Q-learning closes most of the gap between nearest door and best-response, but without fire it is never clearly faster than best-response. With 84 states it sees only a rough version of the estimate that best-response uses directly. With fire in hall3 its mean is 3 to 4 s lower than best-response, but we did not test that difference.
- Each person minimises their own time. A shared room reward did not work with our exploration schedule (section 9); scaling the reward or giving each person their own share of the room's time (a difference reward) might.
- Stairs are straight corridors without turns, and nobody gets tired.
- Fire is a wall with a cost around it, and smoke only slows people and hides far doors. There is no heat or toxic gas, and the smoke speed is our guess.
- We compared door flow and stairs with real data, but not walking speed inside a crowd or a whole real evacuation drill.

## Who did what

- **Aidar Batyrbekov:** the simulator, door and stair calibration, the check against real data, buildings, fire and smoke, herding, groups, random rooms, the browser demo.
- **Karlygash Ussen:** the Q-learning agent and state design, training, the designs we compared, the other learners and opponents, statistics and plots.
- **Both:** the report, the presentation and the demo videos.

## References

- Burstedde C. et al. (2001). Simulation of pedestrian dynamics using a two-dimensional cellular automaton. Physica A 295.
- Ehtamo H., Heliövaara S., Korhonen T., Hostikka S. (2010). Game theoretic best-response dynamics for evacuees' exit selection. Advances in Complex Systems 13.
- Fridolf K., Ronchi E., Nilsson D., Frantzich H. (2013). Movement speed and exit choice in smoke-filled rail tunnels. Fire Safety Journal 59.
- Helbing D., Farkas I., Vicsek T. (2000). Simulating dynamical features of escape panic. Nature 407.
- IMO MSC.1/Circ.1533 (2016). Revised guidelines on evacuation analysis for new and existing passenger ships.
- Kirchner A., Nishinari K., Schadschneider A. (2003). Friction effects and clogging in a cellular automaton model for pedestrian dynamics. Physical Review E 67.
- NIST NCSTAR 2 (2005). Report of the technical investigation of The Station nightclub fire.
- NIST Technical Note 1839 (2014). Stairwell evacuation from buildings: what we know we don't know.
- SFPE Handbook of Fire Protection Engineering (2016), chapter on employing the hydraulic model in assessing emergency movement.
- Seyfried A. et al. (2009). New insights into pedestrian flow through bottlenecks. Transportation Science 43.

## How to run

All code is in `evacuation.ipynb`, in the order it runs. Sections 1 to 5 (simulator, agent, training
setup and the live run) take under a minute. The experiments after that take about 50 minutes: training
10 min plus 5 min for the 4 other learning models, the 9 rooms 19 min, other door rules 5 to 10 min. The
code of the extra runs in section 9 (and of the table trained on the buildings) was taken out to keep the
notebook short; their saved output is in `results/`. Raw results and logs are in `results/`.
