# RA-friendly score and ordering

Date: 2026-12-02

## Why

One of the household has rheumatoid arthritis (RA). The owner wants to see how RA-friendly each recipe is and order the Recipes screen by it, alongside the existing Sustainability order.

## Behaviour

- **A score from 0 to 10 per recipe**, worked out from the ingredient lines by keyword rules (`src/lib/raScore.ts`), like the sustainability score. No AI.
- **Basis:** the Mediterranean-style, anti-inflammatory eating that studies link with less RA pain and inflammation. A recipe starts at 5. Each factor counts once, whatever the quantity:

  | Helps | | Counts against | |
  |---|---|---|---|
  | Oily fish | +3 | Processed meat | −2.5 |
  | Olive oil | +1 | Red meat | −2 |
  | Beans and lentils | +1 | Deep frying | −1.5 |
  | Whole grains | +1 | Sugar | −1 |
  | Nuts and seeds | +1 | White flour or pastry | −0.5 |
  | Leafy greens | +0.5 | Butter or cream | −0.5 |
  | Berries | +0.5 | | |
  | Turmeric or ginger | +0.5 | | |
  | Each distinct veg or fruit | +0.5, up to +2.5 | | |

  Herbs, citrus garnishes and potatoes don't count as veg. The total is clamped to 0–10.
- **Bands:** 8+ Very RA-friendly, 6+ RA-friendly, 4+ Mixed, below 4 Less RA-friendly. A recipe where nothing is recognised either way says "Not enough to judge" and sorts at 5.
- **Shown** as a bar and "7/10 · RA-friendly" on recipe cards while ordering by RA-friendly, and on every recipe's ingredients tab with what helped and what counted against it.
- **Nightshades are not counted.** The evidence that tomatoes, potatoes and peppers worsen RA is weak, and penalising them would mark down a lot of Mediterranean food. Whether they affect this particular person is a question for the food diary app, which tracks nightshades as a group and can run an elimination experiment. If they turn out to matter, a setting to count them against is the follow-up.

## Worked examples (tested)

| Recipe | Score |
|---|---|
| Salmon, olive oil, broccoli, spinach, cherry tomatoes, lemon | 10 |
| Red lentil dal with spinach, turmeric and ginger | 8+ |
| Carbonara (pancetta) | 2.5 |
| Brownies (butter, chocolate, sugar, plain flour) | 3 |
| Fish and chips (deep fried, plain flour) | 3 |

## Not medical advice

The recipe page says it's a rough guide. Diet changes for RA should be talked through with the rheumatology team.
