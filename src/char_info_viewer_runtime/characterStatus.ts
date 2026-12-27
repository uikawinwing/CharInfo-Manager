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

// Preserve scalar values, not references to objects that MVU can update in place.
function detailValues(data: Record<string, unknown>) {
  const values = new Map<string, { path: string[]; value: string | number }>();
  function visit(path: string[], value: unknown) {
    if (record(value)) {
      for (const [key, nested] of Object.entries(value)) {
        if (!key.startsWith('$') && key !== '_隐藏') visit([...path, key], nested);
      }
    } else if (Array.isArray(value)) {
      if (value.some(record)) value.forEach((item, index) => visit([...path, String(index + 1)], item));
      else values.set(JSON.stringify(path), { path, value: value.join('、') });
    } else if (value != null) {
      values.set(JSON.stringify(path), {
        path,
        value: typeof value === 'boolean' ? (value ? '是' : '否') : typeof value === 'number' ? value : String(value),
      });
    }
  }
  for (const key of [
    '等级',
    '生命层级',
    '种族',
    '身份',
    '职业',
    '标签',
    '属性',
    '技能',
    '背包',
    '资产',
    '登神长阶',
    '命定契约',
    '外貌',
    '着装',
    '性格',
    '喜爱',
    '背景故事',
  ]) {
    visit([key], data[key]);
  }
  return values;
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
    details: detailValues(data),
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

type ChangeKind = 'value' | 'equipment' | 'effect' | 'thought' | 'presence' | 'detail';
export function statusChanges(now: CharacterStatus, before?: CharacterStatus) {
  const changes: { kind: ChangeKind; path: string[]; label: string; from: string; to: string; delta?: number }[] = [];
  if (!before) return changes;
  function compare(
    label: string,
    a: string | number | null,
    b: string | number | null,
    kind: ChangeKind = 'value',
    path = [label],
  ) {
    if (a === b || a == null || b == null) return;
    const delta = typeof a === 'number' && typeof b === 'number' ? Number((b - a).toFixed(6)) : undefined;
    changes.push({ kind, path, label, from: String(a), to: String(b), delta });
  }
  compare('好感度', before.affinity, now.affinity);
  compare('心里话', before.thought || '暂无', now.thought || '暂无', 'thought');
  compare('在场状态', before.present ? '在场' : '不在场', now.present ? '在场' : '不在场', 'presence');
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
    compare(
      slot,
      oldGear.get(slot)?.sort().join('、') || '未装备',
      gear.get(slot)?.sort().join('、') || '已卸下',
      'equipment',
    );
  }
  const describe = (effect: CharacterStatus['effects'][number]) =>
    [effect.type, effect.stacks > 0 ? `${effect.stacks} 层` : '', effect.duration, effect.description, effect.source]
      .filter(Boolean)
      .join(' · ') || '生效中';
  const previous = new Map(before.effects.map(e => [e.name, describe(e)]));
  for (const effect of now.effects) {
    compare(effect.name, previous.get(effect.name) ?? '未生效', describe(effect), 'effect');
    previous.delete(effect.name);
  }
  for (const [name, description] of previous) compare(name, description, '已结束', 'effect');
  for (const path of new Set([...before.details.keys(), ...now.details.keys()])) {
    const from = before.details.get(path);
    const to = now.details.get(path);
    const parts = (to ?? from)!.path;
    compare(parts.join(' · '), from?.value ?? '未记录', to?.value ?? '已移除', 'detail', parts);
  }
  return changes;
}

