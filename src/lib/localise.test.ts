import { describe, expect, it } from 'vitest'
import { localiseRecipe, titleCase } from './localise'

const ingredients = (...lines: string[]) => localiseRecipe({ title: 'x', ingredients: lines, steps: [] }).ingredients
const steps = (...lines: string[]) => localiseRecipe({ title: 'x', ingredients: [], steps: lines }).steps

describe('coriander', () => {
  it.each([
    '1 bunch fresh cilantro, chopped',
    'Coriander, to serve',
    'A handful of coriander leaves',
    '1 tsp ground coriander',
    '2 tsp coriander seeds',
  ])('drops "%s"', line => {
    expect(ingredients(line)).toEqual([])
  })

  it.each([
    ['Mint and coriander, to serve', 'Mint, to serve'],
    ['1 tsp ground coriander and cumin', '1 tsp cumin'],
    ['Fresh herbs (cilantro)', 'Fresh herbs'],
    ['Parsley or coriander', 'Parsley'],
  ])('keeps the rest of "%s"', (line, out) => {
    expect(ingredients(line)).toEqual([out])
  })

  it.each([
    ['Garnish with coriander and lime wedges.', 'Garnish with lime wedges.'],
    ['Add the cilantro, lime juice and salt.', 'Add lime juice and salt.'],
    ['Serve with rice and coriander.', 'Serve with rice.'],
    ['Simmer for 5 minutes. Scatter over the coriander. Serve.', 'Simmer for 5 minutes. Serve.'],
  ])('edits the step "%s"', (line, out) => {
    expect(steps(line)).toEqual([out])
  })

  it('drops a step that was only about coriander', () => {
    expect(steps('Top with cilantro.', 'Eat.')).toEqual(['Eat.'])
    expect(steps('Stir in the chopped cilantro and serve.')).toEqual([])
  })

  it('takes it out of the title', () => {
    expect(localiseRecipe({ title: 'Coriander Chicken', ingredients: [], steps: [] }).title).toBe('Chicken')
    expect(localiseRecipe({ title: 'Chicken with lime and cilantro rice', ingredients: [], steps: [] }).title).toBe('Chicken with Lime Rice')
  })
})

describe('British names', () => {
  it.each([
    ['4 scallions, sliced', '4 spring onions, sliced'],
    ['1 eggplant', '1 aubergine'],
    ['2 Zucchini', '2 courgette'],
    ['1 red bell pepper', '1 red pepper'],
    ['500g ground beef', '500g beef mince'],
    ['200ml heavy cream', '200ml double cream'],
    ['2 tbsp cornstarch', '2 tbsp cornflour'],
    ['1 tsp baking soda', '1 tsp bicarbonate of soda'],
    ['2 tbsp tomato paste', '2 tbsp tomato puree'],
    ['1 tsp red pepper flakes', '1 tsp chilli flakes'],
    ['2 green chilies', '2 green chillies'],
    ['200g shrimp', '200g prawns'],
    ['1 tbsp shrimp paste', '1 tbsp shrimp paste'],
    ['100g arugula', '100g rocket'],
  ])('%s', (line, out) => {
    expect(ingredients(line)).toEqual([out])
  })

  it('changes kit in the method', () => {
    expect(steps('Heat a skillet on the stovetop, then broil for 3 minutes.')).toEqual(['Heat a frying pan on the hob, then grill for 3 minutes.'])
    expect(steps('Line a baking sheet with parchment paper.')).toEqual(['Line a baking tray with baking paper.'])
  })
})

