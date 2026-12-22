import type { CharacterData } from '../types';
import { currentChatId } from '../../char_info_shared/currentChatId.ts';
import {
  asDivinityAbilityArray,
  asNamedObjectArray,
  formatSkillCost,
  getSmartArray,
  normalizeDisplayText,
  parseAttributeValue,
  readItemQuantity,
  textFromUnknown,
} from './common';
import { normalizeCharacterDataKeys } from './yamlParser';

export type MessageVariableScope = { type: 'message'; message_id: number };

type TavernApiLike = {
  getOrCreateChatWorldbook?: (chat: 'current', desiredName: string) => Promise<string>;
  createWorldbookEntries?: (bookName: string, entries: Array<Record<string, any>>) => Promise<unknown>;
  getChatWorldbookName?: (chat: 'current') => Promise<string | null>;
  getWorldbook?: (bookName: string) => Promise<Array<Record<string, any>>>;
};

function getApi(): TavernApiLike {
  return ((window as any).TavernHelper || (window.parent as any)?.TavernHelper || window) as TavernApiLike;
}

function ensureString(val: unknown): string {
  if (Array.isArray(val)) return val.join(', ');
  return val ? normalizeDisplayText(val) : '';
}

function stringifyArrayItem(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (typeof val !== 'object' || Array.isArray(val)) return normalizeDisplayText(val);

  return Object.entries(val as Record<string, unknown>)
    .map(([key, value]) => {
      const normalizedKey = normalizeDisplayText(key);
      const normalizedValue =
        value && typeof value === 'object'
          ? stringifyArrayItem(value)
          : normalizeDisplayText(value);
      return normalizedKey && normalizedValue ? `${normalizedKey}: ${normalizedValue}` : '';
    })
    .filter(Boolean)
    .join('； ');
}

function ensureArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(stringifyArrayItem).filter(Boolean);
  return getSmartArray(val);
}

function parseNamedEffectLine(line: string): readonly [string, string] | null {
  const normalized = normalizeDisplayText(line);
  if (!normalized) return null;

  const bracketMatch = normalized.match(/^\[([^\]]+)\]\s*[：:]\s*(.*)$/);
  if (bracketMatch) {
    const key = normalizeDisplayText(bracketMatch[1]);
    const value = normalizeDisplayText(bracketMatch[2]);
    if (key && value) return [key, value] as const;
    return null;
  }

  const splitIndex = normalized.search(/[：:]/);
  if (splitIndex <= 0) return null;

  const key = normalizeDisplayText(normalized.slice(0, splitIndex));
  const value = normalizeDisplayText(normalized.slice(splitIndex + 1));
  if (!key || !value) return null;

  return [key, value] as const;
}

function parseEffectMap(effectVal: unknown): Record<string, string> {
  if (effectVal && typeof effectVal === 'object' && !Array.isArray(effectVal)) {
    const effectObj = effectVal as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(effectObj)
        .map(([key, value]) => [normalizeDisplayText(key), ensureString(value).trim()] as const)
        .filter(([key, value]) => key.length > 0 && value.length > 0),
    );
  }

  const text = ensureString(effectVal).replace(/\r\n/g, '\n').trim();
  if (!text) return {};

  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

  const effectMap: Record<string, string> = {};
  const remains: string[] = [];

  lines.forEach(line => {
    const named = parseNamedEffectLine(line);
    if (named) {
      const [key, value] = named;
      effectMap[key] = value;
      return;
    }

    remains.push(line);
  });

  if (Object.keys(effectMap).length > 0) {
    if (remains.length > 0) effectMap.描述 = remains.join('\n');
    return effectMap;
  }

  return { 描述: text };
}

