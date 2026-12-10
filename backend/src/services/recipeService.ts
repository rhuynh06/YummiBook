import { PrismaClient } from '../../generated/prisma';
import type { Food } from '../../generated/prisma';
import { buildRecipeFindManyArgs, paginateItems } from '../recipeQueries';
import type { CreateRecipeData, RecipeFilters, RecipePagination } from '../recipeValidation';

const prisma = new PrismaClient();

interface RecipeResponse extends Omit<Food, 'ingredients'> {
  ingredients: string[];
}

interface GetRecipesResponse {
  data: RecipeResponse[];
  nextCursor: number | null;
  hasMore: boolean;
}

class RecipeService {
  async getRecipes(
    filters: RecipeFilters = {},
    pagination: RecipePagination = { limit: 20 },
  ): Promise<GetRecipesResponse> {
    const foods = await prisma.food.findMany(buildRecipeFindManyArgs(filters, pagination));
    const page = paginateItems(foods, pagination.limit);

    return {
      data: page.data.map((food) => this.parseIngredients(food)),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }

  parseIngredients(food: Food): RecipeResponse {
    try {
      return {
        ...food,
        ingredients: JSON.parse(food.ingredients || '[]'),
      };
    } catch (error) {
      console.error('Error parsing ingredients for food:', food.id, error);
      return {
        ...food,
        ingredients: [],
      };
    }
  }

  async getRecipeById(id: number): Promise<RecipeResponse | null> {
    const recipe = await prisma.food.findUnique({ where: { id } });
    return recipe ? this.parseIngredients(recipe) : null;
  }

  async createRecipe(data: CreateRecipeData): Promise<RecipeResponse> {
    const { ingredients, ...rest } = data;
    const newRecipe = await prisma.food.create({
      data: {
        ...rest,
        ingredients: JSON.stringify(ingredients),
      },
    });

    return this.parseIngredients(newRecipe);
  }

  async updateRecipe(id: number, data: Partial<CreateRecipeData>): Promise<RecipeResponse> {
    const { ingredients, ...rest } = data;
    const updatedRecipe = await prisma.food.update({
      where: { id },
      data: {
        ...rest,
        ...(ingredients === undefined ? {} : { ingredients: JSON.stringify(ingredients) }),
      },
    });

    return this.parseIngredients(updatedRecipe);
  }

  async deleteRecipes(ids: number[]): Promise<number[]> {
    await prisma.food.deleteMany({ where: { id: { in: ids } } });
    return ids;
  }
}

export default new RecipeService();
