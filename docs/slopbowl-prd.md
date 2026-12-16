# PRD — Slop Bowl

**Status:** shipped, iterating · [tariqshaikh.github.io/slopbowl](https://tariqshaikh.github.io/slopbowl)
**Owner:** Tariq Shaikh

---

## 1. The problem

You own thirty ingredients and still stand in front of the fridge with no
idea what to make. Recipe apps answer the wrong question — they start from a
dish and tell you what to buy. The actual question is the reverse: **given
what I already have, what can I build?**

Recipes also impose a precision nobody wants on a Tuesday. A bowl is not a
recipe. It's a base, a protein, some texture, something poured over the top.
The format is forgiving; the tooling isn't.

## 2. Who it's for

Someone who cooks by assembly rather than instruction, and who has a pantry
large enough that the contents exceed what they can hold in their head. n=1
initially, but the pattern generalises further than Acumen's does.

## 3. The central product decision

**The original spec had users draw connections between compatible
ingredients by hand. That was rejected, and it is the decision the product
rests on.**

Hand-drawn edges are O(N²) data entry standing in front of the only feature
that pays off. Thirty ingredients is hundreds of lines to draw before "what
can I make" returns anything useful. The realistic outcome is: add twelve
ingredients, draw four lines, tap a base, see almost nothing, never return.

**Pairings are derived from the taxonomy instead.** Two ingredients pair if
they can occupy different slots in a bowl. The seed pantry proves the point:
**24 items produce 250 pairings with zero user effort.** Manual links survive
as an override for pairings the rules miss, and manual cuts for ones they
wrongly suggest — but nothing is required before the product works.

This inverts the cold-start problem. Most graph products are empty and
useless on day one; this one is useful before you've done anything.

## 4. The model

**Six sections**, which the taxonomy earns rather than assumes:

`Bases · Proteins · Vegetables · Fruits · Crunch & Mix-ins · Sauces & Seasonings`

It started with four, and "Toppings & Mix-ins" was doing too much — it held
Sliced Cucumber, Fresh Berries and Roasted Nuts, three unlike things. That
overload is what made "where do fruits go?" genuinely ambiguous. Splitting it
three ways gives every ingredient one obvious home.

**Multi-role items are one node, never duplicated.** Greek Yogurt is a Base
and also a Protein; Sweet Potato is a Vegetable and also a Base. The first
role is primary and drives colour and default slot. Duplicating the node
would have been easier and would have lied about the ingredient.

**Stock is three-state, and the middle one does work.** `In Stock` is
available, `Out of Stock` is excluded from all suggestions, and `Low Stock`
is still suggested but ranked lower. That third state is what makes the model
match a real fridge rather than a boolean inventory.

## 5. Surfaces

| | What it does |
|---|---|
| **Pantry** | Half the screen, not a sidebar. Where the time goes: search, filter by section, set stock, drag into the bowl. |
| **Map** | Six clusters in a hexagon around a central bowl. Tap or drag an ingredient and it lands in the bowl. |
| **Bowl Nutrition** | What's in the bowl, by slot, with rough macros. |
| **Favorite Bowls** | Saved combinations, reloadable. |
| **What can I make** | Generated bowls from what's in stock. |
| **SlopShop** | A drawer under the map: 143 catalogued ingredients, one tap to stock. |

## 6. Design decisions worth keeping

**The edges are computed but not drawn.** 19 ingredients derive 125 pairings;
drawn, that is a hairball, and lighting up a node's neighbours on hover made
it worse. The rules still run — they power suggestions and the "goes with
this" chips — but the map earns its place through spatial grouping and the
bowl as a target, not through visible connections. *A graph product where the
graph is invisible* is counter-intuitive and correct here.

**The board is fixed.** No pan, no zoom. Both were built and both were
removed: panning meant the board drifted off-centre and every session opened
somewhere different, and zoom added a second way to end up looking at the
wrong thing on a board that always fits. The bowl is dead centre, every time.

**Positions are derived, not stored.** Moving an ingredient into the bowl
re-packs its cluster so the gap closes. Stored coordinates survive only as
*ordering*, which keeps dragging meaningful — drag past a neighbour and the
new order sticks, it just snaps tidy.

**Out-of-stock items stay visible.** They were briefly folded into a drawer
to save scroll; that made an ingredient you own feel deleted, and the row is
exactly where you go to mark it back in.

## 7. What it refuses to be

- **Not a recipe app.** No instructions, no quantities, no cook times.
- **Not a nutrition tracker.** Macros are rough per-serving estimates, labelled
  as such, specifically so they aren't mistaken for a food diary. See §9.
- **Not a shopping list.** SlopShop stocks the pantry; it does not track what
  you need to buy. That version is viable and deliberately deferred.
- **Not social.** No sharing, no feeds.

## 8. Technical decisions

**No graph library.** React Flow was the obvious choice and was rejected:
1.16MB, licensing conditions on its attribution, and default chrome that
fights a deliberately plain white aesthetic. The canvas is ~200 lines of SVG
with pointer events, which also means total control of how it looks. Dexie
and Zustand were rejected on the same grounds — 3MB to store a pantry list,
and state management for something this small.

**Per-user storage, not per-device.** Google sign-in with Firestore at
`users/{uid}/slopBowl/main`, debounced 900ms because dragging rewrites
coordinates continuously. Signed out it falls back to localStorage and the app
is fully usable; first sign-in *adopts* the guest pantry rather than
overwriting it.

**Layout is enforced by tests, not by eye.** Cluster spacing has two hard
bounds — rows must clear the node height, columns must clear the widest chip —
and a test over every pair at 1–40 items per cluster enforces them. It has
caught real collisions twice, including one where a fix was asymmetric and
leaked 23 overlapping pairs.

## 9. Known limitations

- **Nutrition is hand-written estimates.** USDA FoodData Central is free and
  would be authoritative, but the app has **no concept of quantity** — "Greek
  Yogurt" has no nutrition, "170g of Greek Yogurt" does. Wiring up a real API
  without portions would produce precise-looking numbers against an invented
  serving size, which is worse than honest estimates because it looks
  authoritative. Deferred until quantities exist.
- **Flavour was removed.** Sweet/savory/neutral used to gate pairings and keep
  Honey away from Grilled Chicken. Taking it out made suggestions broader and
  less opinionated, and removed the clash warning entirely. A deliberate
  simplification, reversible.
- **The name is taken** on the Apple App Store.
- **Shortlist for a rename:** Heap, Scrap Bowl, Pantry Graph.

## 10. What shipped, in order

Pantry graph with derived edges → bowl assembly → favourites → Google
sign-in and per-user sync → six-section split → hexagonal board → bulk add
with AI categorisation → SlopShop catalogue of 143 ingredients.

**The bug worth remembering:** splitting four sections into six retired the
`topping` and `accent` role ids, but every saved pantry still held them. On
load those items came back with roles absent from the lookup, and the first
`.color` read threw — a white screen for anyone with an existing pantry, and
nothing at all wrong for a new one, which is why it got past testing. Changing
a persisted enum needs a migration. The fix also had to be ingredient-aware:
mapping every legacy `topping` to `crunch` filed Fresh Berries with the nuts.
