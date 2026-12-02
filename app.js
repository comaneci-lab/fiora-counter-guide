const DATA_DRAGON_ROOT = window.FIORA_DATA_DRAGON_ROOT || './data/web-dragon';
const USE_FILE_REFERENCE_DATA = location.protocol === 'file:' && !window.FIORA_DATA_DRAGON_ROOT;
const DATA_DRAGON_TOKEN = window.FIORA_DATA_DRAGON_TOKEN;
const FIORA_ID = 'Fiora';
const SKILL_KEYS = ['Q', 'W', 'E', 'R'];
const SHARD_ROWS = [
  {
    label: '攻撃',
    choices: [
      { id: 5005, name: '攻撃速度', icon: 'StatModsAttackSpeedIcon.png' },
      { id: 5008, name: 'アダプティブフォース', icon: 'StatModsAdaptiveForceIcon.png' },
      { id: 5007, name: 'スキルヘイスト', icon: 'StatModsCDRScalingIcon.png' }
    ]
  },
  {
    label: 'フレックス',
    choices: [
      { id: 5008, name: 'アダプティブフォース', icon: 'StatModsAdaptiveForceIcon.png' },
      { id: 5010, name: '移動速度', icon: 'StatModsMovementSpeedIcon.png' },
      { id: 5001, name: '体力自動増加', icon: 'StatModsHealthScalingIcon.png' }
    ]
  },
  {
    label: '防御',
    choices: [
      { id: 5011, name: '体力', icon: 'StatModsHealthPlusIcon.png' },
      { id: 5013, name: '行動妨害耐性', icon: 'StatModsTenacityIcon.png' },
      { id: 5001, name: '体力自動増加', icon: 'StatModsHealthScalingIcon.png' }
    ]
  }
];
let categories = [];
let matchups = {};
let runeStyles = [];
let runeById = new Map();
let summonerSpells = [];
let summonerSpellById = new Map();
let items = [];
let itemById = new Map();
let fioraSpells = [];
let fioraChampion = null;
let primaryStyleId = '';
let secondaryStyleId = '';
let primaryPerkIds = Array(4).fill('');
let secondaryTierPerkIds = Array(3).fill('');
let pendingSecondaryPerkIds = [];
let selectedShardIds = Array(3).fill('');
let runePatterns = [null];
let activeRunePatternIndex = 0;
let selectedSummonerSpellSets = [{ spells: Array(2).fill(''), note: '' }];
let selectedBuild = {
  start: [],
  early: [],
  core: [],
  options: [{ note: '', items: [] }, { note: '', items: [] }, { note: '', items: [] }]
};
let activeBuildGroup = 'core';
let itemCategoryFilter = 'all';
const selectedItemTags = new Set();
const FIELDS = [
  ['macroPlan', 'マクロ'],
  ['lanePlan', 'レーン戦'],
  ['micro1', 'Lv1'],
  ['micro2', 'Lv2'],
  ['micro3to5', 'Lv3〜5'],
  ['micro6', 'Lv6']
];
const MATCHUP_RATING_OPTIONS = ['有利', 'やや有利', '五分', 'やや不利', '不利'];
const RIOT_TAG_LABELS = {
  Fighter: 'ファイター',
  Mage: 'メイジ',
  Assassin: 'アサシン',
  Tank: 'タンク',
  Support: 'サポート',
  Marksman: 'マークスマン'
};
const ITEM_FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'fighter', label: 'ファイター', tags: ['AttackSpeed', 'LifeSteal', 'OnHit', 'Damage'] },
  { id: 'assassin', label: 'アサシン', tags: ['ArmorPenetration', 'MagicPenetration'] },
  { id: 'mage', label: 'メイジ', tags: ['SpellDamage', 'Mana', 'ManaRegen', 'SpellVamp'] },
  { id: 'marksman', label: 'マークスマン', tags: ['AttackSpeed', 'CriticalStrike', 'LifeSteal', 'OnHit'] },
  { id: 'tank', label: 'タンク', tags: ['Health', 'HealthRegen', 'Armor', 'SpellBlock', 'MagicResist', 'Tenacity', 'Slow'] },
  { id: 'support', label: 'サポート', tags: ['GoldPer', 'Vision', 'Aura', 'ManaRegen'] },
  { id: 'boots', label: 'ブーツ', tags: ['Boots'] },
  { id: 'consumable', label: '消耗品', tags: ['Consumable', 'Trinket', 'Vision'] }
];
const ITEM_TAG_LABELS = {
  AbilityHaste: 'スキルヘイスト',
  Active: '発動効果',
  Armor: '物理防御',
  ArmorPenetration: '物理防御貫通',
  AttackSpeed: '攻撃速度',
  Aura: 'オーラ',
  Boots: 'ブーツ',
  Consumable: '消耗品',
  CooldownReduction: 'クールダウン短縮',
  CriticalStrike: 'クリティカル',
  Damage: '攻撃力',
  GoldPer: 'ゴールド獲得',
  Health: '体力',
  HealthRegen: '体力自動回復',
  Jungle: 'ジャングル',
  Lane: 'レーン',
  LifeSteal: 'ライフスティール',
  MagicPenetration: '魔法防御貫通',
  MagicResist: '魔法防御',
  Mana: 'マナ',
  ManaRegen: 'マナ自動回復',
  NonbootsMovement: '移動速度（ブーツ以外）',
  OnHit: '通常攻撃時効果',
  Slow: 'スロウ',
  SpellBlock: '魔法防御',
  SpellDamage: '魔力',
  SpellVamp: 'スペルヴァンプ',
  Stealth: 'ステルス',
  Tenacity: '行動妨害耐性',
  Trinket: 'トリンケット',
  Vision: '視界'
};
const ITEM_TAG_SHORT_LABELS = {
  CooldownReduction: 'CD短縮',
  LifeSteal: 'ライフ吸収',
  MagicResist: '魔防 (MR)',
  NonbootsMovement: '移動速度・靴外',
  SpellBlock: '魔防 (SB)',
  SpellVamp: 'スペル吸収'
};
const ITEM_TAG_PRIORITY = new Map([
  'Damage', 'SpellDamage', 'AttackSpeed', 'AbilityHaste', 'Armor',
  'MagicResist', 'SpellBlock', 'Health', 'Mana', 'Boots', 'Consumable'
].map((tag, index) => [tag, index]));

const championList = document.querySelector('#champion-list');
const searchInput = document.querySelector('#champion-search');
const championSort = document.querySelector('#champion-sort');
const championTagFilter = document.querySelector('#champion-tag-filter');
const championProgressFilter = document.querySelector('#champion-progress-filter');
const hideGenericButton = document.querySelector('#hide-generic');
const detail = document.querySelector('#matchup-detail');
const championSelect = document.querySelector('#form-champion');
const formChampionTagFilter = document.querySelector('#form-champion-tag-filter');
const summonerSpellPicker = document.querySelector('#summoner-spell-picker');
const editorMode = document.querySelector('#editor-mode');
const categoryField = document.querySelector('#category-field');
const championField = championSelect ? championSelect.closest('.field') : null;
const categoryCheckboxes = document.querySelector('#category-checkboxes');
const genericNamePreview = document.querySelector('#generic-name-preview');
const form = document.querySelector('#guide-form');
const statusMessage = document.querySelector('#form-status');
const editorPreview = document.querySelector('#editor-preview');
const previewJson = document.querySelector('#preview-json');
const previewContent = document.querySelector('#preview-content');
const loadError = document.querySelector('#load-error');
const championCount = document.querySelector('#champion-count');
const pickerResultCount = document.querySelector('#picker-result-count');
let champions = [];
let championTags = [];
let selectedChampionId = '';
let selectedCategoryId = '';
let patchVersion = '';
let skillOrderValues = Array(18).fill('');
let referenceDataLoaded = false;
let referenceDataPromise = null;
let guideDataLoaded = false;
let editorInitialized = false;
let userHasEditedForm = false;
let editingGenericId = '';
let editingGenericTags = [];

