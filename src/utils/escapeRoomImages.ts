const roomImageModules = import.meta.glob('../assets/images/escape-rooms/*.{jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const sceneImageModules = import.meta.glob('../assets/images/escape-rooms/scenes/**/*.{jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const roomImageMap: Record<string, string> = {};
for (const [path, url] of Object.entries(roomImageModules)) {
  const name = path.split('/').pop()?.replace(/\.\w+$/, '');
  if (name) roomImageMap[name] = url;
}

const sceneImageMap: Record<string, string> = {};
for (const [path, url] of Object.entries(sceneImageModules)) {
  const match = path.match(/\/scenes\/(.+)\.\w+$/);
  if (match) sceneImageMap[match[1]] = url;
}

export const getRoomImage = (id: string): string | undefined => roomImageMap[id];
export const getSceneImage = (key: string): string | undefined => sceneImageMap[key];
