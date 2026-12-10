"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../../generated/prisma");
const recipeQueries_1 = require("../recipeQueries");
const prisma = new prisma_1.PrismaClient();
class RecipeService {
    async getRecipes(filters = {}, pagination = { limit: 20 }) {
        const foods = await prisma.food.findMany((0, recipeQueries_1.buildRecipeFindManyArgs)(filters, pagination));
        const page = (0, recipeQueries_1.paginateItems)(foods, pagination.limit);
        return {
            data: page.data.map((food) => this.parseIngredients(food)),
            nextCursor: page.nextCursor,
            hasMore: page.hasMore,
        };
    }
    parseIngredients(food) {
        try {
            return {
                ...food,
                ingredients: JSON.parse(food.ingredients || '[]'),
            };
        }
        catch (error) {
            console.error('Error parsing ingredients for food:', food.id, error);
            return {
                ...food,
                ingredients: [],
            };
        }
    }
    async getRecipeById(id) {
        const recipe = await prisma.food.findUnique({ where: { id } });
        return recipe ? this.parseIngredients(recipe) : null;
    }
    async createRecipe(data) {
        const { ingredients, ...rest } = data;
        const newRecipe = await prisma.food.create({
            data: {
                ...rest,
                ingredients: JSON.stringify(ingredients),
            },
        });
        return this.parseIngredients(newRecipe);
    }
    async updateRecipe(id, data) {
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
    async deleteRecipes(ids) {
        await prisma.food.deleteMany({ where: { id: { in: ids } } });
        return ids;
    }
}
exports.default = new RecipeService();
