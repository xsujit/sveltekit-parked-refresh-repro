import { form, query } from '$app/server';

// In-memory "database": each course has one instructor. A test uses a course id of its own.
const instructors = new Map();

export const getCourse = query('unchecked', (id) => ({
  id,
  instructor: instructors.get(id) ?? 'Old name'
}));

// Any form with the default behaviour: after it succeeds, the client calls `refreshAll()`.
export const touch = form('unchecked', () => ({ touched: true }));

export const rename = form('unchecked', (data) => {
  instructors.set(String(data.id), String(data.name));
  return { renamed: true };
});