if (DATA_DRAGON_TOKEN) {
  const updater = document.querySelector('#dragon-updater');
  const button = document.querySelector('#dragon-update-button');
  const status = document.querySelector('#dragon-update-status');
  updater.hidden = false;
  const updateStatus = async (start = false) => {
    try {
      button.disabled = true;
      const response = await fetch(start ? '/data-dragon/update' : '/data-dragon/status', {
        method: start ? 'POST' : 'GET',
        headers: { 'X-Dragon-Token': DATA_DRAGON_TOKEN },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      status.textContent = result.message;
      button.disabled = result.state === 'updating';
      if (button.disabled) setTimeout(() => updateStatus(), 2000);
    } catch (error) {
      button.disabled = false;
      status.textContent = `更新状況を取得できません: ${error.message}`;
    }
  };
  button.addEventListener('click', () => updateStatus(true));
  updateStatus();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function championImage(champion) {
  return `${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/img/champion/${encodeURIComponent(champion.image)}`;
}

function itemImage(item) {
  return `${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/img/item/${encodeURIComponent(item.image.full)}`;
}

function runeImage(rune) {
  return `${DATA_DRAGON_ROOT}/cdn/img/${rune.icon}`;
}

function shardImage(shard) {
  return `${DATA_DRAGON_ROOT}/cdn/img/perk-images/StatMods/${shard.icon}`;
}

function skillImage(spell) {
  return `${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/img/spell/${encodeURIComponent(spell.image.full)}`;
}

function summonerSpellImage(spell) {
  return `${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/img/spell/${encodeURIComponent(spell.image.full)}`;
}

function dataDragonImageError(image) {
  const label = image.dataset.imageLabel || image.alt || 'Data Dragon画像';
  loadError.hidden = false;
  loadError.textContent = window.FIORA_DATA_DRAGON_ROOT
    ? `${label}の画像を読み込めませんでした。ローカルデータを更新し、アプリを再起動してください。`
    : `${label}の画像を読み込めませんでした。Web用Data Dragonの画像ファイルを確認してください。`;
}

function visibleChampions() {
  const query = searchInput.value.trim().toLocaleLowerCase('ja');
  const selectedTag = championTagFilter.value;
  const minimumProgress = Number(championProgressFilter.value);
  const enemies = followState && Array.isArray(followState.enemies) ? followState.enemies : [];
  const enemyIds = enemies.length ? new Set(enemies.map((enemy) => enemy.id)) : null;
  return champions.filter((champion) => {
    const guide = matchups[champion.id];
    if (enemyIds ? !enemyIds.has(champion.id) : !hasCounterGuide(guide)) return false;
    if (selectedTag && !champion.tags.includes(selectedTag)) return false;
    const progress = normalizeProgress(guide && guide.progress);
    if (progress === null || progress < minimumProgress) return false;
    return champion.name.toLocaleLowerCase('ja').includes(query)
      || champion.id.toLocaleLowerCase('en').includes(query)
      || champion.title.toLocaleLowerCase('ja').includes(query);
  });
}

function renderChampionTagOptions() {
  championTags = Array.from(new Set(champions.flatMap((champion) => champion.tags)))
    .sort((a, b) => (RIOT_TAG_LABELS[a] || a).localeCompare(RIOT_TAG_LABELS[b] || b, 'ja'));
  championTagFilter.innerHTML = '<option value="">すべて</option>' + championTags.map((tag) =>
    `<option value="${escapeHtml(tag)}">${escapeHtml(RIOT_TAG_LABELS[tag] || tag)}</option>`
  ).join('');
  if (formChampionTagFilter) formChampionTagFilter.innerHTML = championTagFilter.innerHTML;
  if (categoryCheckboxes) {
    categoryCheckboxes.innerHTML = championTags.length
      ? championTags.map((tag) => `
        <label class="category-checkbox">
          <input type="checkbox" name="genericTag" value="${escapeHtml(tag)}">
          <span>${escapeHtml(RIOT_TAG_LABELS[tag] || tag)}</span>
        </label>
      `).join('')
      : '<span class="category-loading">Riotタグを読み込めません。</span>';
  }
  updateGenericNamePreview([]);
}

function normalizeRiotTags(tagIds) {
  const allowed = championTags.length ? championTags : Object.keys(RIOT_TAG_LABELS);
  const selected = new Set(Array.isArray(tagIds) ? tagIds : []);
  return allowed.filter((tag) => selected.has(tag));
}

function genericRiotTagsFromGuide(guide, id) {
  if (guide && Array.isArray(guide.riotTags)) {
    const assignedTags = normalizeRiotTags(guide.riotTags);
    if (assignedTags.length) return assignedTags;
  }
  const legacyCategories = new Set(genericCategoryIdsFromGuide(guide, id));
  return normalizeRiotTags(championTags.filter((tag) => legacyCategories.has(tag.toLowerCase())));
}

function genericRiotTagId(tagIds) {
  const slug = normalizeRiotTags(tagIds).map((tag) => tag.toLowerCase()).sort().join('-');
  return slug ? `riot-${slug}` : '';
}

function genericRiotTagName(tagIds) {
  return normalizeRiotTags(tagIds).map((tag) => RIOT_TAG_LABELS[tag] || tag).join('');
}

function selectedGenericTagIds() {
  return Array.from(categoryCheckboxes.querySelectorAll('input[name="genericTag"]:checked'))
    .map((input) => input.value);
}

function updateGenericNamePreview(tagIds) {
  if (!genericNamePreview) return;
  genericNamePreview.textContent = genericRiotTagName(tagIds || selectedGenericTagIds()) || 'タグを選択してください';
}

function visibleGenericCategories() {
  if (followState && Array.isArray(followState.enemies) && followState.enemies.length) return [];
  const query = searchInput.value.trim().toLocaleLowerCase('ja');
  const minimumProgress = Number(championProgressFilter.value);
  return registeredGenericChampions().filter((profile) => {
    const progress = normalizeProgress(profile.guide && profile.guide.progress);
    return progress !== null && progress >= minimumProgress
      && (!championTagFilter.value || profile.riotTags.includes(championTagFilter.value))
      && (profile.name.toLocaleLowerCase('ja').includes(query)
        || profile.id.toLocaleLowerCase('en').includes(query));
  });
}

function renderFormChampionOptions(selectedId = championSelect.value) {
  const tag = formChampionTagFilter.value;
  championSelect.innerHTML = '<option value="">チャンピオンを選択</option>' + champions
    .filter((champion) => !tag || champion.tags.includes(tag) || champion.id === selectedId)
    .map((champion) => {
      const outsideFilter = tag && !champion.tags.includes(tag);
      return `<option value="${escapeHtml(champion.id)}">${escapeHtml(champion.name)}${outsideFilter ? '（選択中）' : ''}</option>`;
    }).join('');
  championSelect.value = selectedId;
}

function normalizeGenericCategoryIds(categoryIds) {
  const selectedIds = new Set(Array.isArray(categoryIds) ? categoryIds : []);
  return categories.filter((category) => selectedIds.has(category.id)).map((category) => category.id);
}

function genericCategoryIdsFromGuide(guide, id) {
  const assigned = guide && guide.categories;
  return normalizeGenericCategoryIds(Array.isArray(assigned) ? assigned : String(id || '').split('-'));
}

function genericCategoryName(categoryIds) {
  const selectedIds = new Set(normalizeGenericCategoryIds(categoryIds));
  return categories.filter((category) => selectedIds.has(category.id))
    .map((category) => category.label)
    .join('');
}

function registeredGenericChampions() {
  return Object.entries(matchups).map(([id, guide]) => {
    const categoryIds = genericCategoryIdsFromGuide(guide, id);
    const riotTags = genericRiotTagsFromGuide(guide, id);
    const usesRiotTags = Boolean(guide && Array.isArray(guide.riotTags) && riotTags.length);
    return {
      id,
      name: usesRiotTags ? genericRiotTagName(riotTags) : genericCategoryName(categoryIds),
      categoryIds,
      riotTags,
      usesRiotTags,
      guide
    };
  }).filter((profile) => profile.name && hasCounterGuide(profile.guide));
}

function hasCounterGuide(guide) {
  if (!guide || typeof guide !== 'object') return false;
  return FIELDS.some(([key]) => typeof guide[key] === 'string' && guide[key].trim())
    || MATCHUP_RATING_OPTIONS.includes(guide.matchupRating)
    || MATCHUP_RATING_OPTIONS.includes(guide.laneRating)
    || normalizeProgress(guide.progress) !== null
    || hasAnyRuneSelection(guide.runes)
    || (Array.isArray(guide.skillOrder) && guide.skillOrder.length > 0)
    || (Array.isArray(guide.summonerSpells) && guide.summonerSpells.length > 0)
    || hasBuildItems(normalizeBuildSelection(guide.build));
}

function renderChampionList() {
  const filtered = visibleChampions();
  const genericCategories = hideGenericButton.getAttribute('aria-pressed') === 'true'
    ? [] : visibleGenericCategories();
  pickerResultCount.textContent = `${filtered.length} · ${genericCategories.length}`;
  if (!filtered.length && !genericCategories.length) {
    championList.innerHTML = '<p class="no-results">該当するチャンピオン・汎用対面がありません。</p>';
    return;
  }

  const entries = [
    ...filtered.map((champion) => ({ kind: 'champion', item: champion, guide: matchups[champion.id] })),
    ...genericCategories.map((category) => ({ kind: 'generic', item: category, guide: category.guide }))
  ];
  const sortOrder = championSort.value;
  entries.sort((a, b) => {
    if (sortOrder !== 'name') {
      const progressA = normalizeProgress(a.guide && a.guide.progress);
      const progressB = normalizeProgress(b.guide && b.guide.progress);
      if (progressA === null && progressB !== null) return 1;
      if (progressB === null && progressA !== null) return -1;
      if (progressA !== progressB) return (progressA - progressB) * (sortOrder === 'progress-asc' ? 1 : -1);
    }
    return a.item.name.localeCompare(b.item.name, 'ja')
      || a.item.id.localeCompare(b.item.id, 'en')
      || a.kind.localeCompare(b.kind, 'en');
  });
  championList.innerHTML = entries.map(({ kind, item, guide }) => kind === 'champion' ? `
    <button class="champion-option" type="button" role="option"
      aria-selected="${item.id === selectedChampionId}"
      data-champion-id="${escapeHtml(item.id)}">
      <img src="${escapeHtml(championImage(item))}" alt="" loading="lazy" data-image-label="${escapeHtml(item.name)}">
      <span class="option-name">${escapeHtml(item.name)}</span>
      ${renderOptionMeta(guide)}
    </button>
  ` : `
    <button class="champion-option category-option" type="button" role="option"
      aria-selected="${item.id === selectedCategoryId}"
      data-category-id="${escapeHtml(item.id)}">
      <span class="category-option-mark" aria-hidden="true">汎</span>
      <span class="option-name">${escapeHtml(item.name)} <small>汎用対面</small></span>
      ${renderOptionMeta(guide)}
    </button>
  `).join('');
}

function updateChampionCount() {
  const matchupCount = champions.filter((champion) => hasCounterGuide(matchups[champion.id])).length;
  const genericCount = registeredGenericChampions().length;
  championCount.textContent = `${matchupCount} 対策 · ${genericCount} 汎用`;
}

function formatUpdatedAt(guide) {
  if (!guide || !guide.updatedAt || !guide.patch) return '';
  return `更新 ${escapeHtml(guide.updatedAt)} · Patch ${escapeHtml(guide.patch)}`;
}

function localDateString() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function selectedStyle(path) {
  const id = path === 'primary' ? primaryStyleId : secondaryStyleId;
  return runeStyles.find((style) => String(style.id) === String(id));
}

function renderStylePickers() {
  for (const path of ['primary', 'secondary']) {
    const container = document.querySelector(`#${path}-style-picker`);
    const selectedId = path === 'primary' ? primaryStyleId : secondaryStyleId;
    const otherId = path === 'primary' ? secondaryStyleId : primaryStyleId;
    container.innerHTML = runeStyles.map((style) => `
      <button class="style-choice${String(style.id) === String(selectedId) ? ' is-selected' : ''}" type="button"
        data-style-path="${path}" data-style-id="${style.id}" aria-pressed="${String(style.id) === String(selectedId)}"
        aria-label="${escapeHtml(style.name)}" title="${escapeHtml(style.name)}"
        ${String(style.id) === String(otherId) ? 'disabled' : ''}>
        <img src="${escapeHtml(runeImage(style))}" alt="" data-image-label="${escapeHtml(style.name)}">
        <span>${escapeHtml(style.name)}</span>
      </button>
    `).join('');
  }
}

function runeChoiceButton(rune, path, slotIndex, selectedId, disabled) {
  const selected = String(rune.id) === String(selectedId);
  return `
    <button class="rune-choice${selected ? ' is-selected' : ''}" type="button"
      data-rune-path="${path}" data-rune-slot="${slotIndex}" data-rune-id="${rune.id}"
      aria-pressed="${selected}" aria-label="${escapeHtml(rune.name)}" title="${escapeHtml(rune.name)}"
      ${disabled ? 'disabled' : ''}>
      <img src="${escapeHtml(runeImage(rune))}" alt="" data-image-label="${escapeHtml(rune.name)}">
      <span>${escapeHtml(rune.name)}</span>
    </button>
  `;
}

function descriptionText(description) {
  const markup = String(description || '').replace(/<[^>]*>/g, ' ');
  const decoder = document.createElement('textarea');
  decoder.innerHTML = markup;
  return decoder.value.replace(/\s+/g, ' ').trim();
}

function renderRuneDescription(rune) {
  const container = document.querySelector('#rune-description');
  if (!container) return;
  if (!rune) {
    container.innerHTML = '<span>ルーンにカーソルを合わせるか、選択すると説明が表示されます。</span>';
    return;
  }
  const description = descriptionText(rune.longDesc || rune.shortDesc);
  container.innerHTML = `
    <strong>${escapeHtml(rune.name)}</strong>
    <p>${escapeHtml(description || '説明はありません。')}</p>
  `;
}

function renderPrimaryRuneSlots() {
  const style = selectedStyle('primary');
  const container = document.querySelector('#primary-rune-slots');
  if (!style) {
    container.innerHTML = '<p class="selection-loading">メインパスを選択してください。</p>';
    return;
  }
  container.innerHTML = style.slots.map((slot, index) => `
    <section class="rune-slot">
      <h4>${index === 0 ? 'キーストーン' : `メインルーン ${index}`}</h4>
      <div class="rune-option-grid">
        ${slot.runes.map((rune) => runeChoiceButton(rune, 'primary', index, primaryPerkIds[index], false)).join('')}
      </div>
    </section>
  `).join('');
}

function renderSecondaryRuneSummary() {
  const selectedRunes = secondaryTierPerkIds.map((id) => runeById.get(String(id))).filter(Boolean);
  document.querySelector('#secondary-rune-count').textContent = `${selectedRunes.length} / 2 選択中`;
  document.querySelector('#secondary-rune-summary').innerHTML = Array.from({ length: 2 }, (_, index) => {
    const rune = selectedRunes[index];
    return `<div class="secondary-rune-pick">
      <span>サブルーン ${index + 1}</span>
      ${rune
        ? `<img src="${escapeHtml(runeImage(rune))}" alt="${escapeHtml(rune.name)}" data-image-label="${escapeHtml(rune.name)}"><strong>${escapeHtml(rune.name)}</strong>`
        : '<span class="empty-rune-pick">未選択</span>'}
    </div>`;
  }).join('');
}

function renderSecondaryRuneSlots() {
  const style = selectedStyle('secondary');
  const container = document.querySelector('#secondary-rune-slots');
  if (!style) {
    container.innerHTML = '<p class="selection-loading">サブパスを選択してください。</p>';
    renderSecondaryRuneSummary();
    return;
  }
  const selectedCount = secondaryTierPerkIds.filter(Boolean).length;
  container.innerHTML = style.slots.slice(1).map((slot, index) => {
    const tierSelected = Boolean(secondaryTierPerkIds[index]);
    return `
      <section class="secondary-tier">
        <h4>段 ${index + 1}${tierSelected ? ' · 選択中' : ''}</h4>
        <div class="rune-option-grid">
          ${slot.runes.map((rune) => runeChoiceButton(
            rune, 'secondary', index, secondaryTierPerkIds[index], selectedCount >= 2 && !tierSelected
          )).join('')}
        </div>
      </section>
    `;
  }).join('');
  renderSecondaryRuneSummary();
}

function renderShardEditor() {
  document.querySelector('#shard-slots').innerHTML = SHARD_ROWS.map((row, index) => `
    <section class="shard-slot">
      <h4>${escapeHtml(row.label)}</h4>
      <div class="shard-choice-grid">
        ${row.choices.map((shard) => {
          const selected = Number(selectedShardIds[index]) === shard.id;
          return `
            <button class="shard-choice${selected ? ' is-selected' : ''}" type="button"
              data-shard-slot="${index}" data-shard-id="${shard.id}" aria-pressed="${selected}"
              aria-label="${escapeHtml(shard.name)}" title="${escapeHtml(shard.name)}">
              <img src="${escapeHtml(shardImage(shard))}" alt="" data-image-label="${escapeHtml(shard.name)}">
              <span>${escapeHtml(shard.name)}</span>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `).join('');
}

function renderSummonerSpellEditor() {
  if (!summonerSpellPicker) return;
  if (!summonerSpells.length) {
    summonerSpellPicker.innerHTML = '<p class="selection-loading">サモナースペル情報を読み込み中…</p>';
    return;
  }
  summonerSpellPicker.innerHTML = `
    <div class="summoner-spell-patterns">
      ${selectedSummonerSpellSets.map((pattern, patternIndex) => `
        ${patternIndex ? '<div class="summoner-spell-or">OR</div>' : ''}
        <section class="summoner-spell-pattern">
          <div class="summoner-spell-pattern-heading">
            <span>パターン ${patternIndex + 1} · ${pattern.spells.filter(Boolean).length} / 2 選択中</span>
            ${patternIndex ? `<button class="summoner-spell-remove" type="button" data-remove-summoner-pattern="${patternIndex}">このパターンを削除</button>` : ''}
          </div>
          <label class="field build-option-note-field">
            <span>このサモナースペルパターンを選ぶ条件・メモ</span>
            <textarea data-summoner-spell-note="${patternIndex}" rows="2" maxlength="240" placeholder="例: テレポートが必要な場合">${escapeHtml(pattern.note)}</textarea>
          </label>
          <div class="summoner-spell-choices">
            ${summonerSpells.map((spell) => {
              const selected = pattern.spells.includes(String(spell.key));
              return `
                <button class="summoner-spell-choice${selected ? ' is-selected' : ''}" type="button"
                  data-summoner-spell-pattern="${patternIndex}" data-summoner-spell-id="${escapeHtml(spell.key)}"
                  aria-pressed="${selected}" aria-label="${escapeHtml(spell.name)}" title="${escapeHtml(spell.name)}">
                  <img src="${escapeHtml(summonerSpellImage(spell))}" alt="" data-image-label="${escapeHtml(spell.name)}">
                  <span>${escapeHtml(spell.name)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      `).join('')}
    </div>
    <button class="summoner-spell-add" type="button" data-add-summoner-pattern>＋ ORパターンを追加</button>
  `;
}

function normalizeRunePatterns(runes) {
  if (Array.isArray(runes)) return runes;
  return runes && typeof runes === 'object' ? [runes] : [];
}

function renderRunePatternPicker() {
  document.querySelector('#rune-pattern-picker').innerHTML = runePatterns.map((_, index) => `
    ${index ? '<span class="summoner-spell-or">OR</span>' : ''}
    <button class="build-group-button${index === activeRunePatternIndex ? ' is-selected' : ''}" type="button"
      data-rune-pattern="${index}" aria-pressed="${index === activeRunePatternIndex}">パターン ${index + 1}</button>
  `).join('') + `
    <button class="summoner-spell-add" type="button" data-add-rune-pattern>＋ ORパターンを追加</button>
    ${runePatterns.length > 1
      ? `<button class="summoner-spell-remove" type="button" data-remove-rune-pattern>パターン ${activeRunePatternIndex + 1}を削除</button>`
      : ''}
  `;
}

function setRunePatterns(runes) {
  runePatterns = normalizeRunePatterns(runes).slice();
  if (!runePatterns.length) runePatterns = [null];
  activeRunePatternIndex = 0;
  renderRunePatternPicker();
  renderRuneEditor(runePatterns[0]);
}

function renderRuneEditor(runes) {
  document.querySelector('#rune-pattern-note').value = runes && typeof runes.note === 'string' ? runes.note : '';
  primaryStyleId = runes && runes.primaryStyleId ? String(runes.primaryStyleId) : '';
  secondaryStyleId = runes && runes.secondaryStyleId ? String(runes.secondaryStyleId) : '';
  primaryPerkIds = runes && Array.isArray(runes.primaryPerkIds)
    ? Array.from({ length: 4 }, (_, index) => String(runes.primaryPerkIds[index] || ''))
    : Array(4).fill('');
  secondaryTierPerkIds = Array(3).fill('');
  pendingSecondaryPerkIds = [];
  if (runes && Array.isArray(runes.secondaryPerkIds)) {
    const style = selectedStyle('secondary');
    if (style) {
      for (const id of runes.secondaryPerkIds) {
        const tierIndex = style.slots.slice(1).findIndex((slot) => slot.runes.some((rune) => rune.id === Number(id)));
        if (tierIndex >= 0) secondaryTierPerkIds[tierIndex] = String(id);
      }
    } else {
      pendingSecondaryPerkIds = [...runes.secondaryPerkIds];
    }
  }
  selectedShardIds = runes && Array.isArray(runes.shardIds)
    ? Array.from({ length: 3 }, (_, index) => String(runes.shardIds[index] || ''))
    : Array(3).fill('');
  renderStylePickers();
  renderPrimaryRuneSlots();
  renderSecondaryRuneSlots();
  renderShardEditor();
  const selectedRuneId = [...primaryPerkIds, ...secondaryTierPerkIds].find(Boolean);
  renderRuneDescription(selectedRuneId ? runeById.get(String(selectedRuneId)) : null);
}

function normalizeSummonerSpellSets(spellSets) {
  if (!Array.isArray(spellSets) || !spellSets.length) return [];
  const normalized = spellSets.every((spell) => spell == null || typeof spell !== 'object') ? [spellSets] : spellSets;
  return normalized.map((pattern) => {
    const spells = Array.isArray(pattern) ? pattern : Array.isArray(pattern?.spells) ? pattern.spells : [];
    return {
      spells: spells.slice(0, 2).map((id) => id == null ? '' : String(id)),
      note: pattern && typeof pattern.note === 'string' ? pattern.note : ''
    };
  });
}

function setSummonerSpells(spellSets) {
  selectedSummonerSpellSets = normalizeSummonerSpellSets(spellSets).map((pattern) => ({
    spells: Array.from({ length: 2 }, (_, index) => {
      const id = pattern.spells[index] || '';
      return !summonerSpellById.size || summonerSpellById.has(String(id)) ? String(id) : '';
    }),
    note: pattern.note
  }));
  if (!selectedSummonerSpellSets.length) selectedSummonerSpellSets = [{ spells: Array(2).fill(''), note: '' }];
  renderSummonerSpellEditor();
}

function collectSummonerSpells() {
  const patterns = selectedSummonerSpellSets.map((pattern) => ({
    spells: pattern.spells.filter(Boolean).map(Number),
    note: pattern.note.trim()
  })).filter((pattern) => pattern.spells.length || pattern.note);
  return patterns.some((pattern) => pattern.note)
    ? patterns.map((pattern) => pattern.note ? pattern : { spells: pattern.spells })
    : patterns.map((pattern) => pattern.spells);
}

function emptyBuildSelection() {
  return {
    start: [],
    early: [],
    core: [],
    options: [{ note: '', items: [] }, { note: '', items: [] }, { note: '', items: [] }]
  };
}

function normalizeBuildSelection(build) {
  if (Array.isArray(build)) {
    return { ...emptyBuildSelection(), core: build.map(String) };
  }
  if (!build || typeof build !== 'object') return emptyBuildSelection();
  return {
    start: Array.isArray(build.start) ? build.start.map(String) : [],
    early: Array.isArray(build.early) ? build.early.map(String) : [],
    core: Array.isArray(build.core) ? build.core.map(String) : [],
    options: Array.from({ length: 3 }, (_, index) => {
      const option = build.options && build.options[index];
      if (Array.isArray(option)) return { note: '', items: option.map(String) };
      return {
        note: option && typeof option.note === 'string' ? option.note : '',
        items: option && Array.isArray(option.items) ? option.items.map(String) : []
      };
    })
  };
}

function buildGroupItems(groupId, build) {
  const selection = build || selectedBuild;
  if (groupId === 'start' || groupId === 'early') return selection[groupId];
  if (groupId === 'core') return selection.core;
  const optionIndex = Number(groupId.replace('option', '')) - 1;
  return selection.options[optionIndex]?.items || [];
}

function buildGroupLabel(groupId) {
  if (groupId === 'start') return 'スタートアイテム';
  if (groupId === 'early') return '序盤アイテム';
  return groupId === 'core' ? 'コアアイテム' : `オプション${groupId.replace('option', '')}`;
}

function buildItemIds(build) {
  const selection = normalizeBuildSelection(build);
  return [...selection.start, ...selection.early, ...selection.core, ...selection.options.flatMap((option) => option.items)];
}

function hasBuildItems(build) {
  return buildItemIds(build).length > 0;
}

function renderBuildGroupPicker() {
  const groups = [
    { id: 'start', label: 'スタートアイテム', count: selectedBuild.start.length },
    { id: 'early', label: '序盤アイテム', count: selectedBuild.early.length },
    { id: 'core', label: 'コアアイテム', count: selectedBuild.core.length },
    ...selectedBuild.options.map((option, index) => ({
      id: `option${index + 1}`,
      label: `オプション${index + 1}`,
      count: option.items.length
    }))
  ];
  document.querySelector('#build-group-picker').innerHTML = groups.map((group) => `
    <button class="build-group-button${group.id === activeBuildGroup ? ' is-selected' : ''}" type="button"
      data-build-group="${group.id}" aria-pressed="${group.id === activeBuildGroup}">
      ${group.label}<span>${group.count}</span>
    </button>
  `).join('');
}

function renderBuildItemGroup(groupId, items, emptySlots) {
  const itemCards = items.map((id) => {
    const item = itemById.get(String(id));
    return item
      ? `<button class="build-selected-item" type="button" data-remove-item-id="${escapeHtml(item.id)}"
          data-remove-build-group="${groupId}" aria-label="${escapeHtml(item.name)}を${buildGroupLabel(groupId)}から削除">
          <img src="${escapeHtml(itemImage(item))}" alt="" data-image-label="${escapeHtml(item.name)}">
          <span>${escapeHtml(item.name)}</span><b aria-hidden="true">×</b>
        </button>`
      : `<div class="build-empty-slot"><small>未取得: ${escapeHtml(id)}</small></div>`;
  }).join('');
  const placeholders = Array.from({ length: Math.max(0, emptySlots) }, (_, index) =>
    `<div class="build-empty-slot"><span>${items.length + index + 1}</span><small>アイテム</small></div>`
  ).join('');
  return `<section class="build-item-group">
    <h4>${escapeHtml(buildGroupLabel(groupId))}${groupId === 'core' ? ' · 必須' : ''}</h4>
    <div class="build-selected-row">${itemCards}${placeholders}</div>
  </section>`;
}

function renderSelectedBuild() {
  const container = document.querySelector('#build-selected');
  const activeItems = buildGroupItems(activeBuildGroup);
  if (activeBuildGroup === 'start' || activeBuildGroup === 'early' || activeBuildGroup === 'core') {
    container.innerHTML = renderBuildItemGroup(activeBuildGroup, activeItems, 6 - activeItems.length);
    document.querySelector('#item-result-count').textContent = `${buildGroupLabel(activeBuildGroup)} ${activeItems.length} / 6`;
    return;
  }
  const combinedCount = selectedBuild.core.length + activeItems.length;
  container.innerHTML = `
    ${renderBuildItemGroup('core', selectedBuild.core, 0)}
    ${renderBuildItemGroup(activeBuildGroup, activeItems, 6 - combinedCount)}
  `;
  document.querySelector('#item-result-count').textContent =
    `コア ${selectedBuild.core.length} + ${buildGroupLabel(activeBuildGroup)} ${activeItems.length} = ${combinedCount} / 6`;
}

function renderBuildOptionNote() {
  const field = document.querySelector('#build-option-note-field');
  const input = document.querySelector('#build-option-note');
  const isOption = activeBuildGroup.startsWith('option');
  field.hidden = !isOption;
  input.value = isOption ? selectedBuild.options[Number(activeBuildGroup.replace('option', '')) - 1].note : '';
}

function itemMatchesCategory(item, categoryId) {
  if (categoryId === 'all') return true;
  const category = ITEM_FILTERS.find((filter) => filter.id === categoryId);
  return Boolean(category && (item.tags || []).some((tag) => category.tags.includes(tag)));
}

function renderItemFilters() {
  document.querySelector('#item-category-filters').innerHTML = ITEM_FILTERS.map((filter) => `
    <button class="item-category-button${filter.id === itemCategoryFilter ? ' is-selected' : ''}" type="button"
      data-item-category="${filter.id}" aria-pressed="${filter.id === itemCategoryFilter}">
      ${escapeHtml(filter.label)}
    </button>
  `).join('');
}

function renderItemTagOptions() {
  const tags = Array.from(new Set(items.flatMap((item) => item.tags || [])))
    .sort((a, b) => (ITEM_TAG_PRIORITY.get(a) ?? ITEM_TAG_PRIORITY.size) - (ITEM_TAG_PRIORITY.get(b) ?? ITEM_TAG_PRIORITY.size)
      || (ITEM_TAG_LABELS[a] || a).localeCompare(ITEM_TAG_LABELS[b] || b, 'ja') || a.localeCompare(b, 'en'));
  const container = document.querySelector('#item-tag-filter');
  container.closest('fieldset').style.setProperty('--item-filter-columns', Math.ceil((tags.length + 1) / 3));
  container.innerHTML =
    '<button class="item-category-button" type="button" data-clear-item-tags>タグを解除</button>' + tags.map((tag) => {
      const label = ITEM_TAG_LABELS[tag] || tag;
      const duplicateLabel = tags.some((other) => other !== tag && (ITEM_TAG_LABELS[other] || other) === label);
      const shortLabel = ITEM_TAG_SHORT_LABELS[tag] || `${label}${duplicateLabel ? ` (${tag})` : ''}`;
      const fullLabel = `${label} (${tag})`;
      return `<button class="item-category-button${selectedItemTags.has(tag) ? ' is-selected' : ''}" type="button"
        data-item-tag="${escapeHtml(tag)}" aria-pressed="${selectedItemTags.has(tag)}"
        aria-label="${escapeHtml(fullLabel)}" title="${escapeHtml(fullLabel)}">
        ${escapeHtml(shortLabel)}
      </button>`;
    }).join('');
}

function renderItemDescription(item) {
  const container = document.querySelector('#item-description');
  if (!item) {
    container.innerHTML = '<span>アイテムにカーソルを合わせるか、選択すると説明が表示されます。</span>';
    return;
  }
  const description = descriptionText(item.description);
  container.innerHTML = `
    <strong>${escapeHtml(item.name)}</strong>
    <p>${escapeHtml(description || '説明はありません。')}</p>
  `;
}

function renderItemGallery() {
  const query = document.querySelector('#item-search').value.trim().toLocaleLowerCase('ja');
  const tags = Array.from(selectedItemTags);
  const sortOrder = document.querySelector('#item-sort').value;
  const activeItems = buildGroupItems(activeBuildGroup);
  const filtered = items.filter((item) => itemMatchesCategory(item, itemCategoryFilter)
    && tags.every((tag) => (item.tags || []).includes(tag))
    && (!query || item.name.toLocaleLowerCase('ja').includes(query)
      || item.id.includes(query) || (item.tags || []).some((tag) => tag.toLocaleLowerCase('ja').includes(query))));
  filtered.sort((a, b) => {
    if (sortOrder !== 'name') {
      const priceA = a.gold?.total;
      const priceB = b.gold?.total;
      if (!Number.isFinite(priceA) && Number.isFinite(priceB)) return 1;
      if (!Number.isFinite(priceB) && Number.isFinite(priceA)) return -1;
      if (Number.isFinite(priceA) && Number.isFinite(priceB) && priceA !== priceB) {
        return (priceA - priceB) * (sortOrder === 'price-asc' ? 1 : -1);
      }
    }
    return a.name.localeCompare(b.name, 'ja') || Number(a.id) - Number(b.id);
  });
  const gallery = document.querySelector('#item-gallery');
  if (!filtered.length) {
    gallery.innerHTML = '<p class="selection-loading">該当するアイテムがありません。</p>';
    return;
  }
  gallery.innerHTML = filtered.map((item) => {
    const selected = activeItems.includes(item.id);
    const includedInCore = activeBuildGroup.startsWith('option') && selectedBuild.core.includes(item.id);
    return `
      <button class="item-card${selected ? ' is-selected' : ''}${includedInCore ? ' is-in-core' : ''}" type="button"
        data-item-id="${escapeHtml(item.id)}" aria-pressed="${selected}" ${includedInCore ? 'disabled' : ''}
        title="${escapeHtml(item.name)}${includedInCore ? ' · コアに含まれています' : ''}">
        <img src="${escapeHtml(itemImage(item))}" alt="" loading="lazy" data-image-label="${escapeHtml(item.name)}">
        <span>${escapeHtml(item.name)}</span>
        <small>${Number.isFinite(item.gold?.total) ? `${item.gold.total}G` : '価格不明'}</small>
      </button>
    `;
  }).join('');
}

function renderBuildEditor(build) {
  selectedBuild = normalizeBuildSelection(build);
  activeBuildGroup = 'start';
  renderBuildGroupPicker();
  renderBuildOptionNote();
  renderSelectedBuild();
  renderItemFilters();
  renderItemGallery();
  renderItemDescription(null);
}

function maximumBasicSkillRank(level) {
  return Math.min(5, Math.floor((level + 1) / 2));
}

function maximumUltimateSkillRank(level) {
  if (level >= 16) return 3;
  if (level >= 11) return 2;
  if (level >= 6) return 1;
  return 0;
}

function canAssignSkill(level, skill, previousSelections) {
  const currentRank = previousSelections.filter((selected) => selected === skill).length;
  const maximumRank = skill === 'R'
    ? maximumUltimateSkillRank(level)
    : maximumBasicSkillRank(level);
  return currentRank < maximumRank;
}

function renderSkillOrderEditor() {
  const container = document.querySelector('#skill-order-editor');
  if (fioraSpells.length !== 4) {
    container.innerHTML = '<p class="selection-loading">Fioraのスキル情報を読み込めません。</p>';
    return;
  }
  const levels = Array.from({ length: 18 }, (_, index) => index + 1);
  const headings = levels.map((level) => `<th scope="col">${level}</th>`).join('');
  const rows = SKILL_KEYS.map((key, skillIndex) => `
    <tr>
      <th scope="row" class="skill-icon-heading" title="${escapeHtml(fioraSpells[skillIndex].name)}">
        <img src="${escapeHtml(skillImage(fioraSpells[skillIndex]))}" alt="${key}" data-image-label="Fiora ${key}">
      </th>
      ${levels.map((level, index) => {
        const disabled = !canAssignSkill(level, key, skillOrderValues.slice(0, index));
        const selected = skillOrderValues[index] === key;
        return `<td><button class="skill-cell${selected ? ' is-selected' : ''}" type="button"
          data-skill-level="${level}" data-skill="${key}" aria-label="Lv${level} ${key}"
          aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>${selected ? level : ''}</button></td>`;
      }).join('')}
    </tr>
  `).join('');
  container.innerHTML = `
    <div class="skill-order-scroll">
      <table class="skill-order-grid">
        <thead><tr><th scope="col" aria-label="スキル"></th>${headings}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function setSkillOrder(order) {
  skillOrderValues = Array(18).fill('');
  if (Array.isArray(order)) {
    order.slice(0, 18).forEach((skill, index) => {
      skillOrderValues[index] = SKILL_KEYS.includes(skill) ? skill : '';
    });
  }
  renderSkillOrderEditor();
}

function hasAnyRuneSelection(runes) {
  if (Array.isArray(runes)) return runes.some(hasAnyRuneSelection);
  return Boolean(runes && (
    runes.primaryStyleId || runes.secondaryStyleId
    || (Array.isArray(runes.primaryPerkIds) && runes.primaryPerkIds.some(Boolean))
    || (Array.isArray(runes.secondaryPerkIds) && runes.secondaryPerkIds.some(Boolean))
    || (Array.isArray(runes.shardIds) && runes.shardIds.some(Boolean))
  ));
}

function hasAnySummonerSpellSelection(spellIds) {
  return normalizeSummonerSpellSets(spellIds).some((pattern) => pattern.spells.some(Boolean) || pattern.note.trim());
}

function collectRuneSelection() {
  const selection = {
    primaryStyleId: Number(primaryStyleId) || '',
    primaryPerkIds: primaryPerkIds.map((id) => Number(id) || ''),
    secondaryStyleId: Number(secondaryStyleId) || '',
    secondaryPerkIds: (pendingSecondaryPerkIds.length ? pendingSecondaryPerkIds : secondaryTierPerkIds.filter(Boolean))
      .map((id) => Number(id)),
    shardIds: selectedShardIds.map((id) => Number(id) || '')
  };
  const note = document.querySelector('#rune-pattern-note').value.trim();
  if (note) selection.note = note;
  return selection;
}

function collectRunePatterns() {
  runePatterns[activeRunePatternIndex] = collectRuneSelection();
  return runePatterns.length === 1 ? runePatterns[0] : [...runePatterns];
}

function collectSkillOrder() {
  return skillOrderValues.some(Boolean) ? [...skillOrderValues] : null;
}

function collectBuild() {
  return {
    start: [...selectedBuild.start],
    early: [...selectedBuild.early],
    core: [...selectedBuild.core],
    options: selectedBuild.options.map((option) => ({
      note: option.note.trim(),
      items: [...option.items]
    }))
  };
}

function runeChoiceMarkup(rune, label) {
  if (!rune) return '';
  return `
    <span class="guide-icon-choice">
      <img src="${escapeHtml(runeImage(rune))}" alt="" data-image-label="${escapeHtml(rune.name)}">
      <span>${escapeHtml(label || rune.name)}</span>
    </span>
  `;
}

function renderRuneGuide(runes) {
  if (typeof runes === 'string') {
    return `<article class="guide-card"><h4>ルーン・シャード</h4><p>${escapeHtml(runes)}</p></article>`;
  }
  const patterns = normalizeRunePatterns(runes).filter(hasAnyRuneSelection);
  if (!patterns.length) return '';
  return `<article class="guide-card structured-guide-card">
    <h4>ルーン・シャード</h4>
    ${patterns.map((pattern, index) => `
      ${index ? '<div class="guide-rune-or">OR</div>' : ''}
      <div class="guide-rune-pattern">
        ${patterns.length > 1 ? `<strong class="guide-rune-pattern-label">パターン ${index + 1}</strong>` : ''}
        ${pattern.note ? `<p class="build-option-note">${escapeHtml(pattern.note)}</p>` : ''}
        ${renderRunePattern(pattern)}
      </div>
    `).join('')}
  </article>`;
}

function renderRunePattern(runes) {
  const primaryStyle = runeStyles.find((style) => style.id === Number(runes.primaryStyleId));
  const secondaryStyle = runeStyles.find((style) => style.id === Number(runes.secondaryStyleId));
  const primary = Array.isArray(runes.primaryPerkIds) ? runes.primaryPerkIds : [];
  const secondary = Array.isArray(runes.secondaryPerkIds) ? runes.secondaryPerkIds : [];
  const shards = Array.isArray(runes.shardIds) ? runes.shardIds : [];
  const primaryMarkup = primary.map((id) => runeChoiceMarkup(runeById.get(String(id)))).join('');
  const secondaryMarkup = secondary.map((id) => runeChoiceMarkup(runeById.get(String(id)))).join('');
  const shardMarkup = shards.map((id, index) => {
    const shard = SHARD_ROWS[index]?.choices.find((choice) => choice.id === Number(id));
    if (!shard) return '';
    return `
      <span class="guide-icon-choice">
        <img src="${escapeHtml(shardImage(shard))}" alt="" data-image-label="${escapeHtml(shard.name)}">
        <span>${escapeHtml(shard.name)}</span>
      </span>
    `;
  }).join('');
  return `
    <div class="guide-rune-groups">
      ${primaryMarkup ? `<div><strong>メイン · ${escapeHtml(primaryStyle ? primaryStyle.name : '')}</strong><div class="guide-icon-list">${primaryMarkup}</div></div>` : ''}
      ${secondaryMarkup ? `<div><strong>サブ · ${escapeHtml(secondaryStyle ? secondaryStyle.name : '')}</strong><div class="guide-icon-list">${secondaryMarkup}</div></div>` : ''}
      ${shardMarkup ? `<div><strong>シャード</strong><div class="guide-icon-list">${shardMarkup}</div></div>` : ''}
    </div>
  `;
}

function renderSummonerSpellGuide(spellIds) {
  const spellSets = normalizeSummonerSpellSets(spellIds)
    .map((pattern) => ({ ...pattern, spells: pattern.spells.map((id) => summonerSpellById.get(String(id))).filter(Boolean) }))
    .filter((pattern) => pattern.spells.length);
  if (!spellSets.length) return '';
  const patterns = spellSets.map((pattern, patternIndex) => {
    const choices = pattern.spells.map((spell) => `
        <span class="guide-icon-choice">
          <img src="${escapeHtml(summonerSpellImage(spell))}" alt="" data-image-label="${escapeHtml(spell.name)}">
          <span>${escapeHtml(spell.name)}</span>
        </span>
      `).join('');
    return `${patternIndex ? '<div class="guide-summoner-spell-or">OR</div>' : ''}
      <div class="guide-summoner-spell-pattern">
        ${pattern.note ? `<p class="build-option-note">${escapeHtml(pattern.note)}</p>` : ''}
        <div class="guide-icon-list">${choices}</div>
      </div>`;
  }).join('');
  return `<article class="guide-card"><h4>サモナースペル</h4><div class="guide-summoner-spell-patterns">${patterns}</div></article>`;
}

function renderSkillGuide(skillOrder) {
  if (typeof skillOrder === 'string') {
    return `<article class="guide-card"><h4>スキルオーダー</h4><p>${escapeHtml(skillOrder)}</p></article>`;
  }
  if (!Array.isArray(skillOrder) || !skillOrder.length) return '';
  const rows = SKILL_KEYS.map((key, skillIndex) => {
    const spell = fioraSpells[skillIndex];
    const cells = Array.from({ length: 18 }, (_, index) => {
      const selected = skillOrder[index] === key;
      return `<td><span class="guide-skill-cell${selected ? ' is-selected' : ''}"
        aria-label="Lv${index + 1} ${key}" title="Lv${index + 1} ${key}">${selected ? index + 1 : ''}</span></td>`;
    }).join('');
    return `<tr>
      <th scope="row" class="guide-skill-icon-heading" title="${escapeHtml(spell ? spell.name : key)}">
        ${spell ? `<img src="${escapeHtml(skillImage(spell))}" alt="${key}" data-image-label="Fiora ${key}">` : escapeHtml(key)}
      </th>${cells}
    </tr>`;
  }).join('');
  return `<article class="guide-card structured-guide-card">
    <h4>スキルオーダー · Fiora</h4>
    <div class="guide-skill-order-scroll">
      <table class="guide-skill-order-grid" aria-label="Fioraのレベル別スキルオーダー"><tbody>${rows}</tbody></table>
    </div>
  </article>`;
}

function renderBuildGuide(build) {
  if (typeof build === 'string') {
    return `<article class="guide-card"><h4>ビルド</h4><p>${escapeHtml(build)}</p></article>`;
  }
  const selection = normalizeBuildSelection(build);
  if (!hasBuildItems(selection)) return '';
  const renderGroup = (label, ids, note) => {
    if (!ids.length && !note) return '';
    const icons = ids.map((id) => {
      const item = itemById.get(String(id));
      return item ? `
        <span class="guide-icon-choice">
          <img src="${escapeHtml(itemImage(item))}" alt="" data-image-label="${escapeHtml(item.name)}">
          <span>${escapeHtml(item.name)}</span>
        </span>
      ` : `<span class="guide-missing-item">アイテム ${escapeHtml(id)} (未取得)</span>`;
    }).join('');
    return `<div class="guide-build-group"><strong>${escapeHtml(label)}</strong>
      ${note ? `<p class="build-option-note">${escapeHtml(note)}</p>` : ''}
      <div class="guide-icon-list">${icons}</div></div>`;
  };
  const options = selection.options.map((option, index) =>
    renderGroup(`オプション${index + 1}`, option.items, option.note.trim())
  ).join('');
  return `<article class="guide-card structured-guide-card"><h4>ビルド</h4>
    ${renderGroup('スタートアイテム', selection.start)}
    ${renderGroup('序盤アイテム', selection.early)}
    ${renderGroup('コアアイテム · 必須', selection.core)}${options}</article>`;
}

function renderPlaystyleGuide(guide) {
  if (!guide) return '';
  const macro = typeof guide.macroPlan === 'string' ? guide.macroPlan.trim() : '';
  const lanePlan = typeof guide.lanePlan === 'string' ? guide.lanePlan.trim() : '';
  const levels = [
    ['Lv1', guide.micro1],
    ['Lv2', guide.micro2],
    ['Lv3〜5', guide.micro3to5],
    ['Lv6', guide.micro6]
  ].filter(([, value]) => typeof value === 'string' && value.trim());
  if (!macro && !lanePlan && !levels.length) return '';
  const paragraph = (label, text) => `
    <section class="playstyle-entry">
      <h5>${escapeHtml(label)}</h5>
      <p>${escapeHtml(text)}</p>
    </section>
  `;
  return `
    <article class="guide-card playstyle-guide-card">
      <h4>立ち回り</h4>
      ${macro ? paragraph('マクロ', macro) : ''}
      ${lanePlan || levels.length ? `<section class="playstyle-micro">
        <h5>ミクロ</h5>
        ${lanePlan ? paragraph('レーン戦', lanePlan) : ''}
        ${levels.length ? `<div class="playstyle-guide-levels">${levels.map(([label, text]) => paragraph(label, text)).join('')}</div>` : ''}
      </section>` : ''}
    </article>
  `;
}

function renderGuide(guide) {
  if (!guide) {
    return '<div class="guide-empty"><strong>個別の対策はまだありません</strong></div>';
  }

  const skill = renderSkillGuide(guide.skillOrder);
  const leftColumn = [
    renderSummonerSpellGuide(guide.summonerSpells),
    renderRuneGuide(guide.runes),
    renderBuildGuide(guide.build)
  ].filter(Boolean);
  const playstyle = renderPlaystyleGuide(guide);
  if (!skill && !leftColumn.length && !playstyle) {
    return '<div class="guide-empty"><strong>個別の対策はまだありません</strong></div>';
  }

  return `<div class="guide-sections">
    ${skill ? `<div class="guide-skill-row">${skill}</div>` : ''}
    ${leftColumn.length || playstyle
      ? `<div class="guide-left-column">${leftColumn.join('')}</div><div class="guide-right-column">${playstyle || ''}</div>`
      : ''}
  </div>`;
}

function renderDetail(champion) {
  if (!champion) {
    detail.innerHTML = '<div class="empty-state"><span class="empty-sigil" aria-hidden="true">✳</span><h3>対面を選んでください</h3><p>チャンピオンまたは登録済みの汎用対面を選ぶと、対策が表示されます。</p></div>';
    return;
  }

  const guide = matchups[champion.id];
  const matchupRatings = renderMatchupRatings(guide);

  detail.innerHTML = `
    <div class="detail-header">
      <img class="detail-portrait" src="${escapeHtml(championImage(champion))}" alt="${escapeHtml(champion.name)}" data-image-label="${escapeHtml(champion.name)}">
      <div>
        <div class="detail-heading-row">
          <h3 class="detail-name">${escapeHtml(champion.name)}</h3>
          ${matchupRatings}
        </div>
        <p class="detail-title">${escapeHtml(champion.title)}</p>
      </div>
      ${form ? '<button class="edit-matchup" type="button">この対面を編集</button>' : ''}
    </div>
    <div class="guide-content">
      ${renderGuide(guide)}
      ${guide && guide.updatedAt ? `<p class="updated-line">${formatUpdatedAt(guide)}</p>` : ''}
    </div>
  `;
}

function normalizeProgress(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100 ? number : null;
}

// 0% = 赤(色相0)、50% = 黄(60)、100% = 緑(120)。書き出しHTMLでも使うため色はインラインで指定する
function renderProgressCircle(value, size = 36) {
  const progress = normalizeProgress(value);
  if (progress === null) return '';
  const stroke = Math.max(3, Math.round(size / 9));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const color = `hsl(${Math.round(progress * 1.2)}, 75%, 50%)`;
  const center = size / 2;
  return `<svg class="progress-circle" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="対策進捗 ${progress}%" style="flex:none;color:#e5eee8">
    <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#3a3f47" stroke-width="${stroke}" opacity=".6"/>
    <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(circumference * progress / 100).toFixed(2)} ${circumference.toFixed(2)}" transform="rotate(-90 ${center} ${center})"/>
    <text x="${center}" y="${center}" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-size="${Math.round(size * (progress === 100 ? .28 : .32))}" font-weight="700">${progress}</text>
  </svg>`;
}

function validRatings(guide) {
  if (!guide || typeof guide !== 'object') return [];
  return [
    ['マッチアップ', guide.matchupRating],
    ['レーン', guide.laneRating]
  ].filter(([, value]) => MATCHUP_RATING_OPTIONS.includes(value));
}

// 進捗 → マッチアップ → レーン の順に並べる
function renderMatchupRatings(guide) {
  const ratings = validRatings(guide);
  const circle = guide && typeof guide === 'object' ? renderProgressCircle(guide.progress, 34) : '';
  if (!ratings.length && !circle) return '';
  return `<div class="matchup-ratings">${circle}${ratings.map(([label, value]) => `
    <span><span class="matchup-rating-label">${label}：</span><strong data-rating="${value}">${value}</strong></span>
  `).join('')}</div>`;
}

function renderOptionMeta(guide) {
  const ratings = validRatings(guide);
  const circle = guide && typeof guide === 'object' ? renderProgressCircle(guide.progress, 26) : '';
  if (!ratings.length && !circle) return '';
  const short = { 'マッチアップ': '対面', 'レーン': 'レーン' };
  return `<span class="option-meta">${circle}<span class="option-ratings">${ratings.map(([label, value]) =>
    `<span class="option-rating"><i>${short[label]}</i><b data-rating="${value}">${value}</b></span>`).join('')}</span></span>`;
}

function renderGenericDetail(category) {
  const guide = category.guide;
  const guideContent = guide
    ? `${renderGuide(guide)}<p class="updated-line">${formatUpdatedAt(guide)}</p>`
    : '<div class="guide-empty"><strong>汎用対策がありません</strong></div>';
  const tagLabels = category.usesRiotTags
    ? category.riotTags.map((tag) => RIOT_TAG_LABELS[tag] || tag)
    : category.categoryIds
      .map((id) => categories.find((item) => item.id === id))
      .filter(Boolean)
      .map((item) => item.label);
  const labels = tagLabels
    .map((label) => `<span class="category-tag">${escapeHtml(label)}</span>`)
    .join('');
  detail.innerHTML = `
    <div class="detail-header generic-detail-header">
      <span class="generic-detail-mark" aria-hidden="true">汎</span>
      <div>
        <p class="generic-detail-label">汎用対面</p>
        <h3 class="detail-name">${escapeHtml(category.name)}</h3>
        <div class="category-tags">${labels}</div>
        ${renderMatchupRatings(guide)}
      </div>
      ${form ? '<button class="edit-matchup edit-generic" type="button">この汎用対面を編集</button>' : ''}
    </div>
    <div class="guide-content">${guideContent}</div>
  `;
}

function setSelectedChampion(id, focusDetail) {
  const champion = champions.find((item) => item.id === id);
  if (!champion) return;
  selectedChampionId = id;
  selectedCategoryId = '';
  renderChampionList();
  renderDetail(champion);
  if (focusDetail) detail.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function setSelectedCategory(id) {
  const category = registeredGenericChampions().find((item) => item.id === id);
  if (!category) return;
  selectedChampionId = '';
  selectedCategoryId = id;
  renderChampionList();
  renderGenericDetail(category);
}

function updateEditorMode() {
  if (!form) return;
  const isMatchup = editorMode.value === 'matchup';
  championField.hidden = !isMatchup;
  document.querySelector('#form-champion-tag-field').hidden = !isMatchup;
  categoryField.hidden = isMatchup;
  document.querySelector('#matchup-rating-fields').hidden = !isMatchup;
  championSelect.required = isMatchup;
}

function setFormValues(guide, mode, targetId, selectedGenericTags) {
  const selectedMode = mode || editorMode.value;
  editorMode.value = selectedMode;
  updateEditorMode();
  for (const [key] of FIELDS) {
    const field = form.elements.namedItem(key);
    field.value = guide && typeof guide[key] === 'string' ? guide[key] : '';
  }
  form.elements.namedItem('matchupRating').value =
    guide && MATCHUP_RATING_OPTIONS.includes(guide.matchupRating) ? guide.matchupRating : '';
  form.elements.namedItem('laneRating').value =
    guide && MATCHUP_RATING_OPTIONS.includes(guide.laneRating) ? guide.laneRating : '';
  const progress = guide ? normalizeProgress(guide.progress) : null;
  form.elements.namedItem('progress').value = progress === null ? '' : String(progress);
  const genericTags = selectedMode === 'category'
    ? selectedGenericTags || genericRiotTagsFromGuide(guide, targetId)
    : [];
  for (const input of categoryCheckboxes.querySelectorAll('input[name="genericTag"]')) {
    input.checked = genericTags.includes(input.value);
  }
  updateGenericNamePreview(genericTags);
  setRunePatterns(guide && guide.runes);
  setSummonerSpells(guide && guide.summonerSpells);
  setSkillOrder(guide && Array.isArray(guide.skillOrder) ? guide.skillOrder : null);
  renderBuildEditor(guide ? guide.build : null);
  document.querySelector('#form-updated').value = guide && guide.updatedAt
    ? guide.updatedAt
    : localDateString();
  document.querySelector('#form-patch').value = guide && guide.patch ? guide.patch : patchVersion;
  statusMessage.textContent = '';
  statusMessage.className = 'form-status';
}

function selectedChampion() {
  return champions.find((champion) => champion.id === championSelect.value);
}

function collectGuide() {
  const isMatchup = editorMode.value === 'matchup';
  const champion = isMatchup ? selectedChampion() : null;
  const assignedTags = isMatchup ? [] : selectedGenericTagIds();
  const sameTagsAsEditing = editingGenericTags.length === assignedTags.length
    && editingGenericTags.every((tag) => assignedTags.includes(tag));
  const genericId = isMatchup ? '' : sameTagsAsEditing && editingGenericId
    ? editingGenericId
    : genericRiotTagId(assignedTags);
  const guide = {
    mode: editorMode.value,
    targetId: champion ? champion.id : genericId,
    targetName: champion ? champion.name : genericRiotTagName(assignedTags),
    updatedAt: document.querySelector('#form-updated').value.trim(),
    patch: document.querySelector('#form-patch').value.trim()
  };
  for (const [key] of FIELDS) guide[key] = form.elements.namedItem(key).value.trim();
  guide.matchupRating = form.elements.namedItem('matchupRating').value;
  guide.laneRating = form.elements.namedItem('laneRating').value;
  guide.progress = form.elements.namedItem('progress').value.trim();
  if (!isMatchup) {
    guide.riotTags = normalizeRiotTags(assignedTags);
  }
  guide.runes = collectRunePatterns();
  guide.summonerSpells = collectSummonerSpells();
  guide.skillOrder = collectSkillOrder();
  guide.build = collectBuild();
  return guide;
}

function validateGuide(guide) {
  const errors = [];
  if (guide.mode === 'matchup' && !guide.targetId) errors.push('対面チャンピオンを選択してください。');
  if (guide.mode === 'category' && !guide.riotTags.length) errors.push('汎用対面のRiotタグを1つ以上選択してください。');
  if (!guide.updatedAt || !/^\d{4}-\d{2}-\d{2}$/.test(guide.updatedAt)) errors.push('有効な更新日を入力してください。');
  if (!guide.patch) errors.push('更新時のパッチを入力してください。');
  const buildItems = buildItemIds(guide.build);
  if (!FIELDS.some(([key]) => guide[key]) && !hasAnyRuneSelection(guide.runes) && !guide.skillOrder && !buildItems.length
      && !hasAnySummonerSpellSelection(guide.summonerSpells)
      && !(guide.matchupRating || guide.laneRating || guide.progress !== '')
      ) {
    errors.push('対策情報を1つ以上入力してください。');
  }
  for (const [label, value] of [
    ['マッチアップ', guide.matchupRating],
    ['レーン', guide.laneRating]
  ]) {
    if (value && !MATCHUP_RATING_OPTIONS.includes(value)) errors.push(`${label}評価が正しくありません。`);
  }
  if (guide.progress && (!/^\d{1,3}$/.test(guide.progress) || Number(guide.progress) > 100)) {
    errors.push('対策進捗は0〜100の整数で入力してください。');
  }
  const spellSets = normalizeSummonerSpellSets(guide.summonerSpells).filter((pattern) => pattern.spells.some(Boolean) || pattern.note.trim());
  if (spellSets.some((pattern) => pattern.spells.length !== 2
      || new Set(pattern.spells).size !== 2
      || pattern.spells.some((id) => !summonerSpellById.has(String(id))))) {
    errors.push('サモナースペルは異なる2つを選択してください。');
  }
  const runeSets = normalizeRunePatterns(guide.runes);
  runeSets.forEach((runes, index) => {
    if (runeSets.length === 1 && !hasAnyRuneSelection(runes)
        && !(typeof runes?.note === 'string' && runes.note.trim())) return;
    const primaryIds = Array.isArray(runes?.primaryPerkIds) ? runes.primaryPerkIds : [];
    const secondaryIds = Array.isArray(runes?.secondaryPerkIds) ? runes.secondaryPerkIds : [];
    const shardIds = Array.isArray(runes?.shardIds) ? runes.shardIds : [];
    const primaryStyle = runeStyles.find((style) => style.id === Number(runes?.primaryStyleId));
    const secondaryStyle = runeStyles.find((style) => style.id === Number(runes?.secondaryStyleId));
    const primaryIsComplete = primaryStyle && primaryIds.length === primaryStyle.slots.length
      && primaryIds.every((id, slotIndex) => primaryStyle.slots[slotIndex].runes.some((rune) => rune.id === Number(id)));
    const secondarySlots = secondaryStyle ? secondaryStyle.slots.slice(1) : [];
    const secondaryIsComplete = secondaryStyle && secondaryIds.length === 2
      && secondaryIds.every((id) => secondarySlots.some((slot) => slot.runes.some((rune) => rune.id === Number(id))))
      && new Set(secondaryIds.map((id) =>
        secondarySlots.findIndex((slot) => slot.runes.some((rune) => rune.id === Number(id)))
      )).size === 2;
    if (!primaryIsComplete || !secondaryIsComplete || !primaryStyle || !secondaryStyle
        || primaryStyle.id === secondaryStyle.id || shardIds.length !== 3
        || shardIds.some((id, shardIndex) => !SHARD_ROWS[shardIndex].choices.some((shard) => shard.id === Number(id)))) {
      const label = runeSets.length > 1 ? `ルーンのパターン${index + 1}は` : 'ルーンは';
      errors.push(`${label}メイン4つ、異なる段からサブ2つ、各段のシャード1つを選択してください。`);
    }
  });
  if (guide.skillOrder) {
    if (guide.skillOrder.length !== 18 || guide.skillOrder.some((skill) => !SKILL_KEYS.includes(skill))) {
      errors.push('スキルオーダーはLv1〜Lv18をすべて選択してください。');
    } else {
      const invalidLevel = guide.skillOrder.findIndex((skill, index) =>
        !canAssignSkill(index + 1, skill, guide.skillOrder.slice(0, index))
      );
      if (invalidLevel >= 0) errors.push(`Lv${invalidLevel + 1}のスキルは、そのレベルでの習得上限を超えています。`);
    }
  }
  const build = normalizeBuildSelection(guide.build);
  const hasSelectedBuild = hasBuildItems(build);
  if (hasSelectedBuild && !build.core.length) errors.push('コアアイテムを1つ以上選択してください。');
  if (build.start.length > 6) errors.push('スタートアイテムは6個まで選択できます。');
  if (build.early.length > 6) errors.push('序盤アイテムは6個まで選択できます。');
  if (build.core.length > 6) errors.push('コアは6アイテムまで選択できます。');
  for (let index = 0; index < build.options.length; index += 1) {
    const combined = [...build.core, ...build.options[index].items];
    if (combined.length > 6) errors.push(`コアとオプション${index + 1}の合計は6アイテムまでです。`);
    if (new Set(combined).size !== combined.length) errors.push(`コアとオプション${index + 1}に同じアイテムを重複して登録できません。`);
  }
  return errors;
}

function showValidation(errors) {
  statusMessage.textContent = errors.join(' ');
  statusMessage.className = 'form-status is-error';
  return errors.length === 0;
}

function guideExport(guide) {
  const content = {
    updatedAt: guide.updatedAt,
    patch: guide.patch,
    source: 'manual'
  };
  for (const [key] of FIELDS) {
    if (guide[key]) content[key] = guide[key];
  }
  if (hasAnyRuneSelection(guide.runes)) content.runes = guide.runes;
  if (hasAnySummonerSpellSelection(guide.summonerSpells)) content.summonerSpells = guide.summonerSpells;
  if (guide.skillOrder) content.skillOrder = guide.skillOrder;
  if (MATCHUP_RATING_OPTIONS.includes(guide.matchupRating)) content.matchupRating = guide.matchupRating;
  if (MATCHUP_RATING_OPTIONS.includes(guide.laneRating)) content.laneRating = guide.laneRating;
  if (normalizeProgress(guide.progress) !== null) content.progress = normalizeProgress(guide.progress);
  if (guide.mode === 'category' && guide.riotTags.length) content.riotTags = guide.riotTags;
  if (hasBuildItems(guide.build)) content.build = normalizeBuildSelection(guide.build);
  return {
    [guide.targetId]: content
  };
}

function downloadTextFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function runeAssetsForGuide(guide, addAsset) {
  for (const runes of normalizeRunePatterns(guide.runes).filter(hasAnyRuneSelection)) {
    for (const styleId of [runes.primaryStyleId, runes.secondaryStyleId]) {
      const style = runeStyles.find((item) => item.id === Number(styleId));
      if (style) addAsset(runeImage(style), style.name);
    }
    for (const id of [...(runes.primaryPerkIds || []), ...(runes.secondaryPerkIds || [])]) {
      const rune = runeById.get(String(id));
      if (rune) addAsset(runeImage(rune), rune.name);
    }
    (runes.shardIds || []).forEach((id, index) => {
      const shard = SHARD_ROWS[index]?.choices.find((item) => item.id === Number(id));
      if (shard) addAsset(shardImage(shard), shard.name);
    });
  }
}

function offlineImage(url, label, assets, className) {
  const asset = assets.get(url);
  if (!asset) throw new Error(`${label}の画像データを作成できませんでした。`);
  return `<img class="${className || ''}" src="${escapeHtml(asset.dataUri)}" alt="${escapeHtml(label)}">`;
}

function renderOfflineGuide(guide, assets) {
  const opponent = guide.mode === 'matchup' ? champions.find((item) => item.id === guide.targetId) : null;
  const title = opponent ? opponent.name : guide.targetName;
  const championCard = opponent
    ? offlineImage(championImage(opponent), opponent.name, assets, 'portrait')
    : `<span class="generic-mark" aria-hidden="true">汎</span>`;
  const spellSets = normalizeSummonerSpellSets(guide.summonerSpells).filter((pattern) => pattern.spells.some(Boolean));
  const summonerSpellMarkup = spellSets.length
    ? `<section><h2>サモナースペル</h2><div class="offline-summoner-spell-patterns">
      ${spellSets.map((pattern, patternIndex) => `
        ${patternIndex ? '<div class="offline-summoner-spell-or">OR</div>' : ''}
        <div class="offline-summoner-spell-pattern">
        ${pattern.note ? `<p class="pattern-note">${escapeHtml(pattern.note)}</p>` : ''}
        <div class="icon-list">${pattern.spells.map((id) => {
          const spell = summonerSpellById.get(String(id));
          return spell ? `<figure>${offlineImage(summonerSpellImage(spell), spell.name, assets)}<figcaption>${escapeHtml(spell.name)}</figcaption></figure>` : '';
        }).join('')}</div>
        </div>
      `).join('')}
    </div></section>`
    : '';
  const runeSets = normalizeRunePatterns(guide.runes).filter(hasAnyRuneSelection);
  const runeMarkup = runeSets.length
    ? `<section><h2>ルーン・シャード</h2>
        ${runeSets.map((runes, patternIndex) => `${patternIndex ? '<div class="offline-rune-or">OR</div>' : ''}<div class="rune-pattern">
          ${runeSets.length > 1 ? `<h3>パターン ${patternIndex + 1}</h3>` : ''}
          ${runes.note ? `<p class="pattern-note">${escapeHtml(runes.note)}</p>` : ''}
          <div class="rune-path">${runeChoiceMarkupOffline(runes.primaryStyleId, runes.primaryPerkIds, assets, true)}</div>
          <div class="rune-path">${runeChoiceMarkupOffline(runes.secondaryStyleId, runes.secondaryPerkIds, assets, true)}</div>
          <div class="icon-list">${(runes.shardIds || []).map((id, index) => {
            const shard = SHARD_ROWS[index]?.choices.find((item) => item.id === Number(id));
            return shard ? `<figure>${offlineImage(shardImage(shard), shard.name, assets)}<figcaption>${escapeHtml(shard.name)}</figcaption></figure>` : '';
          }).join('')}</div>
        </div>`).join('')}
      </section>`
    : '';
  const skillMarkup = guide.skillOrder
    ? `<section class="skill-order-card"><h2>スキルオーダー</h2><div class="skill-order-scroll"><table class="skill-order-table"><tbody>
      ${SKILL_KEYS.map((key, skillIndex) => `<tr>
        <th class="skill-order-icon" scope="row">${offlineImage(skillImage(fioraSpells[skillIndex]), key, assets)}</th>
        ${Array.from({ length: 18 }, (_, index) => {
          const selected = guide.skillOrder[index] === key;
          return `<td><span class="skill-order-cell${selected ? ' is-selected' : ''}">${selected ? index + 1 : ''}</span></td>`;
        }).join('')}
      </tr>`).join('')}
    </tbody></table></div></section>`
    : '';
  const buildSelection = normalizeBuildSelection(guide.build);
  const offlineBuildGroup = (label, ids, note) => ids.length || note
    ? `<div class="build-group"><h3>${escapeHtml(label)}</h3>${note ? `<p>${escapeHtml(note)}</p>` : ''}
      <div class="icon-list">${ids.map((id) => {
      const item = itemById.get(String(id));
      return item ? `<figure>${offlineImage(itemImage(item), item.name, assets)}<figcaption>${escapeHtml(item.name)}</figcaption></figure>` : '';
    }).join('')}</div></div>`
    : '';
  const buildStart = offlineBuildGroup('スタートアイテム', buildSelection.start);
  const buildEarly = offlineBuildGroup('序盤アイテム', buildSelection.early);
  const buildOptions = buildSelection.options
    .map((option, index) => offlineBuildGroup(`オプション${index + 1}`, option.items, option.note.trim())).join('');
  const buildMarkup = hasBuildItems(buildSelection)
    ? `<section><h2>ビルド</h2>${buildStart}${buildEarly}${offlineBuildGroup('コアアイテム · 必須', buildSelection.core)}${buildOptions}</section>`
    : '';
  const playstyleMarkup = renderPlaystyleGuide(guide);
  const updatedAt = `更新 ${escapeHtml(guide.updatedAt)} · Patch ${escapeHtml(guide.patch)}`;
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} 対策 · Fiora Counter Guide</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;background:#111714;color:#e5eee8;font:15px/1.6 "Segoe UI","Yu Gothic UI",Meiryo,sans-serif}
main{max-width:1100px;margin:auto}header{display:flex;align-items:center;gap:14px;padding-bottom:18px;border-bottom:1px solid #2a3730}
h1{margin:0;font-size:24px}small{color:#8d9c93}section{margin-top:20px;padding:14px;border:1px solid #2a3730;background:#171f1b}
.portrait,.generic-mark{width:64px;height:64px;flex:0 0 64px;border:1px solid #526448;object-fit:cover}.generic-mark{display:grid;place-items:center;color:#c9ee87;font-size:24px}
.header-copy{min-width:0}.header-copy p{margin:2px 0 0;color:#8d9c93;font-size:11px}.header-copy .brand-label{margin:0 0 2px;font:9px/1.4 monospace;letter-spacing:.08em}
.matchup-ratings{display:flex;flex-wrap:wrap;gap:5px 12px;color:#c1ccc4;font-size:10px}.header-copy .matchup-ratings{margin-top:4px}.matchup-rating-label{color:#8d9c93}.matchup-ratings strong{color:#d1ddd4;font-weight:600}
.guide-layout{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:stretch;gap:10px;margin-top:14px}
.guide-layout>.skill-order-card{grid-column:1/-1;margin-top:0}.guide-left-column,.guide-right-column{min-width:0;display:flex;flex-direction:column;gap:10px}.guide-left-column>:last-child,.guide-right-column>:last-child{flex-grow:1}.guide-layout section{margin-top:0}
h2{margin:0 0 12px;color:#c9ee87;font-size:16px}p{white-space:pre-wrap;margin:0}
.build-group{margin-top:14px}.build-group h3{margin:0 0 7px;color:#aab8ad;font-size:13px;font-weight:500}
.build-group+.build-group{padding-top:10px;border-top:1px solid #2a3730}
.rune-pattern h3{margin:0;color:#aab8ad;font-size:13px;font-weight:500}.pattern-note{margin:6px 0;color:#c1ccc4;font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere}.offline-rune-or{text-align:center;margin:10px 0;color:#c9ee87;font-weight:700}
.playstyle-guide-card>.playstyle-entry,.playstyle-guide-card>.playstyle-micro{margin:12px 0 0;padding:0 0 0 12px;border:0;border-left:1px solid #2a3730;background:none}
.playstyle-micro>.playstyle-entry{margin:8px 0 0 10px;padding:0 0 0 10px;border:0;border-left:1px solid #2a3730;background:none}
.playstyle-entry h5,.playstyle-micro h5{margin:0 0 5px;color:#c9ee87;font-size:12px;font-weight:500}
.playstyle-entry p{white-space:pre-wrap;margin:0}.playstyle-guide-levels .playstyle-entry{margin:8px 0 0 10px;padding:0 0 0 10px;border:0;border-left:1px solid #2a3730;background:none}
.playstyle-guide-card{margin:0;padding:18px;border:1px solid #2a3730;background:#171f1b}
.playstyle-guide-card>h4{margin:0 0 12px;color:#c9ee87;font-size:16px}
.portrait{width:64px;height:64px;object-fit:cover}.icon-list,.rune-path{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:10px;margin:10px 0}
.offline-summoner-spell-patterns{display:flex;align-items:center;gap:8px}.offline-summoner-spell-pattern{min-width:0;flex:1}.offline-summoner-spell-patterns .icon-list{display:flex;gap:4px;margin:0}.offline-summoner-spell-patterns figure{min-width:0;flex:1;gap:4px;padding:2px;border:0}.offline-summoner-spell-patterns figure img{width:28px;height:28px;flex:0 0 28px}.offline-summoner-spell-patterns figcaption{font-size:8px;overflow-wrap:anywhere}.offline-summoner-spell-or{flex:0 0 auto;color:#c9ee87;font-weight:700}
figure{display:flex;align-items:center;gap:8px;margin:0;padding:7px;border:1px solid #2a3730}
figure img,.guide-icon{width:40px;height:40px;object-fit:cover}figcaption{font-size:12px}
.skill-order-scroll{overflow-x:auto}.skill-order-table{width:100%;min-width:620px;border-collapse:separate;border-spacing:2px;table-layout:fixed}
.skill-order-icon{width:24px;padding:0}.skill-order-icon img{width:20px;height:20px;object-fit:cover}
.skill-order-table td{height:20px;padding:0;background:#131820;border:1px solid #252b34}
.skill-order-cell{display:grid;height:100%;place-items:center;color:#e5eee8;font-size:10px}
.skill-order-cell.is-selected{background:#1769ed;color:white;font-weight:700}
.updated{margin-left:auto;color:#8d9c93;font-size:10px;white-space:nowrap}@media(max-width:700px){body{padding:14px}.guide-layout{grid-template-columns:1fr}.guide-layout>.skill-order-card{grid-column:auto}.updated{white-space:normal}}
</style></head><body><main>
<header>${championCard}<div class="header-copy"><h1>${escapeHtml(title)}</h1>
  ${opponent ? `<p>${escapeHtml(opponent.title)}</p>` : '<p class="brand-label">汎用対面 · FIORA COUNTER GUIDE</p>'}
  ${renderMatchupRatings(guide)}</div><small class="updated">${updatedAt}</small></header>
<div class="guide-layout">${skillMarkup}
  <div class="guide-left-column">${summonerSpellMarkup}${runeMarkup}${buildMarkup}</div>
  <div class="guide-right-column">${playstyleMarkup}</div>
</div>
</main></body></html>`;
}

function runeChoiceMarkupOffline(styleId, runeIds, assets, includeStyle) {
  const style = runeStyles.find((item) => item.id === Number(styleId));
  const styleIcon = style ? `<figure>${offlineImage(runeImage(style), style.name, assets)}<figcaption>${escapeHtml(style.name)}</figcaption></figure>` : '';
  const runes = (runeIds || []).map((id) => {
    const rune = runeById.get(String(id));
    return rune ? `<figure>${offlineImage(runeImage(rune), rune.name, assets)}<figcaption>${escapeHtml(rune.name)}</figcaption></figure>` : '';
  }).join('');
  return `${includeStyle ? styleIcon : ''}${runes}`;
}

async function imageAsDataUri(url, label) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(`${label}の画像取得に失敗しました: ${error.message}`);
  }
  if (!response.ok) throw new Error(`${label}の画像取得に失敗しました (HTTP ${response.status})`);
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error(`${label}の取得データが画像ではありません。`);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`${label}の画像をBase64に変換できませんでした。`));
    reader.readAsDataURL(blob);
  });
}

