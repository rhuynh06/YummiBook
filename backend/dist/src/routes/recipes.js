"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = require("../../generated/prisma");
const recipeService_1 = __importDefault(require("../services/recipeService"));
const recipeValidation_1 = require("../recipeValidation");
const router = express_1.default.Router();
function isMissingRecipeError(error) {
    return error instanceof prisma_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
router.get('/', async (req, res) => {
    const parsed = (0, recipeValidation_1.parseRecipeListQuery)(req.query);
    if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
    }
    try {
        const result = await recipeService_1.default.getRecipes(parsed.value.filters, parsed.value.pagination);
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching recipes:', error);
        res.status(500).json({ error: 'Error fetching recipes' });
    }
});
router.get('/:id', async (req, res) => {
    const id = (0, recipeValidation_1.parseRecipeId)(req.params.id);
    if (id === undefined) {
        res.status(400).json({ error: 'Invalid recipe ID' });
        return;
    }
    try {
        const recipe = await recipeService_1.default.getRecipeById(id);
        if (!recipe) {
            res.status(404).json({ error: 'Recipe not found' });
            return;
        }
        res.json(recipe);
    }
    catch (error) {
        console.error('Error fetching recipe:', error);
        res.status(500).json({ error: 'Error fetching recipe' });
    }
});
router.post('/', async (req, res) => {
    const parsed = (0, recipeValidation_1.parseRecipeCreateBody)(req.body);
    if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
    }
    try {
        const newRecipe = await recipeService_1.default.createRecipe(parsed.value);
        res.status(201).json(newRecipe);
    }
    catch (error) {
        console.error('Error creating recipe:', error);
        res.status(500).json({ error: 'Failed to create recipe' });
    }
});
router.put('/:id', async (req, res) => {
    const id = (0, recipeValidation_1.parseRecipeId)(req.params.id);
    if (id === undefined) {
        res.status(400).json({ error: 'Invalid recipe ID' });
        return;
    }
    const parsed = (0, recipeValidation_1.parseRecipeUpdateBody)(req.body);
    if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
    }
    try {
        const updatedRecipe = await recipeService_1.default.updateRecipe(id, parsed.value);
        res.json(updatedRecipe);
    }
    catch (error) {
        if (isMissingRecipeError(error)) {
            res.status(404).json({ error: 'Recipe not found' });
            return;
        }
        console.error('Error updating recipe:', error);
        res.status(500).json({ error: 'Failed to update recipe' });
    }
});
router.delete('/', async (req, res) => {
    const parsed = (0, recipeValidation_1.parseRecipeDeleteBody)(req.body);
    if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
    }
    try {
        const deletedIds = await recipeService_1.default.deleteRecipes(parsed.value);
        res.json({ deletedIds });
    }
    catch (error) {
        console.error('Error deleting recipes:', error);
        res.status(500).json({ error: 'Failed to delete recipes' });
    }
});
exports.default = router;
