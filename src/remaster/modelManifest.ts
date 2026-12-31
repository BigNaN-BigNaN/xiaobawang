export function modelManifest(models: { id: string; file: string }[]) {
  const ids = new Set<string>(),
    files = new Set<string>();
  return models.map(({ id, file }) => {
    if (
      typeof id !== "string" ||
      file !== id + ".glb" ||
      !/^[a-z0-9_]+\.glb$/.test(file)
    )
      throw Error("Invalid model mapping: " + id + " -> " + file);
    if (ids.has(id) || files.has(file)) throw Error("Duplicate model: " + file);
    ids.add(id);
    files.add(file);
    return { id, file };
  });
}