async function downloadOfflineHtml() {
  const guide = collectGuide();
  if (!showValidation(validateGuide(guide))) return;
  if (!referenceDataLoaded || fioraSpells.length !== 4) {
    showValidation(['Data Dragonのルーン・アイテム・スキル情報を読み込めません。再読み込みして確認してください。']);
    return;
  }
  if (location.protocol === 'file:') {
    showValidation(['画像入りHTMLの書き出しにはローカルHTTPサーバーから編集画面を開いてください。']);
    return;
  }
  statusMessage.textContent = 'ローカルの画像からオフラインHTMLを作成しています…';
  statusMessage.className = 'form-status';
  try {
    const targetChampion = guide.mode === 'matchup'
      ? champions.find((item) => item.id === guide.targetId)
      : null;
    const requests = new Map();
    const addAsset = (url, label) => {
      if (url && !requests.has(url)) requests.set(url, label);
    };
    if (guide.mode === 'matchup' && !targetChampion) throw new Error('チャンピオン画像情報が見つかりません。');
    if (targetChampion) addAsset(championImage(targetChampion), targetChampion.name);
    fioraSpells.forEach((spell, index) => addAsset(skillImage(spell), `Fiora ${SKILL_KEYS[index]}`));
    normalizeSummonerSpellSets(guide.summonerSpells).flatMap((pattern) => pattern.spells).forEach((id) => {
      const spell = summonerSpellById.get(String(id));
      if (!spell) throw new Error(`サモナースペル ${id} の画像情報がありません。`);
      addAsset(summonerSpellImage(spell), spell.name);
    });
    runeAssetsForGuide(guide, addAsset);
    buildItemIds(guide.build).forEach((id) => {
      const item = itemById.get(String(id));
      if (!item) throw new Error(`アイテム ${id} の画像情報がありません。`);
      addAsset(itemImage(item), item.name);
    });
    const assets = new Map();
    await Promise.all(Array.from(requests.entries()).map(async ([url, label]) => {
      assets.set(url, { dataUri: await imageAsDataUri(url, label) });
    }));
    downloadTextFile(
      `${guide.mode === 'matchup' ? 'matchup' : 'category'}-${guide.targetId.toLowerCase()}-offline.html`,
      renderOfflineGuide(guide, assets),
      'text/html;charset=utf-8'
    );
    statusMessage.textContent = '画像をBase64で埋め込んだHTMLを書き出しました。ファイル単体でオフライン表示できます。';
    statusMessage.className = 'form-status is-success';
  } catch (error) {
    showValidation([`画像入りHTMLを書き出せませんでした: ${error.message}`]);
  }
}

