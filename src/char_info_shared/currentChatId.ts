export function currentChatId(): string {
  const id = SillyTavern.getCurrentChatId();
  if (!id) return '';
  const group = SillyTavern.groupId;
  return JSON.stringify(group ? ['group', group, id] : ['character', SillyTavern.characterId, id]);
}
