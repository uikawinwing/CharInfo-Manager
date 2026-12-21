import { collectStatusEffects, type CurrentCharacterSnapshot } from './currentCharacterLibrary.ts';

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function resource(value: unknown) {
  const current = record(value) ? value.当前 : value;
  const limit = record(value) ? value.上限 : null;
  const max = record(limit) ? Number(limit._基础) + Number(limit.额外 ?? 0) : limit;
  return {
    current: typeof current === 'number' ? current : null,
    max: typeof max === 'number' && max > 0 ? max : null,
  };
}

export function characterStatus(c: CurrentCharacterSnapshot) {
  const data = c.data;
  const values = record(data.资源) ? data.资源 : {};
  const equipment = record(data.装备)
    ? Object.entries(data.装备).flatMap(([name, item]) => {
        if (!record(item)) return [];
        return [
          {
            name,
            slot: String(item.位置 ?? ''),
            quality: String(item.品质 ?? ''),
            description: String(item.描述 ?? ''),
          },
        ];
      })
    : [];
  return {
    thought: c.innerThought,
    present: c.inScene,
    affinity: c.affinity,
    resources: {
      HP: resource(data.生命值 ?? values.HP),
      SP: resource(data.体力值 ?? values.SP),
      MP: resource(data.法力值 ?? values.MP),
    },
    equipment,
    effects: collectStatusEffects(data),
  };
}
export type CharacterStatus = ReturnType<typeof characterStatus>;
export type StatusBaseline = { messageId: number; status: CharacterStatus };

export function statusChanges(now: CharacterStatus, before?: CharacterStatus) {
  const changes: { label: string; from: string; to: string; delta?: number }[] = [];
  if (!before) return changes;
  function compare(label: string, a: string | number | null, b: string | number | null) {
    if (a === b || a == null || b == null) return;
    const delta = typeof a === 'number' && typeof b === 'number' ? Number((b - a).toFixed(6)) : undefined;
    changes.push({ label, from: String(a), to: String(b), delta });
  }
  compare('好感度', before.affinity, now.affinity);
  compare('心里话', before.thought || '暂无', now.thought || '暂无');
  compare('在场状态', before.present ? '在场' : '不在场', now.present ? '在场' : '不在场');
  for (const key of ['HP', 'SP', 'MP'] as const) {
    compare(key, before.resources[key].current, now.resources[key].current);
    compare(`${key} 上限`, before.resources[key].max, now.resources[key].max);
  }
  function bySlot(items: CharacterStatus['equipment']) {
    const slots = new Map<string, string[]>();
    for (const item of items) {
      const slot = item.slot || '装备';
      const names = slots.get(slot) ?? [];
      names.push([item.name, item.quality].filter(Boolean).join(' · '));
      slots.set(slot, names);
    }
    return slots;
  }
  const oldGear = bySlot(before.equipment),
    gear = bySlot(now.equipment);
  for (const slot of new Set([...oldGear.keys(), ...gear.keys()])) {
    compare(slot, oldGear.get(slot)?.sort().join('、') || '未装备', gear.get(slot)?.sort().join('、') || '已卸下');
  }
  const describe = (effect: CharacterStatus['effects'][number]) =>
    [effect.type, effect.stacks > 0 ? `${effect.stacks} 层` : '', effect.duration, effect.description, effect.source]
      .filter(Boolean)
      .join(' · ') || '生效中';
  const previous = new Map(before.effects.map(e => [e.name, describe(e)]));
  for (const effect of now.effects) {
    compare(effect.name, previous.get(effect.name) ?? '未生效', describe(effect));
    previous.delete(effect.name);
  }
  for (const [name, description] of previous) compare(name, description, '已结束');
  return changes;
}
