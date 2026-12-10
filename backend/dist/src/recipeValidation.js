"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseRecipeId = parseRecipeId;
exports.parseRecipeListQuery = parseRecipeListQuery;
exports.parseRecipeCreateBody = parseRecipeCreateBody;
exports.parseRecipeUpdateBody = parseRecipeUpdateBody;
exports.parseRecipeDeleteBody = parseRecipeDeleteBody;
const mealTimes = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];
const queryKeys = new Set([
    'cursor',
    'limit',
    'maxPrice',
    'mealTime',
    'isVegan',
    'isVegetarian',
    'maxPrepTime',
    'cuisine',
    'search',
]);
const recipeKeys = new Set([
    'name',
    'price',
    'cuisine',
    'prepTime',
    'mealTime',
    'isVegan',
    'isVegetarian',
    'ingredients',
    'instructions',
]);
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function optionalQueryString(query, key) {
    const value = query[key];
    if (value === undefined)
        return { ok: true, value: undefined };
    if (typeof value !== 'string') {
        return { ok: false, error: `${key} must be a single string value` };
    }
    return { ok: true, value };
}
function optionalQueryNumber(query, key, integer = false) {
    const raw = optionalQueryString(query, key);
    if (!raw.ok)
        return raw;
    if (raw.value === undefined || raw.value.trim() === '') {
        return { ok: true, value: undefined };
    }
    const value = Number(raw.value);
    if (!Number.isFinite(value) || (integer && !Number.isInteger(value))) {
        return {
            ok: false,
            error: `${key} must be a ${integer ? 'whole' : 'valid'} number`,
        };
    }
    return { ok: true, value };
}
function parsePositiveInteger(value, field) {
    if (!/^[1-9]\d*$/.test(value)) {
        return { ok: false, error: `${field} must be a positive integer` };
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed)) {
        return { ok: false, error: `${field} must be a safe integer` };
    }
    return { ok: true, value: parsed };
}
function parseRecipeId(value) {
    const parsed = parsePositiveInteger(value, 'Recipe ID');
    return parsed.ok ? parsed.value : undefined;
}
function parseRecipeListQuery(input) {
    if (!isRecord(input))
        return { ok: false, error: 'Query parameters must be an object' };
    const unknownKey = Object.keys(input).find((key) => !queryKeys.has(key));
    if (unknownKey)
        return { ok: false, error: `Unknown query parameter: ${unknownKey}` };
    const limitValue = optionalQueryString(input, 'limit');
    if (!limitValue.ok)
        return limitValue;
    const limit = limitValue.value === undefined
        ? { ok: true, value: 20 }
        : parsePositiveInteger(limitValue.value, 'limit');
    if (!limit.ok)
        return limit;
    if (limit.value > 100) {
        return { ok: false, error: 'limit must not exceed 100' };
    }
    const cursorValue = optionalQueryString(input, 'cursor');
    if (!cursorValue.ok)
        return cursorValue;
    const cursor = cursorValue.value === undefined
        ? { ok: true, value: undefined }
        : parsePositiveInteger(cursorValue.value, 'cursor');
    if (!cursor.ok)
        return cursor;
    const maxPrice = optionalQueryNumber(input, 'maxPrice');
    if (!maxPrice.ok)
        return maxPrice;
    const maxPrepTime = optionalQueryNumber(input, 'maxPrepTime', true);
    if (!maxPrepTime.ok)
        return maxPrepTime;
    const mealTimeValue = optionalQueryString(input, 'mealTime');
    if (!mealTimeValue.ok)
        return mealTimeValue;
    const mealTime = mealTimeValue.value?.trim().toUpperCase();
    if (mealTime && !mealTimes.includes(mealTime)) {
        return { ok: false, error: 'mealTime must be BREAKFAST, LUNCH, DINNER, or SNACK' };
    }
    const isVeganValue = optionalQueryString(input, 'isVegan');
    if (!isVeganValue.ok)
        return isVeganValue;
    if (isVeganValue.value !== undefined &&
        isVeganValue.value !== 'true' &&
        isVeganValue.value !== 'false') {
        return { ok: false, error: 'isVegan must be true or false' };
    }
    const isVegetarianValue = optionalQueryString(input, 'isVegetarian');
    if (!isVegetarianValue.ok)
        return isVegetarianValue;
    if (isVegetarianValue.value !== undefined &&
        isVegetarianValue.value !== 'true' &&
        isVegetarianValue.value !== 'false') {
        return { ok: false, error: 'isVegetarian must be true or false' };
    }
    const cuisine = optionalQueryString(input, 'cuisine');
    if (!cuisine.ok)
        return cuisine;
    const search = optionalQueryString(input, 'search');
    if (!search.ok)
        return search;
    return {
        ok: true,
        value: {
            filters: {
                maxPrice: maxPrice.value,
                maxPrepTime: maxPrepTime.value,
                mealTime: mealTime,
                isVegan: isVeganValue.value === undefined ? undefined : isVeganValue.value === 'true',
                isVegetarian: isVegetarianValue.value === undefined
                    ? undefined
                    : isVegetarianValue.value === 'true',
                cuisine: cuisine.value,
                search: search.value,
            },
            pagination: { cursor: cursor.value, limit: limit.value },
        },
    };
}
function validateStringField(body, key) {
    const value = body[key];
    if (typeof value !== 'string' || value.length === 0) {
        return { ok: false, error: `${key} must be a non-empty string` };
    }
    return { ok: true, value };
}
function validateNumberField(body, key) {
    const value = body[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return { ok: false, error: `${key} must be a finite number` };
    }
    if (key === 'prepTime' && !Number.isInteger(value)) {
        return { ok: false, error: 'prepTime must be a whole number' };
    }
    return { ok: true, value };
}
function validateMealTime(value) {
    if (typeof value !== 'string' || !mealTimes.includes(value)) {
        return { ok: false, error: 'mealTime must be BREAKFAST, LUNCH, DINNER, or SNACK' };
    }
    return { ok: true, value: value };
}
function validateBooleanField(body, key) {
    const value = body[key];
    if (typeof value !== 'boolean') {
        return { ok: false, error: `${key} must be a boolean` };
    }
    return { ok: true, value };
}
function validateIngredients(value) {
    if (!Array.isArray(value) || !value.every((ingredient) => typeof ingredient === 'string')) {
        return { ok: false, error: 'ingredients must be an array of strings' };
    }
    return { ok: true, value };
}
function validateRecipeKeys(body) {
    return Object.keys(body).find((key) => !recipeKeys.has(key));
}
function parseRecipeCreateBody(input) {
    if (!isRecord(input))
        return { ok: false, error: 'Request body must be an object' };
    const unknownKey = validateRecipeKeys(input);
    if (unknownKey)
        return { ok: false, error: `Unknown recipe field: ${unknownKey}` };
    const name = validateStringField(input, 'name');
    if (!name.ok)
        return name;
    const price = validateNumberField(input, 'price');
    if (!price.ok)
        return price;
    const cuisine = validateStringField(input, 'cuisine');
    if (!cuisine.ok)
        return cuisine;
    const prepTime = validateNumberField(input, 'prepTime');
    if (!prepTime.ok)
        return prepTime;
    const mealTime = validateMealTime(input.mealTime);
    if (!mealTime.ok)
        return mealTime;
    const isVegan = validateBooleanField(input, 'isVegan');
    if (!isVegan.ok)
        return isVegan;
    const isVegetarian = validateBooleanField(input, 'isVegetarian');
    if (!isVegetarian.ok)
        return isVegetarian;
    const ingredients = validateIngredients(input.ingredients);
    if (!ingredients.ok)
        return ingredients;
    const instructions = validateStringField(input, 'instructions');
    if (!instructions.ok)
        return instructions;
    return {
        ok: true,
        value: {
            name: name.value,
            price: price.value,
            cuisine: cuisine.value,
            prepTime: prepTime.value,
            mealTime: mealTime.value,
            isVegan: isVegan.value,
            isVegetarian: isVegetarian.value,
            ingredients: ingredients.value,
            instructions: instructions.value,
        },
    };
}
function parseRecipeUpdateBody(input) {
    if (!isRecord(input))
        return { ok: false, error: 'Request body must be an object' };
    const unknownKey = validateRecipeKeys(input);
    if (unknownKey)
        return { ok: false, error: `Unknown recipe field: ${unknownKey}` };
    const update = {};
    if ('name' in input) {
        const name = validateStringField(input, 'name');
        if (!name.ok)
            return name;
        update.name = name.value;
    }
    if ('price' in input) {
        const price = validateNumberField(input, 'price');
        if (!price.ok)
            return price;
        update.price = price.value;
    }
    if ('cuisine' in input) {
        const cuisine = validateStringField(input, 'cuisine');
        if (!cuisine.ok)
            return cuisine;
        update.cuisine = cuisine.value;
    }
    if ('prepTime' in input) {
        const prepTime = validateNumberField(input, 'prepTime');
        if (!prepTime.ok)
            return prepTime;
        update.prepTime = prepTime.value;
    }
    if ('mealTime' in input) {
        const mealTime = validateMealTime(input.mealTime);
        if (!mealTime.ok)
            return mealTime;
        update.mealTime = mealTime.value;
    }
    if ('isVegan' in input) {
        const isVegan = validateBooleanField(input, 'isVegan');
        if (!isVegan.ok)
            return isVegan;
        update.isVegan = isVegan.value;
    }
    if ('isVegetarian' in input) {
        const isVegetarian = validateBooleanField(input, 'isVegetarian');
        if (!isVegetarian.ok)
            return isVegetarian;
        update.isVegetarian = isVegetarian.value;
    }
    if ('ingredients' in input) {
        const ingredients = validateIngredients(input.ingredients);
        if (!ingredients.ok)
            return ingredients;
        update.ingredients = ingredients.value;
    }
    if ('instructions' in input) {
        const instructions = validateStringField(input, 'instructions');
        if (!instructions.ok)
            return instructions;
        update.instructions = instructions.value;
    }
    return { ok: true, value: update };
}
function parseRecipeDeleteBody(input) {
    if (!isRecord(input))
        return { ok: false, error: 'Request body must be an object' };
    if (!Array.isArray(input.ids) || input.ids.length === 0) {
        return { ok: false, error: 'ids must be a non-empty array of positive integers' };
    }
    if (!input.ids.every((id) => typeof id === 'number' && Number.isSafeInteger(id) && id > 0)) {
        return { ok: false, error: 'ids must be a non-empty array of positive integers' };
    }
    return { ok: true, value: input.ids };
}