export function summarizeActivity(character: CurrentCharacterSnapshot) {
  const status = characterStatus(character);
  const before = character.baseline?.status;
  const changes = statusChanges(status, before);
  const effects = new Map(status.effects.map(e => [e.name, e]));
  const prior = new Map(before?.effects.map(e => [e.name, e]));
  const groups = new Set<string>();
  const items = changes
    .filter(change => {
      if (change.kind !== 'detail') return true;
      const group = change.path[0];
      if (groups.has(group)) return false;
      groups.add(group);
      return true;
    })
    .map(change => {
      const { kind, label, delta, to } = change;
      if (kind === 'detail') return { text: `${change.path[0]}更新`, rank: 1 };
      if (kind === 'thought') return { isThought: true, text: status.thought ? '心里话更新' : '心里话已清空', rank: 3 };
      if (kind === 'equipment') return { text: `${label} · ${to}`, rank: 3 };
      if (kind === 'presence') return { text: status.present ? '进入场景' : '离开场景', rank: 2 };
      if (kind === 'effect') {
        const effect = effects.get(label),
          old = prior.get(label);
        if (!effect) return { text: `${label}结束`, rank: 2 };
        const newDebuff = effect.type === '减益' && (old?.type !== '减益' || effect.stacks > old.stacks);
        const timerOnly =
          old &&
          old.type === effect.type &&
          old.description === effect.description &&
          old.source === effect.source &&
          Object.is(old.stacks, effect.stacks);
        const text = `${old ? '变化' : '新增'}${effect.type} · ${label}${effect.stacks > 1 ? ` ×${effect.stacks}` : ''}`;
        return { text: timerOnly ? `${label} · ${effect.duration}` : text, rank: newDebuff ? 5 : timerOnly ? 0 : 2 };
      }
      const hp = label === 'HP' && (delta ?? 0) < 0;
      const severe = hp && (to === '0' || Number(to) <= Number(change.from) / 2);
      return {
        text: `${label} ${Number(delta) > 0 ? '+' : ''}${delta}${hp && to === '0' ? '（归零）' : ''}`,
        delta,
        rank: severe ? 6 : hp ? 4 : label === '好感度' ? 3 : 1,
      };
    });
  // Keep resource deltas together even when a social update outranks routine SP use.
  const order = (item: (typeof items)[number]) => (item.rank >= 5 ? 7 : item.delta !== undefined ? 6 : item.rank);
  items.sort((a, b) => order(b) - order(a) || b.rank - a.rank);
  return {
    character,
    items,
    priority: items.reduce((highest, item) => Math.max(highest, item.rank), -1),
    thoughtChanged: changes.some(c => c.kind === 'thought'),
  };
}

type Change = ReturnType<typeof statusChanges>[number];
const groupOrder = [
  '数值变化',
  '状态效果',
  '心里话',
  '装备',
  '背包',
  '技能',
  '属性',
  '资产',
  '登神长阶',
  '命定契约',
  '档案',
];

export function groupStatusChanges(changes: Change[]) {
  type Field = Change & { field: string; narrative: boolean };
  const groups = new Map<string, Map<string, Field[]>>();
  for (const change of changes) {
    const [root, subject, ...rest] = change.path;
    let group = '数值变化';
    let item = '';
    let field = change.label;
    if (change.kind === 'detail') {
      group = groupOrder.includes(root) ? root : '档案';
      if (group !== '档案') {
        item = subject ?? '';
        field = rest.join(' · ');
      }
    } else if (change.kind === 'effect') group = '状态效果';
    else if (change.kind === 'equipment') group = '装备';
    else if (change.kind === 'thought') {
      group = '心里话';
      field = '';
    }
    const narrative =
      change.delta == null &&
      (change.kind === 'thought' ||
        ['描述', '着装', '外貌', '性格', '背景故事', '喜爱'].includes(field) ||
        change.from.length + change.to.length > 36);
    if (!groups.has(group)) groups.set(group, new Map());
    const items = groups.get(group)!;
    if (!items.has(item)) items.set(item, []);
    items.get(item)!.push({ ...change, field, narrative });
  }
  return groupOrder.flatMap(title => {
    const items = groups.get(title);
    if (!items) return [];
    return [
      {
        title,
        items: Array.from(items, ([name, fields]) => ({
          name,
          fields: fields.sort((a, b) => Number(a.narrative) - Number(b.narrative)),
        })),
      },
    ];
  });
}
