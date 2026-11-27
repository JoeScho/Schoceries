import { describe, expect, it } from 'vitest'
import { amountText, annotateSteps, type StepPart } from './stepParts'

// Renders parts as "garlic [2 cloves]" and timers as "{20 mins}" so expectations read easily.
const show = (parts: StepPart[]) =>
  parts.map(p => (p.kind === 'text' ? p.text : p.kind === 'ingredient' ? (p.amount ? `${p.text} [${p.amount}]` : p.text) : `{${p.text}}`)).join('')
const steps = (ingredients: string[], ...lines: string[]) => annotateSteps(ingredients, lines).map(s => show(s.parts))
const uses = (ingredients: string[], ...lines: string[]) => annotateSteps(ingredients, lines).map(s => s.uses)

describe('amountText', () => {
  it.each([
    ['2 tbsp olive oil', '2 tbsp'],
    ['4-5 cloves garlic', '4-5 cloves'],
    ['100g oyster mushrooms', '100g'],
    ['1½ tsp salt, divided', '1½ tsp'],
    ['2 x 400g tins of green lentils, drained', '2 x 400g tins'],
    ['1 tin of plum tomatoes', '1 tin'],
    ['2 onions', '2'],
    ['½ lemon', '½'],
    ['Salt & pepper', null],
    ['Zest of 1 lemon', null],
  ])('%s', (line, amount) => {
    expect(amountText(line)).toBe(amount)
  })
})

describe('ingredients in steps', () => {
  it('shows the amount the first time an ingredient comes up', () => {
    expect(steps(['1 onion, diced', '4-5 cloves garlic', '250g red lentils'],
      'Fry the onion until soft, then add the garlic.',
      'Add the lentils and the garlic.',
    )).toEqual([
      'Fry the onion [1] until soft, then add the garlic [4-5 cloves].',
      'Add the lentils [250g] and the garlic.',
    ])
  })

  it('matches plurals and the last words of a longer name', () => {
    expect(steps(['2 tins chickpeas', '6 carrots finely chopped', '1 tsp fresh cracked black pepper', '2 tbsp toasted sesame seeds'],
      'Add the chickpea, carrot, black pepper and sesame seeds.',
    )).toEqual(['Add the chickpea [2 tins], carrot [6], black pepper [1 tsp] and sesame seeds [2 tbsp].'])
  })

  it('prefers the longest name and an exact name over a shared last word', () => {
    expect(steps(['2 tbsp rice vinegar', '150g rice', '1 lemon', '60ml lemon juice'],
      'Cook the rice, then whisk the rice vinegar with the lemon juice. Slice the lemon.',
    )).toEqual(['Cook the rice [150g], then whisk the rice vinegar [2 tbsp] with the lemon juice [60ml]. Slice the lemon [1].'])
  })

  it('does not guess a shared or generic last word', () => {
    expect(steps(['1 red pepper', '1 tsp garlic powder', '2 cloves garlic'],
      'Season with salt and pepper, then add the garlic powder.',
    )).toEqual(['Season with salt and pepper, then add the garlic powder [1 tsp].'])
  })

  it('skips the amount when the step already gives one', () => {
    expect(steps(['1 tsp cinnamon', '1½ tsp salt'], 'Add 1 tsp of cinnamon and ½ teaspoon each of salt.'))
      .toEqual(['Add 1 tsp of cinnamon and ½ teaspoon each of salt.'])
  })

  it('puts the amount after "lime juice" and skips it after a written-out number', () => {
    expect(steps(['2 limes (juiced)', '1 tbsp avocado oil'], 'Toss in one tablespoon of the oil, then add the lime juice.'))
      .toEqual(['Toss in one tablespoon of the oil, then add the lime juice [2].'])
  })

  it('does not treat "peanut butter" as peanuts', () => {
    expect(steps(['65g crushed peanuts', '3 tbsp peanut butter'], 'Whisk the peanut butter. Top with peanuts.'))
      .toEqual(['Whisk the peanut butter [3 tbsp]. Top with peanuts [65g].'])
  })

  it('works through repeated lines in order', () => {
    expect(steps(['½ tsp cumin', '½ tsp cumin'], 'Season the salmon with cumin.', 'Whisk the cumin into the dressing.'))
      .toEqual(['Season the salmon with cumin [½ tsp].', 'Whisk the cumin [½ tsp] into the dressing.'])
  })
})

describe('"all together" steps', () => {
  const salad = ['200g spinach', '1 tin tuna', 'Olive oil']

  it('lists every ingredient when nothing has been used yet', () => {
    expect(uses(salad, 'Combine all ingredients and enjoy!')).toEqual([salad])
  })

  it('lists the remaining ingredients', () => {
    expect(uses(['80ml maple syrup', '240ml blueberries', '90g oats', '75g peanut butter'],
      'Simmer the blueberries.', 'In a bowl mix all the remaining ingredients together.',
    )).toEqual([[], ['80ml maple syrup', '90g oats', '75g peanut butter']])
  })

  it('lists what has gone in since the last "together" step', () => {
    expect(uses(['300g peas', '1 tbsp miso', '2 spring onions', '4 slices sourdough'],
      'Blanch the peas.', 'Add the miso and spring onions to the peas.', 'Blend the ingredients together.', 'Toast the sourdough.',
    )).toEqual([[], [], ['300g peas', '1 tbsp miso', '2 spring onions'], []])
  })

  it('counts "lime juice" and "miso paste" as the lime and the miso', () => {
    expect(uses(['300g peas', '1 tbsp miso', '½ lime'], 'Add the miso paste and lime juice to the peas.', 'Blend the ingredients together.'))
      .toEqual([[], ['300g peas', '1 tbsp miso', '½ lime']])
  })

  it('gives no list when the step means one part of the recipe', () => {
    expect(uses(['2 tins chickpeas', '1 lime', '2 tbsp mayo'], 'Roast the chickpeas.', 'Make the dressing by whisking all ingredients.'))
      .toEqual([[], []])
  })

  it('does not read "until everything is warm" as using everything', () => {
    expect(uses(['130g almonds'], 'Place over a medium heat until everything has warmed through.')).toEqual([[]])
  })

  it('leaves a step alone when it names its own ingredients', () => {
    expect(uses(['3 tbsp peanut butter', '400ml coconut milk', '1 lime'], 'Whisk together the peanut butter and coconut milk.'))
      .toEqual([[]])
  })
})

describe('timers', () => {
  it('turns times into timers, starting from the low end of a range', () => {
    const [step] = annotateSteps([], ['Simmer for 15–20 mins, then rest for 5 minutes.'])
    expect(show(step.parts)).toBe('Simmer for {15–20 mins}, then rest for {5 minutes}.')
    expect(step.parts.filter(p => p.kind === 'timer').map(p => p.kind === 'timer' && p.seconds)).toEqual([900, 300])
  })
})
