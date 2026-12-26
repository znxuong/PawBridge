export const savedPetsKey = 'pawbridge.saved-pets';

export function readSavedPets() {
  try {
    const stored = JSON.parse(localStorage.getItem(savedPetsKey));
    return Array.isArray(stored) ? [...new Set(stored.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))] : [];
  } catch {
    return [];
  }
}

export function writeSavedPets(ids) {
  localStorage.setItem(savedPetsKey, JSON.stringify(ids));
}

const demoPets = new Set(['biscuit', 'mochi', 'clover', 'pip', 'peanut', 'pebble']);

export function petImagePath(pet) {
  const name = pet.name.toLowerCase();
  return pet.imageUrl?.trim() || (demoPets.has(name) ? '/pets/' + name + '.webp' : '/pet-lineup.webp');
}
