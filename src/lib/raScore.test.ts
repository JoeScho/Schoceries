import { describe, expect, it } from 'vitest'
import { matchFactors, raLabel, raScore } from './raScore'

describe('matchFactors', () => {
  it.each([
    ['2 salmon fillets', 'oily-fish'],
    ['2 tbsp extra virgin olive oil', 'olive-oil'],
    ['1 tin chickpeas, drained', 'pulses'],
    ['400g tin kidney beans', 'pulses'],
    ['50g porridge oats', 'whole-grains'],
    ['A handful of walnuts', 'nuts-seeds'],
    ['100g baby spinach', 'greens'],
    ['1 tsp ground turmeric', 'spices'],
    ['6 rashers smoked bacon', 'processed-meat'],
    ['500g beef mince', 'red-meat'],
    ['Vegetable oil, for deep frying', 'fried'],
    ['100g caster sugar', 'sugar'],
    ['1 sheet puff pastry', 'refined-flour'],
    ['50g unsalted butter', 'saturated-fat'],
  ])('%s counts as %s', (line, id) => {
    expect(matchFactors(line)).toContain(id)
  })

  it.each([
    ['200g green beans', 'pulses'],
    ['1 tin baked beans', 'pulses'],
    ['500g turkey mince', 'red-meat'],
    ['6 veggie sausages', 'processed-meat'],
    ['2 tbsp peanut butter', 'saturated-fat'],
    ['1 tin butter beans', 'saturated-fat'],
    ['1 butternut squash', 'saturated-fat'],
    ['400ml coconut cream', 'saturated-fat'],
    ['150g sugar snap peas', 'sugar'],
    ['50g dark chocolate', 'sugar'],
    ['250g cherry tomatoes', 'berries'],
    ['500ml beef stock', 'red-meat'],
    ['Chicken stir-fry', 'fried'],
  ])('%s does not count as %s', (line, id) => {
    expect(matchFactors(line)).not.toContain(id)
  })
})

describe('raScore', () => {
  it('scores a salmon traybake very highly', () => {
    const s = raScore(['2 salmon fillets', '2 tbsp olive oil', '1 head broccoli', '100g spinach', '250g cherry tomatoes', '1 lemon'])
    expect(s.score).toBe(10)
    expect(raLabel(s)).toBe('10/10 · Very RA-friendly')
    expect(s.helps[0]).toBe('oily fish')
  })

  it('scores a lentil dal highly', () => {
    const s = raScore(['250g red lentils', '1 onion', '3 garlic cloves', 'Thumb of ginger', '1 tsp turmeric', '400g tin chopped tomatoes', '100g spinach', '400ml coconut milk'])
    expect(s.score).toBeGreaterThanOrEqual(8)
  })

  it('scores carbonara low because of the pancetta', () => {
    const s = raScore(['300g spaghetti', '150g pancetta', '3 eggs', '50g parmesan', 'Black pepper'])
    expect(s.score).toBe(2.5)
    expect(s.hurts).toEqual(['processed meat'])
    expect(raLabel(s)).toBe('3/10 · Less RA-friendly')
  })

  it('scores brownies low', () => {
    const s = raScore(['200g butter', '200g milk chocolate', '250g caster sugar', '3 eggs', '100g plain flour'])
    expect(s.score).toBe(3)
  })

  it('scores fish and chips low for the frying', () => {
    expect(raScore(['2 cod fillets', '200g plain flour', '1kg potatoes', 'Vegetable oil, for deep frying']).score).toBe(3)
  })

  it('counts each thing once however many lines mention it', () => {
    expect(raScore(['1 tbsp olive oil', '2 tbsp olive oil', '1 salmon fillet']).score).toBe(9)
  })

  it('caps the veg bonus', () => {
    const s = raScore(['carrot', 'courgette', 'aubergine', 'red pepper', 'onion', 'leek', 'celery', 'beetroot'])
    expect(s.veg).toBe(8)
    expect(s.score).toBe(7.5)
  })

  it('does not count herbs, potatoes or citrus as veg', () => {
    expect(raScore(['1kg potatoes', 'Handful of parsley', '1 lemon', 'Juice of 1 lime', '500g new potatoes']).veg).toBe(0)
    expect(raScore(['2 sweet potatoes']).veg).toBe(1)
  })

  it('says when there is nothing to judge', () => {
    const s = raScore(['3 eggs', '1 tsp salt'])
    expect(s.scored).toBe(false)
    expect(s.score).toBe(5)
    expect(raLabel(s)).toBe('RA-friendly: not enough to judge')
  })
})
