import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { LocaleProvider } from '@/core/i18n/client';
import { FoodPhotoEditor } from './food-photo-editor';
vi.mock('../data/custom-food-photo', () => ({ saveFoodPhoto: vi.fn() }));

it('offers a named photo action for imported custom food and a replacement for an existing photo', () => {
  const food = { id: 'food', name: 'Egg', photo: null, custom: true, kcal: 100, protein: 10, carbs: 1, fat: 6 };
  const render = (photo: string | null, custom = true) => renderToStaticMarkup(createElement(LocaleProvider, { locale: 'en' },
    createElement(FoodPhotoEditor, { food: { ...food, photo, custom }, onSaved() {} })));
  expect(render(null)).toContain('Food photo: Egg');
  expect(render(null)).toContain('Add photo');
  expect(render('captain-food-photos/captain/photo.jpg')).toContain('Edit photo');
  expect(render(null, false)).toBe('');
});
