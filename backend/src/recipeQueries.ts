import type { Food, Prisma } from '../generated/prisma';
import type { RecipeFilters, RecipePagination } from './recipeValidation';

export function buildRecipeWhereClause(filters: RecipeFilters): Prisma.FoodWhereInput {
  const where: Prisma.FoodWhereInput = {};

  if (filters.maxPrice !== undefined) {
    where.price = { lte: filters.maxPrice };
  }
  if (filters.mealTime !== undefined) {
    where.mealTime = filters.mealTime;
  }
  if (filters.isVegan !== undefined) {
    where.isVegan = filters.isVegan;
  }
  if (filters.isVegetarian !== undefined) {
    where.isVegetarian = filters.isVegetarian;
  }
  if (filters.maxPrepTime !== undefined) {
    where.prepTime = { lte: filters.maxPrepTime };
  }
  if (filters.cuisine && filters.cuisine.trim() !== '') {
    where.cuisine = { contains: filters.cuisine, mode: 'insensitive' };
  }
  if (filters.search && filters.search.trim() !== '') {
    where.OR = [
      { name: { contains: filters.search, mode: 'insensitive' } },
      { cuisine: { contains: filters.search, mode: 'insensitive' } },
      { ingredients: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  return where;
}

export function buildRecipeFindManyArgs(
  filters: RecipeFilters,
  pagination: RecipePagination,
): Prisma.FoodFindManyArgs {
  return {
    where: {
      ...buildRecipeWhereClause(filters),
      ...(pagination.cursor === undefined ? {} : { id: { gt: pagination.cursor } }),
    },
    take: pagination.limit + 1,
    orderBy: { id: 'asc' },
  };
}

export function paginateItems<T extends { id: number }>(
  items: T[],
  limit: number,
): { data: T[]; nextCursor: number | null; hasMore: boolean } {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;

  return {
    data,
    nextCursor: hasMore && data.length > 0 ? data[data.length - 1].id : null,
    hasMore,
  };
}
