# Getting everyone out: agents that learn which door to take

SIS final project, swarm / multi-agent simulation track. Aidar Batyrbekov, Karlygash Ussen.
Every person in a simulated room learns with Q-learning whether to take the best or the second-best door.

## Folders

| Path | What it is |
|---|---|
| `evacuation.ipynb` | all the code, in the order it runs, with the output of a full run |
| `demo/` | browser demo: double-click `demo/index.html`, it works offline |
| `results/` | trained tables (`q_*.npy`), raw results (`*.csv`), the saved output of each section (`*_log.txt`) |
| | `q_sarsa_*`, `q_pg_*`, `net_*.pkl`, `tree_*.pkl`, `learning_other.csv`: the 4 other learning models of section 7 |
| | `learners_*`, `algos_*`, `variants_*`, `sweeps_*`, `generalize_*`: saved runs of the extra experiments in report section 9; their code is not in the notebook any more |
| `figures/` | the figures of the report, made by the notebook |
| `report/` | `REPORT.md` and `REPORT.pdf` |
| `evacuation_explained.ipynb` | the same notebook with plain-language notes before each step |
| `presentation/` | the slides as PDF, and the videos from the slides in `media/` |

## Running the notebook

Open `evacuation.ipynb` in Jupyter from this folder. It needs Python 3 with numpy, scipy, matplotlib and
scikit-learn. A full run takes about 50 minutes on a 10-core laptop. The notebook compares our Q-learning with the rules
on the main slides: 6 door rules without training, learned exit signs, 4 simpler designs of our table and 4
other learning models (SARSA, policy gradient, neural-net Q, decision tree).

| Section | What it does | Time |
|---|---|---|
| 1 to 4 | setup, simulator, agent, training setup | 3 s |
| 5 | live demo: one evacuation, then a new table from zero | 20 s |
| 6 | simulator check against door and stair data | 25 s |
| 7 | training: 5 designs × 5 seeds, then 4 other learning models × 5 seeds | 15 min |
| 8 | results in 9 rooms, 25 to 500 people | 19 min |
| 9 | buildings with 2 and 3 floors | 10 s |
| 10, 11 | fire, herding, groups, a door that closes, partial adoption, slow people | 7 min |
| 12 | other door rules | 5 to 10 min |
| 13 | all 16 rules on the same 110 evacuations, ranked | 1 to 2 min |
| 14 | writes `demo/model.js` for the browser demo | 40 s |
| 15 | the videos for the slides | 2 min |

Section 9 reuses `results/buildings.csv` when it is there; delete the file to run it again.
`node demo/check.js` runs the browser copy of the model on the cases of section 14 (needs Node.js).
`figures/fig_generalize.png` comes from the saved extra runs.
