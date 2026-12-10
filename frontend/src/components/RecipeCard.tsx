import { useState } from 'react';
import {
  Card,
  Text,
  Badge,
  Group,
  Stack,
  Button,
  Modal,
  TextInput,
  Textarea,
  Checkbox,
  Select,
} from '@mantine/core';
import { IconClock, IconCurrencyDollar } from '@tabler/icons-react';
import type { Recipe } from '../types/recipe';
import { api } from '../services/api';
import { cuisineOptions } from '../types/recipe';

function getInstructionSteps(instructions: string): string[] {
  return instructions
    .split(/\r?\n+/)
    .flatMap((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return [];

      const unmarkedLine = trimmedLine.replace(/^(?:(?:step\s*)?\d+[.):]?|[-*])\s+/i, '');
      return unmarkedLine
        .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
        .map((step) => step.replace(/^(?:(?:step\s*)?\d+[.):]?|[-*])\s+/i, ''));
    })
    .map((step) => step.trim())
    .filter(Boolean);
}

interface RecipeCardProps {
  recipe: Recipe;
  onEdit?: (updatedRecipe: Recipe) => void;
  deleteMode?: boolean;
  isSelectedForDelete?: boolean;
  onSelectDelete?: () => void;
}

export function RecipeCard({
  recipe,
  onEdit,
  deleteMode = false,
  isSelectedForDelete = false,
  onSelectDelete,
}: RecipeCardProps) {
  const [viewOpened, setViewOpened] = useState(false);
  const [editOpened, setEditOpened] = useState(false);
  const [fullRecipe, setFullRecipe] = useState<Recipe>(recipe);
  const [form, setForm] = useState<Recipe>(recipe);

  const getMealTimeColor = (mealTime: string) => {
    switch (mealTime) {
      case 'BREAKFAST': return 'yellow';
      case 'LUNCH': return 'orange';
      case 'DINNER': return 'red';
      case 'SNACK': return 'green';
      default: return 'blue';
    }
  };

  const handleChange = <K extends keyof Recipe,>(field: K, value: Recipe[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSave = async () => {
    try {
      const updated = await api.updateRecipe(form.id, {
        ...form,
        ingredients: form.ingredients,
      });
      setForm(updated);
      setFullRecipe(updated);
      setEditOpened(false);
      onEdit?.(updated);
    } catch (err) {
      console.error('Failed to update recipe', err);
      alert('Failed to update recipe. Please try again.');
    }
  };

  const handleCardClick = () => {
    if (deleteMode && onSelectDelete) {
      onSelectDelete();
    }
  };

  return (
    <>
      <Card
        shadow="sm"
        padding="md"
        radius="md"
        withBorder
        style={{
          height: '100%',
          maxWidth: '100%',
          border: isSelectedForDelete ? '2px solid var(--mantine-color-red-6)' : undefined,
          cursor: deleteMode ? 'pointer' : 'default',
        }}
        onClick={handleCardClick}
      >
        <Stack gap="sm" h="100%">
          <Group justify="space-between" align="flex-start" gap="xs">
            <div style={{ minWidth: 0 }}>
              <Text fw={600} size="md" lineClamp={2}>{fullRecipe.name}</Text>
              <Text size="xs" c="dimmed" lineClamp={1}>{fullRecipe.cuisine}</Text>
            </div>
            <Badge color={getMealTimeColor(fullRecipe.mealTime)} variant="light">
              {fullRecipe.mealTime}
            </Badge>
          </Group>

          <Group gap="xs">
            {fullRecipe.isVegan && <Badge color="green" variant="light">Vegan</Badge>}
            {fullRecipe.isVegetarian && <Badge color="teal" variant="light">Vegetarian</Badge>}
          </Group>

          <Group gap="md" wrap="wrap">
            <Group gap={6}>
              <IconClock size={16} />
              <Text size="sm">{fullRecipe.prepTime} min</Text>
            </Group>
            <Group gap={6}>
              <IconCurrencyDollar size={16} />
              <Text size="sm">${fullRecipe.price.toFixed(2)}</Text>
            </Group>
          </Group>

          <div style={{ flex: 1 }}>
            <Text size="xs" fw={600} c="dimmed">Ingredients</Text>
            <Text size="sm" c="dimmed" lineClamp={2}>
              {fullRecipe.ingredients.join(', ')}
            </Text>
          </div>

          {!deleteMode && (
            <Group grow>
              <Button onClick={() => setViewOpened(true)} variant="light">Recipe</Button>
              <Button onClick={() => setEditOpened(true)} variant="outline">Edit</Button>
            </Group>
          )}
        </Stack>
      </Card>

      {/* View Modal */}
<Modal
  opened={viewOpened}
  onClose={() => setViewOpened(false)}
  title={fullRecipe.name}
  size="lg"
  centered
>
  <Stack gap="md">
    <Text>
      <Text component="span" color="blue" fw={600}>Cuisine:</Text> {fullRecipe.cuisine}
    </Text>
    <Text>
      <Text component="span" color="blue" fw={600}>Meal Time:</Text> {fullRecipe.mealTime}
    </Text>
    <Text>
      <Text component="span" color="blue" fw={600}>Preparation Time:</Text> {fullRecipe.prepTime} min
    </Text>
    <Text>
      <Text component="span" color="blue" fw={600}>Price:</Text> ${fullRecipe.price.toFixed(2)}
    </Text>

    <div>
      <Text color="blue" fw={600} mb={4}>Ingredients:</Text>
      <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.6 }}>
        {fullRecipe.ingredients.map((ing, i) => (
          <li key={i}>{ing}</li>
        ))}
      </ul>
    </div>

    {fullRecipe.instructions && (
      <div>
        <Text color="blue" fw={600} mb={4}>Instructions:</Text>
        <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.5rem' }}>
          {getInstructionSteps(fullRecipe.instructions).map((step, index) => (
            <li key={index}>
              <Text component="span" size="sm" style={{ lineHeight: 1.6 }}>
                {step}
              </Text>
            </li>
          ))}
        </ol>
      </div>
    )}
  </Stack>
</Modal>


      {/* Edit Modal */}
      <Modal opened={editOpened} onClose={() => setEditOpened(false)} title={`Edit: ${form.name}`} size="lg" centered>
        <Stack>
          <TextInput
            label="Name"
            value={form.name}
            onChange={(e) => handleChange('name', e.currentTarget.value)}
            required
          />
          <Select
            label="Cuisine"
            placeholder="Select cuisine"
            value={form.cuisine}
            onChange={(val) => handleChange('cuisine', val ?? '')}
            data={cuisineOptions}
            searchable
            clearable
            required
          />
          <Select
            label="Meal Time"
            value={form.mealTime}
            onChange={(val) => handleChange('mealTime', val ?? '')}
            data={[
              { value: 'BREAKFAST', label: 'Breakfast' },
              { value: 'LUNCH', label: 'Lunch' },
              { value: 'DINNER', label: 'Dinner' },
              { value: 'SNACK', label: 'Snack' },
            ]}
            required
          />
          <TextInput
            label="Prep Time (minutes)"
            type="number"
            value={form.prepTime}
            onChange={(e) => handleChange('prepTime', Number(e.currentTarget.value))}
            required
          />
          <TextInput
            label="Price ($)"
            type="number"
            value={form.price}
            onChange={(e) => handleChange('price', Number(e.currentTarget.value))}
            required
          />
          <Textarea
            label="Ingredients (comma separated)"
            value={form.ingredients.join(', ')}
            onChange={(e) => handleChange('ingredients', e.currentTarget.value.split(',').map(s => s.trim()))}
            required
          />
          <Textarea
            label="Instructions"
            value={form.instructions || ''}
            onChange={(e) => handleChange('instructions', e.currentTarget.value)}
            required
          />
          <Checkbox
            label="Vegan"
            checked={form.isVegan}
            onChange={(e) => handleChange('isVegan', e.currentTarget.checked)}
          />
          <Checkbox
            label="Vegetarian"
            checked={form.isVegetarian}
            onChange={(e) => handleChange('isVegetarian', e.currentTarget.checked)}
          />
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setEditOpened(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}