describe('metric', () => {
  it.each([
    ['1 cup all-purpose flour', '125g plain flour'],
    ['½ cup sugar', '100g sugar'],
    ['1/3 cup milk', '80ml milk'],
    ['1 1/2 cups chicken broth', '360ml chicken stock'],
    ['2 cups cooked rice', '380g cooked rice'],
    ['1 cup water for the rice', '240ml water for the rice'],
    ['1-2 cups spinach', '30–60g spinach'],
    ['1 ½ cups pearled couscous', '270g pearled couscous'],
    ['½ cup frozen peas', '70g frozen peas'],
    ['1 lb ground beef', '450g beef mince'],
    ['2 lbs potatoes', '910g potatoes'],
    ['3 pounds chicken thighs', '1.4kg chicken thighs'],
    ['8 oz cream cheese', '225g cream cheese'],
    ['1 (14 oz) can chickpeas', '1 (400g) can chickpeas'],
    ['4 fl oz cream', '120ml cream'],
    ['1 stick unsalted butter', '115g unsalted butter'],
    ['1-inch piece ginger', '2.5cm piece ginger'],
    ['1 cup (120g) flour', '120g flour'],
    ['600g/ 1.2lb chicken thigh', '600g chicken thigh'],
    ['250ml (1 cup) stock', '250ml stock'],
    ['2 tbsp olive oil', '2 tbsp olive oil'],
    ['1 tsp salt', '1 tsp salt'],
  ])('%s', (line, out) => {
    expect(ingredients(line)).toEqual([out])
  })

  it.each([
    ['Preheat the oven to 350°F.', 'Preheat the oven to 180°C.'],
    ['Bake at 400 F for 20 minutes.', 'Bake at 200°C for 20 minutes.'],
    ['Preheat oven to 425 degrees.', 'Preheat oven to 220°C.'],
    ['Preheat to 350°F (180°C).', 'Preheat to 180°C.'],
    ['Preheat to 200°C / 400°F.', 'Preheat to 200°C.'],
    ['Heat the oven to 200°C (180°C fan).', 'Heat the oven to 200°C (180°C fan).'],
    ['Grease a 9x13-inch dish.', 'Grease a 23 x 33cm dish.'],
    ['Pour in 2 cups of stock.', 'Pour in 480ml of stock.'],
    ['Simmer for 20 minutes in a large pan.', 'Simmer for 20 minutes in a large pan.'],
  ])('%s', (line, out) => {
    expect(steps(line)).toEqual([out])
  })
})

describe('tidying ingredients', () => {
  it.each([
    // Units
    ['2 Tablespoons olive oil', '2 tbsp olive oil'],
    ['3 Tbsp. avocado oil', '3 tbsp avocado oil'],
    ['1 teaspoon of butter', '1 tsp butter'],
    ['2tbsp tomato purée', '2 tbsp tomato purée'],
    ['300 g portobello mushrooms', '300g portobello mushrooms'],
    ['375 gram extra firm tofu', '375g extra firm tofu'],
    ['200 ml stock', '200ml stock'],
    ['2 litres vegetable stock', '2l vegetable stock'],
    ['90g of oats', '90g oats'],
    ['4Clove Garlic', '4 cloves garlic'],
    ['2Sprig Thyme', '2 sprigs thyme'],
    ['oyster mushrooms 100g', '100g oyster mushrooms'],
    // Solids that a cup conversion left in millilitres
    ['120ml feta', '75g feta'],
    ['240ml blueberries', '150g blueberries'],
    ['720–960ml chopped kale', '195–260g chopped kale'],
    ['1.2l frozen corn', '700g frozen corn'],
    ['120ml olive oil', '120ml olive oil'],
    // Fractions
    ['1/2 tsp salt', '½ tsp salt'],
    ['1 1/2 tsp ginger', '1½ tsp ginger'],
    ['1 ½ teaspoons salt', '1½ tsp salt'],
    ['0.5 lemon', '½ lemon'],
    ['1.5 Tablespoon chilli flakes', '1½ tbsp chilli flakes'],
    ['Half a lemon', '½ lemon'],
    ['Half a tbsp olive oil', '½ tbsp olive oil'],
    ['1.5kg potatoes', '1.5kg potatoes'],
    // Capitals and typos
    ['2 Teaspoons Soy Sauce', '2 tsp soy sauce'],
    ['1 Small Red Onion (finely sliced)', '1 small red onion (finely sliced)'],
    ['380g Cooked Rice (cooled - I use jasmine)', '380g cooked rice (cooled - I use jasmine)'],
    ['3 Garlic Cloves (crushed or 1/2 teaspoon garlic powder)', '3 garlic cloves (crushed or ½ tsp garlic powder)'],
    ['50g Freshly Grated Parmesan Cheese', '50g freshly grated Parmesan cheese'],
    ['2 tsp italian herbs', '2 tsp Italian herbs'],
    ['Maris piper potatoes', 'Maris Piper potatoes'],
    ['1 tsp Dijon mustard', '1 tsp Dijon mustard'],
    ['1.5 Tablespoon Chilli flakes Flakes', '1½ tbsp chilli flakes'],
    ['Zest of 1 small lemon, ((~2 teaspoons))', 'Zest of 1 small lemon (~2 tsp)'],
    ['1 small yellow onion, (diced)', '1 small yellow onion, diced'],
    ['1 tsp cinnamon.', '1 tsp cinnamon'],
    ['1 can (400g) butter beans*', '1 can (400g) butter beans'],
  ])('%s', (line, out) => {
    expect(ingredients(line)).toEqual([out])
  })

  it('tidies spoon units in the method without changing its capitals', () => {
    expect(steps('Whisk in 2 Tablespoons of Soy Sauce and 1 teaspoon honey.')).toEqual(['Whisk in 2 tbsp of Soy Sauce and 1 tsp honey.'])
    expect(steps('Add the the garlic.')).toEqual(['Add the garlic.'])
  })
})

