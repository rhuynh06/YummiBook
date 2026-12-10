import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseRecipeCreateBody,
  parseRecipeDeleteBody,
  parseRecipeId,
  parseRecipeListQuery,
  parseRecipeUpdateBody,
} from '../src/recipeValidation';
import { buildRecipeFindManyArgs, paginateItems } from '../src/recipeQueries';
import { generateUniqueRecipes } from '../prisma/seedGenerator';

const validRecipe = {
  name: 'Lemon Rice',
  price: 4.5,
  cuisine: 'Indian',
  prepTime: 25,
  mealTime: 'DINNER',
  isVegan: true,
  isVegetarian: true,
  ingredients: ['rice', 'lemon'],
  instructions: 'Cook the rice.',
};

test('parses filters and pagination without losing false booleans', () => {
  const parsed = parseRecipeListQuery({
    cuisine: 'asian',
    search: 'lemon',
    maxPrice: '9.5',
    maxPrepTime: '30',
    mealTime: 'dinner',
    isVegan: 'false',
    isVegetarian: 'true',
    cursor: '12',
    limit: '100',
  });

  assert.deepEqual(parsed, {
    ok: true,
    value: {
      filters: {
        cuisine: 'asian',
        search: 'lemon',
        maxPrice: 9.5,
        maxPrepTime: 30,
        mealTime: 'DINNER',
        isVegan: false,
        isVegetarian: true,
      },
      pagination: { cursor: 12, limit: 100 },
    },
  });
});

test('uses a default page size and rejects malformed or oversized pagination', () => {
  const defaultPage = parseRecipeListQuery({});
  assert.equal(defaultPage.ok, true);
  if (defaultPage.ok) assert.deepEqual(defaultPage.value.pagination, { cursor: undefined, limit: 20 });

  for (const query of [
    { limit: '0' },
    { limit: '101' },
    { limit: '2.5' },
    { cursor: '0' },
    { cursor: '4x' },
    { maxPrepTime: '2.5' },
    { mealTime: 'BRUNCH' },
    { isVegan: 'yes' },
    { search: ['lemon'] },
    { unexpected: 'value' },
  ]) {
    const parsed = parseRecipeListQuery(query);
    assert.equal(parsed.ok, false, JSON.stringify(query));
  }
});

test('builds case-insensitive database filters before applying the cursor and limit', () => {
  const query = buildRecipeFindManyArgs(
    {
      cuisine: 'asian',
      search: 'lemon',
      maxPrice: 9.5,
      maxPrepTime: 30,
      mealTime: 'DINNER',
      isVegan: false,
    },
    { cursor: 12, limit: 20 },
  );

  assert.deepEqual(query, {
    where: {
      cuisine: { contains: 'asian', mode: 'insensitive' },
      OR: [
        { name: { contains: 'lemon', mode: 'insensitive' } },
        { cuisine: { contains: 'lemon', mode: 'insensitive' } },
        { ingredients: { contains: 'lemon', mode: 'insensitive' } },
      ],
      price: { lte: 9.5 },
      prepTime: { lte: 30 },
      mealTime: 'DINNER',
      isVegan: false,
      id: { gt: 12 },
    },
    take: 21,
    orderBy: { id: 'asc' },
  });
});

test('returns a cursor for the last returned matching item only when another page exists', () => {
  assert.deepEqual(
    paginateItems([{ id: 4 }, { id: 8 }, { id: 11 }], 2),
    { data: [{ id: 4 }, { id: 8 }], nextCursor: 8, hasMore: true },
  );
  assert.deepEqual(
    paginateItems([{ id: 4 }, { id: 8 }], 2),
    { data: [{ id: 4 }, { id: 8 }], nextCursor: null, hasMore: false },
  );
});

test('validates create, partial update, and delete request bodies', () => {
  assert.deepEqual(parseRecipeCreateBody(validRecipe), { ok: true, value: validRecipe });
  assert.equal(parseRecipeCreateBody({ ...validRecipe, price: '4.5' }).ok, false);
  assert.equal(parseRecipeCreateBody({ ...validRecipe, prepTime: 2.5 }).ok, false);
  assert.equal(parseRecipeCreateBody({ ...validRecipe, mealTime: 'BRUNCH' }).ok, false);
  assert.deepEqual(parseRecipeUpdateBody({ isVegan: false }), {
    ok: true,
    value: { isVegan: false },
  });
  assert.equal(parseRecipeUpdateBody({ extra: true }).ok, false);
  assert.deepEqual(parseRecipeDeleteBody({ ids: [1, 2] }), { ok: true, value: [1, 2] });
  assert.equal(parseRecipeDeleteBody({ ids: [1, '2'] }).ok, false);
  assert.equal(parseRecipeDeleteBody({ ids: [] }).ok, false);
  assert.equal(parseRecipeId('12'), 12);
  assert.equal(parseRecipeId('12x'), undefined);
});

test('generates seed instructions as multiple displayable steps', () => {
  const recipes = generateUniqueRecipes(20);

  for (const recipe of recipes) {
    const steps = recipe.instructions.split(/\r?\n/).filter(Boolean);
    assert.ok(steps.length >= 3, recipe.name);
  }
});
