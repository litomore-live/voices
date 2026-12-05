function normalizeName(name) {
  return name.normalize('NFKC').toLowerCase().replace(/\s+/gu, '')
    .replace(/^siri([一二三四])/u, (_, number) => 'siri' + ('一二三四'.indexOf(number) + 1));
}

export function createPickerCatalog(voices) {
  const idsByName = new Map();
  const namesById = new Map();
  for (const {displayName, identifier, name} of voices) {
    const key = normalizeName(displayName);
    if (!key || idsByName.has(key)) throw new Error(`Empty or duplicate picker name: ${displayName}`);
    const id = identifier ?? name;
    idsByName.set(key, id);
    namesById.set(id, displayName);
  }
  return {
    resolve: input => idsByName.get(normalizeName(input)) ?? input,
    displayName: id => namesById.get(id),
  };
}
