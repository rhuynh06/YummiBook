import express, { type Request, type Response, type Router } from 'express';
import { Prisma } from '../../generated/prisma';
import recipeService from '../services/recipeService';
import {
  parseRecipeCreateBody,
  parseRecipeDeleteBody,
  parseRecipeId,
  parseRecipeListQuery,
  parseRecipeUpdateBody,
} from '../recipeValidation';

const router: Router = express.Router();

function isMissingRecipeError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const parsed = parseRecipeListQuery(req.query);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await recipeService.getRecipes(parsed.value.filters, parsed.value.pagination);
    res.json(result);
  } catch (error) {
    console.error('Error fetching recipes:', error);
    res.status(500).json({ error: 'Error fetching recipes' });
  }
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  const id = parseRecipeId(req.params.id);
  if (id === undefined) {
    res.status(400).json({ error: 'Invalid recipe ID' });
    return;
  }

  try {
    const recipe = await recipeService.getRecipeById(id);
    if (!recipe) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }

    res.json(recipe);
  } catch (error) {
    console.error('Error fetching recipe:', error);
    res.status(500).json({ error: 'Error fetching recipe' });
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const parsed = parseRecipeCreateBody(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const newRecipe = await recipeService.createRecipe(parsed.value);
    res.status(201).json(newRecipe);
  } catch (error) {
    console.error('Error creating recipe:', error);
    res.status(500).json({ error: 'Failed to create recipe' });
  }
});

router.put('/:id', async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  const id = parseRecipeId(req.params.id);
  if (id === undefined) {
    res.status(400).json({ error: 'Invalid recipe ID' });
    return;
  }

  const parsed = parseRecipeUpdateBody(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const updatedRecipe = await recipeService.updateRecipe(id, parsed.value);
    res.json(updatedRecipe);
  } catch (error) {
    if (isMissingRecipeError(error)) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }

    console.error('Error updating recipe:', error);
    res.status(500).json({ error: 'Failed to update recipe' });
  }
});

router.delete('/', async (req: Request, res: Response): Promise<void> => {
  const parsed = parseRecipeDeleteBody(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const deletedIds = await recipeService.deleteRecipes(parsed.value);
    res.json({ deletedIds });
  } catch (error) {
    console.error('Error deleting recipes:', error);
    res.status(500).json({ error: 'Failed to delete recipes' });
  }
});

export default router;