function itemsToMap(
  input: unknown,
  type: 'skill' | 'equip' | 'ability' | 'divinity' | 'backpack',
): Record<string, Record<string, any>> {
  const items = type === 'ability' ? asDivinityAbilityArray(input) : asNamedObjectArray(input, type === 'backpack');
  const entries = new Map<string, Record<string, any>>();

  for (const item of items) {
    const itemName = ensureString(item.名称 || item.名稱).trim();
    if (!itemName) continue;
    if (type === 'ability') {
      entries.set(itemName, parseEffectMap(item.效果));
      continue;
    }

    const { 名称, 名稱, ...rest } = item;
    const processed: Record<string, any> = { ...rest };

    const tags = processed.标签 ?? processed.標籤;
    if (tags) processed.标签 = ensureArray(tags);
    else if (type === 'skill' || type === 'equip' || type === 'backpack') processed.标签 = [];
    delete processed.標籤;

    if (type !== 'divinity') {
      processed.效果 = parseEffectMap(processed.效果);
    }

    if (type === 'equip') {
      processed.品质 = processed.品质 || processed.品質 || '未知';
      processed.类型 = processed.分类 || processed.分類 || processed.类型 || processed.類型 || '未知';
      processed.描述 = processed.描述 || '';
      processed.位置 = textFromUnknown(processed.位置 ?? processed.部位);
    } else if (type === 'skill') {
      processed.品质 = processed.品质 || processed.品質 || '未知';
      processed.类型 = processed.类型 || processed.類型 || '未知';
      processed.消耗 = formatSkillCost(processed.消耗);
      processed.描述 = processed.描述 || '';
    } else if (type === 'backpack') {
      const quantityRaw = readItemQuantity(processed);
      const quantityValue = finiteResourceNumber(quantityRaw);
      processed.品质 = processed.品质 || processed.品質 || '未知';
      processed.类型 = processed.分类 || processed.分類 || processed.类型 || processed.類型 || '未知';
      processed.数量 = quantityRaw === null ? null : quantityValue !== null && quantityValue >= 0 ? quantityValue : 1;
      processed.描述 = processed.描述 || '';
    }

    entries.set(itemName, processed);
  }

  return Object.fromEntries(entries);
}

function mergeNamedMaps(...maps: Array<Record<string, Record<string, any>>>): Record<string, Record<string, any>> {
  const merged: Record<string, Record<string, any>> = {};

  maps.forEach(map => {
    Object.entries(map).forEach(([name, value]) => {
      const existing = merged[name];
      if (!existing) {
        merged[name] = { ...value };
        return;
      }

      const existingQty = Number(existing.数量);
      const nextQty = Number(value.数量);
      const totalQuantity = (Number.isFinite(existingQty) ? existingQty : 0) + (Number.isFinite(nextQty) ? nextQty : 0);
      const quantity = totalQuantity > 0 ? totalQuantity : (value.数量 ?? existing.数量 ?? 1);

      merged[name] = {
        ...existing,
        ...value,
        标签: Array.from(new Set([...ensureArray(existing.标签), ...ensureArray(value.标签)])),
        效果: {
          ...(existing.效果 && typeof existing.效果 === 'object' ? existing.效果 : {}),
          ...(value.效果 && typeof value.效果 === 'object' ? value.效果 : {}),
        },
        数量: existing.数量 === null || value.数量 === null ? null : quantity,
      };
    });
  });

  return merged;
}

function statusEffectsToMap(input: unknown): Record<string, Record<string, any>> {
  const map: Record<string, Record<string, any>> = {};

  const normalizeEffect = (effectName: string, raw: unknown) => {
    if (!effectName.trim() || !raw || typeof raw !== 'object') return;
    const effect = raw as Record<string, unknown>;
    const layerValue = Number(effect.层数 ?? 1);
    map[effectName] = {
      类型: ensureString(effect.类型).trim() || '特殊',
      效果: ensureString(effect.效果).trim(),
      层数: Number.isFinite(layerValue) && layerValue > 0 ? layerValue : 1,
      剩余时间: ensureString(effect.剩余时间).trim(),
      来源: ensureString(effect.来源).trim(),
    };
  };

  if (Array.isArray(input)) {
    input.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const anyItem = item as Record<string, unknown>;
      const effectName = ensureString(anyItem.名称 || anyItem.效果名称 || anyItem.name).trim();
      normalizeEffect(effectName, anyItem);
    });
    return map;
  }

  if (input && typeof input === 'object') {
    Object.entries(input as Record<string, unknown>).forEach(([effectName, effectValue]) => {
      normalizeEffect(effectName, effectValue);
    });
  }

  return map;
}

function isRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(value: unknown, key: string): boolean {
  return isRecord(value) && Object.prototype.hasOwnProperty.call(value, key);
}

function createResourceState(value = 0): Record<string, any> {
  return {
    当前: value,
    上限: { _基础: value, 额外: 0 },
  };
}