describe('capitals', () => {
  it.each([
    ['creamy chicken orzo', 'Creamy Chicken Orzo'],
    ['Chicken With Rice And Peas', 'Chicken with Rice and Peas'],
    ['the best BBQ ribs', 'The Best BBQ Ribs'],
    ['one-pan pasta (easy)', 'One-pan Pasta (Easy)'],
    ["mac 'n' cheese", "Mac 'n' Cheese"],
  ])('%s', (title, out) => {
    expect(titleCase(title)).toBe(out)
  })

  it('starts ingredients and steps with a capital', () => {
    const r = localiseRecipe({ title: 'x', ingredients: ['salt', '2 onions', '½ lemon'], steps: ['fry the onions.', '"stir" well'] })
    expect(r.ingredients).toEqual(['Salt', '2 onions', '½ lemon'])
    expect(r.steps).toEqual(['Fry the onions.', '"Stir" well'])
  })
})

describe('running twice', () => {
  it('changes nothing the second time', () => {
    const once = localiseRecipe({
      title: 'chicken with lime and cilantro rice',
      ingredients: [
        '1 bunch fresh cilantro, chopped', 'Mint and coriander, to serve', '4 scallions, sliced', '1 cup all-purpose flour',
        '1-2 cups spinach', '3 pounds chicken thighs', '1 (14 oz) can chickpeas', '1 stick unsalted butter',
        '1-inch piece ginger', '1 cup (120g) flour', '600g/ 1.2lb chicken thigh', 'salt', '½ lemon',
        '2 Teaspoons Soy Sauce', '1 ½ teaspoons salt', 'oyster mushrooms 100g', '4Clove Garlic', 'Half a lemon',
        '1.5 Tablespoon Chilli flakes Flakes', 'Zest of 1 small lemon, ((~2 teaspoons))', '240ml blueberries', 'Maris piper potatoes',
      ],
      steps: [
        'Preheat the oven to 350°F (180°C).', 'heat a skillet, then broil for 3 minutes.', 'Grease a 9x13-inch dish.',
        'Garnish with coriander and lime wedges.', 'Pour in 2 cups of stock.', 'Preheat oven to 425 degrees.',
      ],
    })
    expect(localiseRecipe(once)).toEqual(once)
  })
})
