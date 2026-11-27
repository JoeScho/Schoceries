import { describe, expect, it } from 'vitest'
import { annotateSteps, shortIngredient, type StepPart } from './stepParts'

const used = (ingredients: string[], ...steps: string[]) => annotateSteps(ingredients, steps).map(s => s.ingredients)
const show = (parts: StepPart[]) => parts.map(p => (p.kind === 'text' ? p.text : `{${p.text}}`)).join('')

describe('shortIngredient', () => {
  it.each([
    ['2 red peppers, deseeded and roughly chopped', '2 red peppers'],
    ['375g extra firm tofu (1 block, cubed)', '375g extra firm tofu'],
    ['1 small yellow onion', '1 small yellow onion'],
  ])('%s', (line, out) => {
    expect(shortIngredient(line)).toBe(out)
  })
})

describe('ingredients for each step', () => {
  it('lists the ingredients a step mentions, every time it mentions them', () => {
    expect(used(['1 onion, diced', '4-5 cloves garlic', '250g red lentils'],
      'Fry the onion until soft, then add the garlic.',
      'Add the lentils and the garlic.',
    )).toEqual([
      ['1 onion, diced', '4-5 cloves garlic'],
      ['4-5 cloves garlic', '250g red lentils'],
    ])
  })

  it('keeps the order of the ingredient list', () => {
    expect(used(['1 onion', '2 cloves garlic'], 'Add the garlic, then the onion.')).toEqual([['1 onion', '2 cloves garlic']])
  })

  it('matches plurals and the last words of a longer name', () => {
    expect(used(['2 tins chickpeas', '6 carrots finely chopped', '1 tsp fresh cracked black pepper', '2 tbsp toasted sesame seeds'],
      'Add the chickpea, carrots, black pepper and sesame seeds.',
    )).toEqual([['2 tins chickpeas', '6 carrots finely chopped', '1 tsp fresh cracked black pepper', '2 tbsp toasted sesame seeds']])
  })

  it('prefers the longest name and an exact name over a shared last word', () => {
    expect(used(['2 tbsp rice vinegar', '150g rice', '1 lemon', '60ml lemon juice'], 'Whisk the rice vinegar with the lemon juice.'))
      .toEqual([['2 tbsp rice vinegar', '60ml lemon juice']])
    expect(used(['150g rice', '1 lemon', '60ml lemon juice'], 'Cook the rice. Slice the lemon.')).toEqual([['150g rice', '1 lemon']])
  })

  it('does not guess a shared or generic last word', () => {
    expect(used(['1 red pepper', '1 tsp garlic powder', '2 cloves garlic'], 'Season with salt and pepper, then add the garlic powder.'))
      .toEqual([['1 tsp garlic powder']])
  })

  it('does not treat "peanut butter" as peanuts, but "lime juice" is the lime', () => {
    expect(used(['65g crushed peanuts', '3 tbsp peanut butter', '2 limes'], 'Whisk the peanut butter with the lime juice.'))
      .toEqual([['3 tbsp peanut butter', '2 limes']])
  })

  it('works through repeated lines in order', () => {
    expect(used(['½ tsp cumin', '1 tsp cumin'], 'Season the salmon with cumin.', 'Whisk the cumin into the dressing.'))
      .toEqual([['½ tsp cumin'], ['1 tsp cumin']])
  })
})

describe('"all together" steps', () => {
  const salad = ['200g spinach', '1 tin tuna', 'Olive oil']

  it('lists every ingredient when nothing has been used yet', () => {
    expect(used(salad, 'Combine all ingredients and enjoy!')).toEqual([salad])
  })

  it('lists the remaining ingredients', () => {
    expect(used(['80ml maple syrup', '240ml blueberries', '90g oats'], 'Simmer the blueberries.', 'Mix all the remaining ingredients together.'))
      .toEqual([['240ml blueberries'], ['80ml maple syrup', '90g oats']])
  })

  it('lists what has gone in since the last "together" step', () => {
    expect(used(['300g peas', '1 tbsp miso', '4 slices sourdough'], 'Blanch the peas.', 'Add the miso paste.', 'Blend the ingredients together.'))
      .toEqual([['300g peas'], ['1 tbsp miso'], ['300g peas', '1 tbsp miso']])
  })

  it('gives no list when the step means one part of the recipe, or says "everything" in passing', () => {
    expect(used(['2 tins chickpeas', '1 lime'], 'Make the dressing by whisking all ingredients.')).toEqual([[]])
    expect(used(['130g almonds'], 'Heat until everything has warmed through.')).toEqual([[]])
  })
})

describe('timers', () => {
  it('turns times into timers, starting from the low end of a range', () => {
    const [step] = annotateSteps(['1 onion'], ['Fry the onion for 15–20 mins, then rest for 5 minutes.'])
    expect(show(step.parts)).toBe('Fry the onion for {15–20 mins}, then rest for {5 minutes}.')
    expect(step.parts.flatMap(p => (p.kind === 'timer' ? [p.seconds] : []))).toEqual([900, 300])
  })
})