function finiteResourceNumber(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function completeResourceState(value: unknown): Record<string, any> {
  const resource = isRecord(value) ? value : {};
  const upper = isRecord(resource.上限) ? resource.上限 : {};
  const current = finiteResourceNumber(resource.当前);
  const base = finiteResourceNumber(upper._基础);
  const extra = finiteResourceNumber(upper.额外) ?? 0;
  const resolvedBase = base ?? current ?? 0;
  const resolvedCurrent = current ?? resolvedBase + extra;

  return {
    当前: resolvedCurrent,
    上限: {
      _基础: resolvedBase,
      额外: extra,
    },
  };
}

const MVU_PARTNER_KEY_ORDER = [
  '在场',
  '种族',
  '身份',
  '职业',
  '生命层级',
  '性格',
  '喜爱',
  '外貌',
  '着装',
  '等级',
  '属性',
  '生命值',
  '法力值',
  '体力值',
  '状态效果',
  '背包',
  '装备',
  '技能',
  '资产',
  '登神长阶',
  '命定契约',
  '好感度',
  '心里话',
  '背景故事',
] as const;

const MVU_PARTNER_KEY_SET = new Set<string>(MVU_PARTNER_KEY_ORDER);

function createNewCharacterDefaults(): Record<string, any> {
  return {
    在场: true,
    种族: '未知',
    身份: [],
    职业: [],
    生命层级: '第一层级/普通层级',
    性格: '',
    喜爱: '',
    外貌: '',
    着装: '',
    等级: 1,
    属性: { 力量: 0, 敏捷: 0, 体质: 0, 智力: 0, 精神: 0 },
    生命值: createResourceState(),
    法力值: createResourceState(),
    体力值: createResourceState(),
    状态效果: {},
    背包: {},
    装备: {},
    技能: {},
    资产: {},
    登神长阶: {
      是否开启: false,
      要素: {},
      权能: {},
      法则: {},
      神位: '',
      神国: { 名称: '', 描述: '' },
    },
    命定契约: false,
    好感度: 0,
    心里话: '',
    背景故事: '',
  };
}

function orderCharacterSchema(value: Record<string, any>): Record<string, any> {
  const ordered: Record<string, any> = {};

  MVU_PARTNER_KEY_ORDER.forEach(key => {
    ordered[key] = value[key];
  });

  Object.entries(value).forEach(([key, item]) => {
    if (!MVU_PARTNER_KEY_SET.has(key)) ordered[key] = item;
  });

  return ordered;
}

function completeCharacterSchema(value: unknown): Record<string, any> {
  const defaults = createNewCharacterDefaults();
  if (!isRecord(value)) return defaults;

  const divinityDefaults = defaults.登神长阶 as Record<string, any>;
  const divinity = isRecord(value.登神长阶) ? value.登神长阶 : {};
  const kingdomDefaults = divinityDefaults.神国 as Record<string, any>;
  const kingdom = isRecord(divinity.神国) ? divinity.神国 : {};

  return {
    ...defaults,
    ...value,
    属性: {
      ...defaults.属性,
      ...(isRecord(value.属性) ? value.属性 : {}),
    },
    生命值: completeResourceState(value.生命值),
    法力值: completeResourceState(value.法力值),
    体力值: completeResourceState(value.体力值),
    状态效果: isRecord(value.状态效果) ? { ...value.状态效果 } : {},
    背包: isRecord(value.背包) ? { ...value.背包 } : {},
    装备: isRecord(value.装备) ? { ...value.装备 } : {},
    技能: isRecord(value.技能) ? { ...value.技能 } : {},
    资产: isRecord(value.资产) ? { ...value.资产 } : {},
    登神长阶: {
      ...divinityDefaults,
      ...divinity,
      是否开启: divinity.是否开启 === true,
      要素: isRecord(divinity.要素) ? { ...divinity.要素 } : {},
      权能: isRecord(divinity.权能) ? { ...divinity.权能 } : {},
      法则: isRecord(divinity.法则) ? { ...divinity.法则 } : {},
      神国: {
        ...kingdomDefaults,
        ...kingdom,
      },
    },
  };
}

function readMvuLikeResourceValue(value: unknown): number | null {
  const direct = finiteResourceNumber(value);
  if (direct !== null) return direct;
  if (!isRecord(value)) return null;

  const current = finiteResourceNumber(value.当前);
  if (current !== null) return current;

  const upper = isRecord(value.上限) ? value.上限 : {};
  const base = finiteResourceNumber(upper._基础);
  if (base === null) return null;
  return base + (finiteResourceNumber(upper.额外) ?? 0);
}

function readCharInfoResourceValue(
  data: CharacterData,
  resourceKey: 'HP' | 'MP' | 'SP',
  mvuKey: '生命值' | '法力值' | '体力值',
): number | null {
  const resources = isRecord(data.资源) ? data.资源 : {};
  if (hasOwn(resources, resourceKey)) return finiteResourceNumber(resources[resourceKey]);
  if (hasOwn(data, mvuKey)) return readMvuLikeResourceValue(data[mvuKey]);
  return null;
}

function applyCharInfoResources(data: CharacterData, mvuData: Record<string, any>): void {
  const mappings = [
    ['HP', '生命值'],
    ['MP', '法力值'],
    ['SP', '体力值'],
  ] as const;

  mappings.forEach(([resourceKey, mvuKey]) => {
    const value = readCharInfoResourceValue(data, resourceKey, mvuKey);
    if (value !== null) mvuData[mvuKey] = createResourceState(value);
  });
}

export function mergeCharacterIntoMvuData(data: CharacterData, currentVars: Mvu.MvuData): string {
  const normalizedData = normalizeCharacterDataKeys(data);
  const charName = normalizedData.姓名 || '未命名角色';

  currentVars.stat_data ??= {};
  currentVars.stat_data.关系列表 ??= {};
  const currentCharacter = currentVars.stat_data.关系列表[charName];
  const mvuData: Record<string, any> = completeCharacterSchema(currentCharacter);

  if (hasOwn(normalizedData, '生命层级')) {
    mvuData.生命层级 = normalizedData.生命层级 || '第一层级/普通层级';
  }
  if (hasOwn(normalizedData, '等级')) mvuData.等级 = parseInt(String(normalizedData.等级 ?? '1'), 10) || 1;
  if (hasOwn(normalizedData, '种族')) mvuData.种族 = normalizedData.种族 || '未知';
  if (hasOwn(normalizedData, '身份')) mvuData.身份 = ensureArray(normalizedData.身份);
  if (hasOwn(normalizedData, '职业')) mvuData.职业 = ensureArray(normalizedData.职业);
  if (hasOwn(normalizedData, '性格')) mvuData.性格 = ensureString(normalizedData.性格).trim();
  if (hasOwn(normalizedData, '喜爱')) mvuData.喜爱 = ensureString(normalizedData.喜爱).trim();
  if (hasOwn(normalizedData, '外貌特质') || hasOwn(normalizedData, '外貌')) {
    mvuData.外貌 = textFromUnknown(normalizedData.外貌特质 ?? normalizedData.外貌);
  }
  if (hasOwn(normalizedData, '衣物装饰') || hasOwn(normalizedData, '着装')) {
    mvuData.着装 = textFromUnknown(normalizedData.衣物装饰 ?? normalizedData.着装);
  }
  if (hasOwn(normalizedData, '背景故事')) mvuData.背景故事 = normalizedData.背景故事 || '';

  applyCharInfoResources(normalizedData, mvuData);

  if (isRecord(normalizedData.属性)) {
    const attributes = isRecord(mvuData.属性) ? { ...mvuData.属性 } : {};
    (['力量', '敏捷', '体质', '智力', '精神'] as const).forEach(key => {
      if (hasOwn(normalizedData.属性, key)) attributes[key] = parseAttributeValue(normalizedData.属性?.[key]);
    });
    mvuData.属性 = attributes;
  }

  if (hasOwn(normalizedData, '状态效果')) mvuData.状态效果 = statusEffectsToMap(normalizedData.状态效果);

  if (['背包', '道具', '物品', '特殊物品'].some(key => hasOwn(normalizedData, key))) {
    const backpack = mergeNamedMaps(
      itemsToMap(normalizedData.背包, 'backpack'),
      itemsToMap(normalizedData.道具, 'backpack'),
      itemsToMap(normalizedData.物品, 'backpack'),
      itemsToMap(normalizedData.特殊物品, 'backpack'),
    );
    for (const [name, item] of Object.entries(backpack)) {
      if (item.数量 !== null) continue;
      const previousQuantity = mvuData.背包[name]?.数量;
      if (typeof previousQuantity === 'number') item.数量 = previousQuantity;
      else delete backpack[name];
    }
    mvuData.背包 = backpack;
  }
  if (hasOwn(normalizedData, '技能')) mvuData.技能 = itemsToMap(normalizedData.技能, 'skill');
  if (hasOwn(normalizedData, '装备')) mvuData.装备 = itemsToMap(normalizedData.装备, 'equip');

  const divinityInput = isRecord(normalizedData.登神长阶) ? normalizedData.登神长阶 : {};
  const hasDivinityDetails = ['神位', '神国', '要素', '权能', '法则'].some(
    key => hasOwn(divinityInput, key) || hasOwn(normalizedData, key),
  );
  const hasDivinityInput = hasOwn(normalizedData, '登神长阶') || hasDivinityDetails;
  mvuData.登神长阶.是否开启 = false;
  if (hasDivinityInput) {
    const divinity = isRecord(mvuData.登神长阶) ? { ...mvuData.登神长阶 } : createNewCharacterDefaults().登神长阶;
    divinity.是否开启 = hasOwn(divinityInput, '是否开启')
      ? divinityInput.是否开启 === true
      : hasDivinityDetails;

    if (hasOwn(divinityInput, '神位') || hasOwn(normalizedData, '神位')) {
      divinity.神位 = divinityInput.神位 || normalizedData.神位 || '';
    }
    if (hasOwn(divinityInput, '神国') || hasOwn(normalizedData, '神国')) {
      const sourceKingdom = divinityInput.神国 || normalizedData.神国 || {};
      const kingdom = isRecord(divinity.神国) ? { ...divinity.神国 } : {};
      if (hasOwn(sourceKingdom, '名称')) kingdom.名称 = sourceKingdom.名称 || '';
      if (hasOwn(sourceKingdom, '描述')) kingdom.描述 = sourceKingdom.描述 || '';
      divinity.神国 = kingdom;
    }
    if (hasOwn(divinityInput, '要素') || hasOwn(normalizedData, '要素')) {
      divinity.要素 = itemsToMap(divinityInput.要素 || normalizedData.要素, 'ability');
    }
    if (hasOwn(divinityInput, '权能') || hasOwn(normalizedData, '权能')) {
      divinity.权能 = itemsToMap(divinityInput.权能 || normalizedData.权能, 'ability');
    }
    if (hasOwn(divinityInput, '法则') || hasOwn(normalizedData, '法则')) {
      divinity.法则 = mergeNamedMaps(
        itemsToMap(normalizedData.法则, 'divinity'),
        itemsToMap(divinityInput.法则, 'divinity'),
      );
    }
    mvuData.登神长阶 = divinity;
  }

  currentVars.stat_data.关系列表[charName] = orderCharacterSchema(mvuData);

  return charName;
}

async function waitForCondition(
  predicate: () => boolean | Promise<boolean>,
  finished: () => boolean,
  timeoutMs = 2500,
  intervalMs = 50,
): Promise<boolean> {
  const startedAt = Date.now();
  while (!finished() && Date.now() - startedAt < timeoutMs) {
    if (await predicate()) return true;
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
  return false;
}

export async function importToMvuVariables(data: CharacterData, targetScope: MessageVariableScope): Promise<void> {
  const chat = currentChatId();
  const floor = targetScope.message_id;
  const currentSwipe = () => getChatMessages(floor, { include_swipes: true })[0]?.swipe_id;
  const swipe = currentSwipe();
  const ensureTarget = () => {
    if (!chat || chat !== currentChatId() || floor !== getLastMessageId() || swipe === undefined || swipe !== currentSwipe()) {
      throw new Error('聊天、最新楼层或消息页已变化，请在当前角色卡重新导入。');
    }
  };
  await waitGlobalInitialized('Mvu');
  ensureTarget();
  const original = Mvu.getMvuData(targetScope);
  const currentVars = _.cloneDeep(original);
  const characterName = mergeCharacterIntoMvuData(data, currentVars);
  const expected = currentVars.stat_data.关系列表[characterName];
  if (_.isEqual(original.stat_data?.关系列表?.[characterName], expected)) return;

  const writeResult = Promise.resolve(Mvu.replaceMvuData(currentVars, targetScope));
  const writeSettled = writeResult.then(
    () => true,
    error => {
      throw error;
    },
  );
  let finished = false;
  const readBackVerified = waitForCondition(() => {
    ensureTarget();
    return _.isEqual(Mvu.getMvuData(targetScope).stat_data?.关系列表?.[characterName], expected);
  }, () => finished);

  const result = await Promise.race([
    writeSettled.then(() => 'settled' as const),
    readBackVerified.then(verified => (verified ? ('verified' as const) : ('timeout' as const))),
  ]).finally(() => { finished = true; });

  if (result === 'verified') {
    void writeResult.catch(error => console.error('[CharInfo Viewer] MVU write rejected after read-back success:', error));
    return;
  }
  if (result === 'settled') return;

  await writeResult;
}

function stripCharInfoWrapper(originalYaml: string): string {
  const content = String(originalYaml ?? '').trim();
  const wrapped = content.match(/^<char_info\b[^>]*>\s*([\s\S]*?)\s*<\/char_info>$/i);
  return (wrapped?.[1] ?? content).trim();
}

function formatWorldbookContent(originalYaml: string): string {
  const content = stripCharInfoWrapper(originalYaml);
  if (!content) return '---';
  return /^---(?:\r?\n|$)/.test(content) ? content : `---\n${content}`;
}

export async function saveToChatWorldbook(
  data: CharacterData,
  originalYaml: string,
): Promise<Record<string, unknown>> {
  const api = getApi();
  const chat = currentChatId();
  const ensureChat = () => {
    if (!chat || chat !== currentChatId()) throw new Error('当前聊天已变化，请重新保存。');
  };
  ensureChat();
  if (typeof api.getOrCreateChatWorldbook !== 'function' || typeof api.createWorldbookEntries !== 'function') {
    throw new Error('未检测到 Worldbook API。');
  }

  const normalizedData = normalizeCharacterDataKeys(data);
  const characterName = normalizedData.姓名 || '未命名角色';
  const shortName = characterName.split(/[·\s]/)[0];
  const lorebookKey = shortName && shortName.trim().length > 0 ? shortName : characterName;
  const content = formatWorldbookContent(originalYaml);

  console.info('[CharInfo Viewer] Preparing chat worldbook entry', {
    characterName,
    lorebookKey,
    contentStartsWithDocumentMarker: content.startsWith('---'),
  });

  let bookName: string | null = null;
  if (typeof api.getChatWorldbookName === 'function') {
    bookName = await api.getChatWorldbookName('current');
  }

  if (!bookName) {
    ensureChat();
    const now = new Date();
    const timeStr = `${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, '0')}_${String(now.getDate()).padStart(2, '0')}_${now.getHours()}h_${now.getMinutes()}m_${now.getSeconds()}s`;
    const desiredName = `命定之诗-charinfo-Chat_Book_${timeStr}`;
    bookName = await api.getOrCreateChatWorldbook('current', desiredName);
  }

  const newEntry = {
    name: characterName,
    enabled: true,
    strategy: { type: 'selective', keys: [lorebookKey] },
    position: { type: 'after_character_definition', order: 601 },
    recursion: { prevent_incoming: true, prevent_outgoing: true, delay_until: null },
    content,
  };

  console.info('[CharInfo Viewer] Creating chat worldbook entry', { bookName, entry: newEntry });
  const countMatches = (entries: Array<Record<string, any>>) =>
    entries.filter(entry => entry?.name === characterName && entry?.content === content).length;
  const previousCount = api.getWorldbook ? countMatches(await api.getWorldbook(bookName)) : 0;
  ensureChat();
  const writeResult = Promise.resolve(api.createWorldbookEntries(bookName, [newEntry]));
  const writeSettled = writeResult.then(
    apiResult => ({ kind: 'settled' as const, apiResult }),
    error => {
      throw error;
    },
  );

  let finished = false;
  const readBackVerified =
    typeof api.getWorldbook === 'function'
      ? waitForCondition(async () => {
          const entries = await api.getWorldbook!(bookName!);
          return countMatches(entries) > previousCount;
        }, () => finished).then(verified => ({ kind: verified ? ('verified' as const) : ('timeout' as const) }))
      : new Promise<{ kind: 'unavailable' }>(() => undefined);

  const result = await Promise.race([writeSettled, readBackVerified]).finally(() => { finished = true; });
  if (result.kind === 'settled') {
    console.info('[CharInfo Viewer] Chat worldbook entry created', { bookName, apiResult: result.apiResult });
    return { bookName, entry: newEntry, apiResult: result.apiResult };
  }
  if (result.kind === 'verified') {
    void writeResult.catch(error =>
      console.error('[CharInfo Viewer] Worldbook write rejected after read-back success:', error),
    );
    console.info('[CharInfo Viewer] Chat worldbook entry verified by read-back', { bookName, characterName });
    return { bookName, entry: newEntry, apiResult: 'verified-by-readback' };
  }

  const apiResult = await writeResult;
  console.info('[CharInfo Viewer] Chat worldbook entry created after read-back timeout', { bookName, apiResult });
  return { bookName, entry: newEntry, apiResult };
}