function previewGuide() {
  const guide = collectGuide();
  if (!showValidation(validateGuide(guide))) return;
  previewJson.textContent = JSON.stringify(guideExport(guide), null, 2);
  previewJson.hidden = false;
  previewContent.innerHTML = renderGuide(guide);
  editorPreview.hidden = false;
  statusMessage.textContent = '入力内容を確認しました。プレビューを表示しています。';
  statusMessage.className = 'form-status is-success';
}

function downloadGuide() {
  const guide = collectGuide();
  if (!showValidation(validateGuide(guide))) return;
  const json = JSON.stringify(guideExport(guide), null, 2);
  downloadTextFile(
    `${guide.targetId}.json`,
    `${json}\n`,
    'application/json'
  );
  previewJson.textContent = json;
  previewJson.hidden = false;
  previewContent.innerHTML = renderGuide(guide);
  editorPreview.hidden = false;
  statusMessage.textContent = 'JSONを書き出しました。data/matchups.json に内容を反映してPRを作成してください。';
  statusMessage.className = 'form-status is-success';
}

function editMatchup() {
  if (!selectedChampionId) return;
  editingGenericId = '';
  editingGenericTags = [];
  userHasEditedForm = true;
  editorMode.value = 'matchup';
  renderFormChampionOptions(selectedChampionId);
  championSelect.value = selectedChampionId;
  setFormValues(matchups[selectedChampionId], 'matchup');
  document.querySelector('#editor-heading').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function editGeneric() {
  const profile = registeredGenericChampions().find((item) => item.id === selectedCategoryId);
  if (!profile) return;
  editingGenericId = profile.id;
  editingGenericTags = [...profile.riotTags];
  userHasEditedForm = true;
  editorMode.value = 'category';
  championSelect.value = '';
  setFormValues(profile.guide, 'category', profile.id, profile.riotTags);
  document.querySelector('#editor-heading').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function loadFileReferenceData() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${DATA_DRAGON_ROOT}/reference-data.js`;
    script.onload = () => {
      if (!window.FIORA_REFERENCE_DATA) {
        reject(new Error('Web用Data Dragonデータの形式が正しくありません。'));
      } else {
        resolve(window.FIORA_REFERENCE_DATA);
      }
    };
    script.onerror = () => reject(new Error('Web用Data Dragonデータを読み込めません。'));
    document.head.appendChild(script);
  });
}

async function loadChampions() {
  try {
    let payload;
    if (USE_FILE_REFERENCE_DATA) {
      const reference = await loadFileReferenceData();
      patchVersion = reference.version;
      payload = reference.champions;
    } else {
      const versionsResponse = await fetch(`${DATA_DRAGON_ROOT}/api/versions.json`);
      if (!versionsResponse.ok) throw new Error(`バージョン取得に失敗しました (${versionsResponse.status})`);
      const versions = await versionsResponse.json();
      patchVersion = versions[0];
      if (!patchVersion) throw new Error('Data Dragonのパッチ情報が空です。');
      const championResponse = await fetch(`${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/data/ja_JP/champion.json`);
      if (!championResponse.ok) throw new Error(`チャンピオン一覧の取得に失敗しました (${championResponse.status})`);
      payload = await championResponse.json();
    }
    if (!patchVersion) throw new Error('Data Dragonのパッチ情報が空です。');
    champions = Object.values(payload.data).sort((a, b) => a.name.localeCompare(b.name, 'ja')).map((item) => ({
      id: item.id,
      name: item.name,
      title: item.title,
      tags: item.tags,
      image: item.image.full
    }));

    renderChampionTagOptions();
    updateChampionCount();
    if (championSelect) {
      renderFormChampionOptions();
      championSelect.disabled = false;
      document.querySelector('#form-patch').placeholder = `例: ${patchVersion}`;
      document.querySelector('#form-patch').value = patchVersion;
    }
    championList.innerHTML = '';
    renderChampionList();
    if (form || (guideDataLoaded && hasStructuredGuideData())) {
      loadReferenceData().catch(reportReferenceDataError);
    }
  } catch (error) {
    championCount.textContent = 'DATA UNAVAILABLE';
    championList.innerHTML = '<p class="no-results">チャンピオン一覧を読み込めません。</p>';
    loadError.hidden = false;
    loadError.textContent = window.FIORA_DATA_DRAGON_ROOT
      ? `Data Dragon: ${error.message}。ローカルデータを更新し、アプリを再起動してください。`
      : `Data Dragon: ${error.message}。Web用ローカルデータを確認して再読み込みしてください。`;
    if (championSelect) championSelect.innerHTML = '<option value="">読み込みに失敗しました</option>';
  }
}

function hasStructuredGuideData() {
  const guides = Object.values(matchups);
  return guides.some((guide) => guide && (
    (guide.runes && typeof guide.runes === 'object')
    || Array.isArray(guide.summonerSpells)
    || Array.isArray(guide.skillOrder)
    || Array.isArray(guide.build)
    || (guide.build && typeof guide.build === 'object')
  ));
}

function loadReferenceData() {
  if (referenceDataLoaded) return Promise.resolve();
  if (!referenceDataPromise) {
    referenceDataPromise = loadReferenceDataInternal().catch((error) => {
      referenceDataPromise = null;
      throw error;
    });
  }
  return referenceDataPromise;
}

async function loadReferenceDataInternal() {
  let runesPayload, itemsPayload, fioraPayload, summonerSpellsPayload;
  if (USE_FILE_REFERENCE_DATA) {
    ({ runes: runesPayload, items: itemsPayload, fiora: fioraPayload,
      summonerSpells: summonerSpellsPayload } = window.FIORA_REFERENCE_DATA);
  } else {
    const base = `${DATA_DRAGON_ROOT}/cdn/${encodeURIComponent(patchVersion)}/data/ja_JP`;
    const responses = await Promise.all([
      fetch(`${base}/runesReforged.json`),
      fetch(`${base}/item.json`),
      fetch(`${base}/champion/${encodeURIComponent(FIORA_ID)}.json`),
      fetch(`${base}/summoner.json`)
    ]);
    for (const [index, label] of ['ルーン', 'アイテム', 'Fioraのスキル', 'サモナースペル'].entries()) {
      if (!responses[index].ok) throw new Error(`${label}データの取得に失敗しました (HTTP ${responses[index].status})`);
    }
    [runesPayload, itemsPayload, fioraPayload, summonerSpellsPayload] = await Promise.all(
      responses.map((response) => response.json())
    );
  }
  if (!Array.isArray(runesPayload) || !itemsPayload.data || !fioraPayload.data?.[FIORA_ID]
      || !summonerSpellsPayload.data) {
    throw new Error('Data Dragonのルーン・アイテム・スキルJSONの形式が正しくありません。');
  }
  runeStyles = runesPayload;
  runeById = new Map();
  for (const style of runeStyles) {
    style.slots.forEach((slot, slotIndex) => slot.runes.forEach((rune) => {
      runeById.set(String(rune.id), { ...rune, styleId: style.id, slotIndex });
    }));
  }
  summonerSpells = Object.values(summonerSpellsPayload.data)
    .filter((spell) => Array.isArray(spell.modes) && spell.modes.includes('CLASSIC') && spell.image?.full)
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  summonerSpellById = new Map(summonerSpells.map((spell) => [String(spell.key), spell]));
  const seenItemNames = new Set();
  items = Object.entries(itemsPayload.data)
    // Exclude the high-ID alternate-mode copies Data Dragon also marks as map 11.
    .filter(([id, item]) => Number(id) < 10000
      && item.maps?.['11'] === true && item.gold?.purchasable === true && item.image?.full)
    .map(([id, item]) => ({ ...item, id }))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .filter((item) => {
      if (seenItemNames.has(item.name)) return false;
      seenItemNames.add(item.name);
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  itemById = new Map(items.map((item) => [item.id, item]));
  fioraChampion = champions.find((item) => item.id === FIORA_ID);
  const fioraDetails = fioraPayload.data[FIORA_ID];
  if (!fioraChampion || !Array.isArray(fioraDetails.spells) || fioraDetails.spells.length !== 4) {
    throw new Error('Fioraのチャンピオンまたはスキル画像情報が見つかりません。');
  }
  fioraSpells = fioraDetails.spells;
  referenceDataLoaded = true;
  if (form) {
    renderItemTagOptions();
    renderRunePatternPicker();
    renderRuneEditor(collectRuneSelection());
    renderSummonerSpellEditor();
    setSkillOrder(skillOrderValues);
    renderBuildEditor(selectedBuild);
    if (!userHasEditedForm) maybeInitializeEditor();
  }
  const selected = champions.find((champion) => champion.id === selectedChampionId);
  if (selected) renderDetail(selected);
  const selectedGeneric = registeredGenericChampions().find((profile) => profile.id === selectedCategoryId);
  if (selectedGeneric) renderGenericDetail(selectedGeneric);
}

function reportReferenceDataError(error) {
  loadError.hidden = false;
  const existing = loadError.textContent;
  loadError.textContent = `${existing ? `${existing} ` : ''}Data Dragonのルーン・アイテム・Fioraスキル・サモナースペル情報を読み込めません: ${error.message}`;
}

function maybeInitializeEditor() {
  if (!form || editorInitialized || userHasEditedForm || !guideDataLoaded || !referenceDataLoaded || !champions.length) return;
  const genericId = genericRiotTagId(selectedGenericTagIds());
  const currentGuide = editorMode.value === 'matchup'
    ? matchups[championSelect.value]
    : matchups[genericId];
  setFormValues(currentGuide, editorMode.value);
  editorInitialized = true;
}

async function loadGuideData() {
  let categoryData;
  let matchupData;
  try {
    const [categoriesResponse, matchupsResponse] = await Promise.all([
      fetch('./data/categories.json', { cache: 'no-store' }),
      fetch('./data/matchups.json', { cache: 'no-store' })
    ]);
    for (const [name, response] of [
      ['categories.json', categoriesResponse],
      ['matchups.json', matchupsResponse]
    ]) {
      if (!response.ok) throw new Error(`${name} の読み込みに失敗しました (${response.status})`);
    }
    [categoryData, matchupData] = await Promise.all([
      categoriesResponse.json(),
      matchupsResponse.json()
    ]);
  } catch (error) {
    // file:// で開いた場合はfetchが使えないため、同梱のdata/guide-data.jsを使う
    const embedded = window.FIORA_GUIDE_DATA;
    if (!embedded) throw error;
    categoryData = embedded.categories;
    matchupData = embedded.matchups;
  }
  if (!categoryData || !Array.isArray(categoryData.categories) || !matchupData || Array.isArray(matchupData)) {
    throw new Error('ガイドデータのJSON形式が正しくありません。');
  }
  categories = categoryData.categories;
  matchups = matchupData;
  updateChampionCount();
  renderChampionList();
  guideDataLoaded = true;
  if (!form && champions.length && hasStructuredGuideData()) {
    loadReferenceData().catch(reportReferenceDataError);
  }
  maybeInitializeEditor();
  const selected = champions.find((champion) => champion.id === selectedChampionId);
  if (selected) renderDetail(selected);
  const selectedGeneric = registeredGenericChampions().find((profile) => profile.id === selectedCategoryId);
  if (selectedGeneric) renderGenericDetail(selectedGeneric);
}

function reportGuideLoadError(error) {
  loadError.hidden = false;
  const existing = loadError.textContent;
  loadError.textContent = `${existing ? `${existing} ` : ''}ガイドデータ: ${error.message}。ローカルサーバーから開いてください。`;
  if (categoryCheckboxes) categoryCheckboxes.innerHTML = '<span class="category-loading">Riotタグを読み込めません。</span>';
}

searchInput.addEventListener('input', renderChampionList);
championSort.addEventListener('change', renderChampionList);
championTagFilter.addEventListener('change', renderChampionList);
championProgressFilter.addEventListener('change', renderChampionList);
hideGenericButton.addEventListener('click', () => {
  const hidden = hideGenericButton.getAttribute('aria-pressed') === 'true';
  hideGenericButton.setAttribute('aria-pressed', String(!hidden));
  renderChampionList();
});
championList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-champion-id]');
  if (button) {
    pauseFollow();
    setSelectedChampion(button.dataset.championId, false);
    return;
  }
  const categoryButton = event.target.closest('[data-category-id]');
  if (categoryButton) {
    pauseFollow();
    setSelectedCategory(categoryButton.dataset.categoryId);
  }
});
championList.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    const button = event.target.closest('[data-champion-id]');
    const categoryButton = event.target.closest('[data-category-id]');
    if (button) {
      pauseFollow();
      setSelectedChampion(button.dataset.championId, false);
    } else if (categoryButton) {
      pauseFollow();
      setSelectedCategory(categoryButton.dataset.categoryId);
    }
  }
});

// 統合サーバーは同一オリジンの /state、従来の個別ヘルパーは :8001 で公開する
const HELPER_URLS = ['./state', 'http://127.0.0.1:8001/state'];
let helperUrlIndex = 0;
const followBar = document.querySelector('#follow-bar');
let followPaused = false;
let followKey = '';
let followState = null;
let lastEnemyFilterKey = '';

function pauseFollow() {
  if (!followState) return;
  followPaused = true;
  renderFollowBar();
}

function resumeFollow() {
  followPaused = false;
  followKey = '';
  applyFollowState();
}

function renderFollowBar() {
  if (!followBar) return;
  if (!followState) {
    followBar.hidden = true;
    return;
  }
  followBar.hidden = false;
  const enemies = followState.enemies || [];
  let status;
  if (!followState.connected) status = 'クライアント待機中';
  else if (!enemies.length) status = '相手のピック待ち';
  else status = followPaused ? '追従を一時停止中' : '追従中';
  const tabs = enemies.map((enemy) => {
    const champion = champions.find((item) => item.id === enemy.id);
    const name = champion ? champion.name : enemy.id;
    const image = champion ? `<img src="${escapeHtml(championImage(champion))}" alt="" data-image-label="${escapeHtml(name)}">` : '';
    const selected = enemy.id === selectedChampionId;
    return `<button class="follow-tab" type="button" aria-pressed="${selected}" data-follow-id="${escapeHtml(enemy.id)}">${image}<span>${escapeHtml(name)}</span>${enemy.id === followState.suggested ? '<small>TOP?</small>' : ''}</button>`;
  }).join('');
  followBar.innerHTML = `
    <span class="follow-status">LIVE · ${status}</span>
    <div class="follow-tabs">${tabs}</div>
    ${followPaused ? '<button class="follow-resume" type="button">追従に戻す</button>' : ''}
  `;
}

function applyFollowState() {
  const enemies = followState && Array.isArray(followState.enemies) ? followState.enemies : [];
  const enemyFilterKey = enemies.map((enemy) => enemy.id).join(',');
  if (enemyFilterKey !== lastEnemyFilterKey) {
    lastEnemyFilterKey = enemyFilterKey;
    renderChampionList();
  }
  if (!followState || !champions.length) {
    followKey = '';
    renderFollowBar();
    return;
  }
  const key = `${enemies.map((enemy) => enemy.id).join(',')}|${followState.suggested || ''}`;
  if (!enemies.length) {
    followKey = '';
  } else if (!followPaused && key !== followKey) {
    followKey = key;
    const target = followState.suggested || enemies[0].id;
    if (target !== selectedChampionId) setSelectedChampion(target, false);
  }
  renderFollowBar();
}

async function pollHelper() {
  let delay = 1000;
  try {
    let response = null;
    for (let i = 0; i < HELPER_URLS.length; i += 1) {
      const url = HELPER_URLS[(helperUrlIndex + i) % HELPER_URLS.length];
      try {
        const candidate = await fetch(url, { cache: 'no-store' });
        if (candidate.ok) {
          helperUrlIndex = (helperUrlIndex + i) % HELPER_URLS.length;
          response = candidate;
          break;
        }
      } catch (error) {
        // 次の候補を試す
      }
    }
    if (!response) throw new Error('helper unavailable');
    followState = await response.json();
  } catch (error) {
    followState = null;
    followKey = '';
    delay = 3000;
  }
  applyFollowState();
  renderFollowBar();
  setTimeout(pollHelper, delay);
}

if (followBar) {
  followBar.addEventListener('click', (event) => {
    if (event.target.closest('.follow-resume')) {
      resumeFollow();
      return;
    }
    const tab = event.target.closest('[data-follow-id]');
    if (!tab) return;
    pauseFollow();
    setSelectedChampion(tab.dataset.followId, false);
    renderFollowBar();
  });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) pollHelper();
}
if (form) {
  form.addEventListener('input', () => {
    userHasEditedForm = true;
  });
  form.addEventListener('change', () => {
    userHasEditedForm = true;
  });
  document.querySelector('#rune-pattern-picker').addEventListener('click', (event) => {
    const add = event.target.closest('[data-add-rune-pattern]');
    const remove = event.target.closest('[data-remove-rune-pattern]');
    const pattern = event.target.closest('[data-rune-pattern]');
    if (!add && !remove && !pattern) return;
    runePatterns[activeRunePatternIndex] = collectRuneSelection();
    if (add) {
      runePatterns.push(null);
      activeRunePatternIndex = runePatterns.length - 1;
      userHasEditedForm = true;
    } else if (remove) {
      runePatterns.splice(activeRunePatternIndex, 1);
      activeRunePatternIndex = Math.min(activeRunePatternIndex, runePatterns.length - 1);
      userHasEditedForm = true;
    } else {
      activeRunePatternIndex = Number(pattern.dataset.runePattern);
    }
    renderRunePatternPicker();
    renderRuneEditor(runePatterns[activeRunePatternIndex]);
  });
  document.querySelector('#primary-style-picker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-style-path="primary"]');
    if (!button || button.disabled) return;
    primaryStyleId = button.dataset.styleId;
    primaryPerkIds = Array(4).fill('');
    userHasEditedForm = true;
    renderStylePickers();
    renderPrimaryRuneSlots();
    renderRuneDescription(null);
  });
  document.querySelector('#secondary-style-picker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-style-path="secondary"]');
    if (!button || button.disabled) return;
    secondaryStyleId = button.dataset.styleId;
    secondaryTierPerkIds = Array(3).fill('');
    pendingSecondaryPerkIds = [];
    userHasEditedForm = true;
    renderStylePickers();
    renderSecondaryRuneSlots();
    renderRuneDescription(null);
  });
  for (const containerId of ['primary-rune-slots', 'secondary-rune-slots']) {
    const container = document.querySelector(`#${containerId}`);
    const showDescription = (event) => {
      const button = event.target.closest('[data-rune-id]');
      if (button) renderRuneDescription(runeById.get(button.dataset.runeId));
    };
    container.addEventListener('pointerover', showDescription);
    container.addEventListener('focusin', showDescription);
    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-rune-id]');
      if (!button || button.disabled) return;
      const slotIndex = Number(button.dataset.runeSlot);
      const runeId = button.dataset.runeId;
      if (button.dataset.runePath === 'primary') {
        primaryPerkIds[slotIndex] = primaryPerkIds[slotIndex] === runeId ? '' : runeId;
        renderPrimaryRuneSlots();
      } else {
        const selectedCount = secondaryTierPerkIds.filter(Boolean).length;
        if (!secondaryTierPerkIds[slotIndex] && selectedCount >= 2) {
          statusMessage.textContent = 'サブルーンは異なる2段から選択してください。';
          statusMessage.className = 'form-status is-error';
          return;
        }
        secondaryTierPerkIds[slotIndex] = secondaryTierPerkIds[slotIndex] === runeId ? '' : runeId;
        renderSecondaryRuneSlots();
      }
      userHasEditedForm = true;
      renderRuneDescription(runeById.get(runeId));
    });
  }
  document.querySelector('#shard-slots').addEventListener('click', (event) => {
    const button = event.target.closest('[data-shard-id]');
    if (!button) return;
    selectedShardIds[Number(button.dataset.shardSlot)] = button.dataset.shardId;
    userHasEditedForm = true;
    renderShardEditor();
  });
  summonerSpellPicker.addEventListener('click', (event) => {
    const addPatternButton = event.target.closest('[data-add-summoner-pattern]');
    if (addPatternButton) {
      selectedSummonerSpellSets.push({ spells: Array(2).fill(''), note: '' });
      userHasEditedForm = true;
      renderSummonerSpellEditor();
      return;
    }
    const removePatternButton = event.target.closest('[data-remove-summoner-pattern]');
    if (removePatternButton) {
      selectedSummonerSpellSets.splice(Number(removePatternButton.dataset.removeSummonerPattern), 1);
      userHasEditedForm = true;
      renderSummonerSpellEditor();
      return;
    }
    const button = event.target.closest('[data-summoner-spell-id]');
    if (!button) return;
    const id = button.dataset.summonerSpellId;
    const pattern = selectedSummonerSpellSets[Number(button.dataset.summonerSpellPattern)];
    if (!pattern) return;
    const spellSet = pattern.spells;
    const selectedIndex = spellSet.indexOf(id);
    if (selectedIndex >= 0) spellSet[selectedIndex] = '';
    else {
      const emptyIndex = spellSet.indexOf('');
      if (emptyIndex < 0) {
        statusMessage.textContent = '各パターンにサモナースペルは2つまで選択できます。';
        statusMessage.className = 'form-status is-error';
        return;
      }
      spellSet[emptyIndex] = id;
    }
    userHasEditedForm = true;
    renderSummonerSpellEditor();
  });
  summonerSpellPicker.addEventListener('input', (event) => {
    const input = event.target.closest('[data-summoner-spell-note]');
    if (!input) return;
    selectedSummonerSpellSets[Number(input.dataset.summonerSpellNote)].note = input.value;
    userHasEditedForm = true;
  });
  document.querySelector('#item-category-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-item-category]');
    if (!button) return;
    itemCategoryFilter = button.dataset.itemCategory;
    renderItemFilters();
    renderItemGallery();
  });
  document.querySelector('#build-group-picker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-build-group]');
    if (!button) return;
    activeBuildGroup = button.dataset.buildGroup;
    renderBuildGroupPicker();
    renderBuildOptionNote();
    renderSelectedBuild();
    renderItemGallery();
  });
  document.querySelector('#build-option-note').addEventListener('input', (event) => {
    if (!activeBuildGroup.startsWith('option')) return;
    const optionIndex = Number(activeBuildGroup.replace('option', '')) - 1;
    selectedBuild.options[optionIndex].note = event.target.value;
    userHasEditedForm = true;
  });
  document.querySelector('#item-search').addEventListener('input', renderItemGallery);
  document.querySelector('#item-tag-filter').addEventListener('click', (event) => {
    const button = event.target.closest('[data-item-tag], [data-clear-item-tags]');
    if (!button) return;
    if (button.hasAttribute('data-clear-item-tags')) selectedItemTags.clear();
    else {
      const tag = button.dataset.itemTag;
      if (selectedItemTags.has(tag)) selectedItemTags.delete(tag);
      else selectedItemTags.add(tag);
    }
    document.querySelectorAll('#item-tag-filter [data-item-tag]').forEach((tagButton) => {
      const selected = selectedItemTags.has(tagButton.dataset.itemTag);
      tagButton.classList.toggle('is-selected', selected);
      tagButton.setAttribute('aria-pressed', String(selected));
    });
    renderItemGallery();
  });
  document.querySelector('#item-sort').addEventListener('change', renderItemGallery);
  for (const [containerId, selector, idField] of [
    ['item-gallery', '[data-item-id]', 'itemId'],
    ['build-selected', '[data-remove-item-id]', 'removeItemId']
  ]) {
    const container = document.querySelector(`#${containerId}`);
    const showDescription = (event) => {
      const button = event.target.closest(selector);
      if (button) renderItemDescription(itemById.get(button.dataset[idField]));
    };
    container.addEventListener('pointerover', showDescription);
    container.addEventListener('focusin', showDescription);
  }
  document.querySelector('#item-gallery').addEventListener('click', (event) => {
    const button = event.target.closest('[data-item-id]');
    if (!button) return;
    const itemId = button.dataset.itemId;
    renderItemDescription(itemById.get(itemId));
    const activeItems = buildGroupItems(activeBuildGroup);
    if (activeItems.includes(itemId)) {
      activeItems.splice(activeItems.indexOf(itemId), 1);
    } else if (activeBuildGroup === 'start' || activeBuildGroup === 'early') {
      if (activeItems.length >= 6) {
        statusMessage.textContent = `${buildGroupLabel(activeBuildGroup)}は6アイテムまで選択できます。`;
        statusMessage.className = 'form-status is-error';
        return;
      }
      activeItems.push(itemId);
    } else if (activeBuildGroup === 'core') {
      if (selectedBuild.core.length >= 6) {
        statusMessage.textContent = 'コアは6アイテムまで選択できます。';
        statusMessage.className = 'form-status is-error';
        return;
      }
      if (selectedBuild.options.some((option) => option.items.includes(itemId))) {
        statusMessage.textContent = 'オプションに登録済みのアイテムはコアに重複して追加できません。';
        statusMessage.className = 'form-status is-error';
        return;
      }
      const overflowingOption = selectedBuild.options.findIndex((option) =>
        selectedBuild.core.length + 1 + option.items.length > 6
      );
      if (overflowingOption >= 0) {
        statusMessage.textContent = `コアを追加するとオプション${overflowingOption + 1}が6アイテムを超えます。先にそのオプションを調整してください。`;
        statusMessage.className = 'form-status is-error';
        return;
      }
      selectedBuild.core.push(itemId);
    } else if (selectedBuild.core.includes(itemId)) {
      return;
    } else if (selectedBuild.core.length + activeItems.length < 6) {
      activeItems.push(itemId);
    } else {
      statusMessage.textContent = `${buildGroupLabel(activeBuildGroup)}はコアと合わせて6アイテムまで選択できます。`;
      statusMessage.className = 'form-status is-error';
      return;
    }
    userHasEditedForm = true;
    renderBuildGroupPicker();
    renderSelectedBuild();
    renderItemGallery();
  });
  document.querySelector('#build-selected').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-item-id]');
    if (!button) return;
    renderItemDescription(itemById.get(button.dataset.removeItemId));
    const groupItems = buildGroupItems(button.dataset.removeBuildGroup);
    const index = groupItems.indexOf(button.dataset.removeItemId);
    if (index >= 0) groupItems.splice(index, 1);
    userHasEditedForm = true;
    renderBuildGroupPicker();
    renderSelectedBuild();
    renderItemGallery();
  });
  document.querySelector('#skill-order-editor').addEventListener('click', (event) => {
    const button = event.target.closest('[data-skill-level]');
    if (!button || button.disabled) return;
    const index = Number(button.dataset.skillLevel) - 1;
    const nextOrder = [...skillOrderValues];
    nextOrder[index] = button.dataset.skill;
    for (let nextIndex = index + 1; nextIndex < nextOrder.length; nextIndex += 1) {
      const selected = nextOrder[nextIndex];
      if (selected && !canAssignSkill(nextIndex + 1, selected, nextOrder.slice(0, nextIndex))) {
        nextOrder[nextIndex] = '';
      }
    }
    skillOrderValues = nextOrder;
    userHasEditedForm = true;
    renderSkillOrderEditor();
  });
  championSelect.addEventListener('change', () => {
    const id = championSelect.value;
    renderFormChampionOptions(id);
    editingGenericId = '';
    editingGenericTags = [];
    setFormValues(matchups[id], 'matchup');
    setSelectedChampion(id, false);
  });
  formChampionTagFilter.addEventListener('change', () => renderFormChampionOptions());
  categoryCheckboxes.addEventListener('change', () => {
    updateGenericNamePreview(selectedGenericTagIds());
    userHasEditedForm = true;
  });
  editorMode.addEventListener('change', () => {
    const isMatchup = editorMode.value === 'matchup';
    editingGenericId = '';
    editingGenericTags = [];
    const tagIds = selectedGenericTagIds();
    const id = genericRiotTagId(tagIds);
    const profile = registeredGenericChampions().find((item) => item.id === id);
    setFormValues(isMatchup ? matchups[championSelect.value] : profile && profile.guide, editorMode.value, id, tagIds);
  });
  detail.addEventListener('click', (event) => {
    if (event.target.closest('.edit-generic')) editGeneric();
    else if (event.target.closest('.edit-matchup')) editMatchup();
  });
  document.querySelector('#preview-button').addEventListener('click', previewGuide);
  document.querySelector('#download-button').addEventListener('click', downloadGuide);
  document.querySelector('#offline-html-button').addEventListener('click', downloadOfflineHtml);
  document.querySelector('#close-preview').addEventListener('click', () => {
    editorPreview.hidden = true;
  });
}
document.addEventListener('error', (event) => {
  if (event.target instanceof HTMLImageElement && (event.target.dataset.imageLabel || event.target.alt)) {
    dataDragonImageError(event.target);
  }
}, true);
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

updateEditorMode();
loadGuideData().catch(reportGuideLoadError);
loadChampions();
