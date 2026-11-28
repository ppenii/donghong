const field = document.querySelector('#place-keyword');
const region = document.querySelector('#place-region');
const category = document.querySelector('#place-category');
const list = document.querySelector('#finder-list');
const status = document.querySelector('#finder-status');
const more = document.querySelector('#finder-more');
const resultTab = document.querySelector('#finder-results');
const favoriteTab = document.querySelector('#finder-favorites');
const mapLink = document.querySelector('#finder-map');
const storageKey = 'donghong.favorite-places.v1';
let results = [];
let favorites = loadFavorites();
let mode = 'results';
let message = '';
let hasSearch = false;
let nextPage = null;
let searchVersion = 0;
let catalog;
const pageSize = 12;

function mapSearch(keyword) {
  return 'https://map.kakao.com/link/search/' + encodeURIComponent(keyword);
}
function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}
function render() {
  const savedView = mode === 'favorites';
  resultTab.setAttribute('aria-pressed', String(!savedView));
  favoriteTab.setAttribute('aria-pressed', String(savedView));
  status.textContent = savedView ? (favorites.length ? '저장한 장소 ' + favorites.length + '곳' : '아직 저장한 장소가 없어요.') : message;
  favoriteTab.textContent = '♡ 즐겨찾기 (' + favorites.length + ')';
  status.hidden = !status.textContent;
  mapLink.hidden = savedView || !hasSearch;
  const visiblePlaces = savedView ? favorites : results;
  list.hidden = !visiblePlaces.length;
  more.hidden = savedView || !nextPage;
  list.replaceChildren();
  for (const place of visiblePlaces) {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    const address = document.createElement('p');
    const actions = document.createElement('div');
    const save = document.createElement('button');
    const link = document.createElement('a');
    const saved = favorites.some(candidate => candidate.id === place.id);
    title.textContent = place.name;
    address.textContent = place.address;
    actions.className = 'finder-card-actions';
    save.type = 'button';
    save.textContent = saved ? '♥ 저장됨' : '♡ 저장';
    save.setAttribute('aria-pressed', String(saved));
    save.setAttribute('aria-label', place.name + ' 즐겨찾기');
    save.addEventListener('click', () => {
      favorites = saved ? favorites.filter(candidate => candidate.id !== place.id) : [...favorites, place];
      try { localStorage.setItem(storageKey, JSON.stringify(favorites)); }
      catch { render(); status.textContent = '이 브라우저에서는 즐겨찾기를 다음 방문까지 저장할 수 없어요.'; return; }
      const position = Array.from(list.children).indexOf(item);
      render();
      (list.querySelectorAll('button')[position] || favoriteTab).focus();
    });
    link.textContent = '지도 보기 ↗';
    link.href = place.url;
    link.target = '_blank';
    link.rel = 'noopener';
    actions.append(save, link);
    if (place.source) {
      const source = document.createElement('a');
      source.textContent = '공식 정보 ↗';
      source.href = place.source;
      source.target = '_blank';
      source.rel = 'noopener';
      actions.append(source);
    }
    item.append(title, address, actions);
    list.append(item);
  }
}
function loadCatalog() {
  if (!catalog) {
    catalog = fetch(new URL('places.json', document.baseURI))
      .then(response => {
        if (!response.ok) throw new Error('장소 목록을 불러올 수 없습니다.');
        return response.json();
      })
      .catch(error => { catalog = null; throw error; });
  }
  return catalog;
}

function normalize(value) {
  return value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

async function searchPlaces() {
  const keyword = field.value.trim();
  const terms = keyword.split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) { field.focus(); return; }
  const version = ++searchVersion;
  const area = region.value;
  const type = category.value;
  const query = [area || '제주', keyword].join(' ');
  mapLink.href = mapSearch(query);
  hasSearch = true;
  mode = 'results';
  nextPage = null;
  results = [];
  message = '제주 장소를 검색 중이에요.';
  render();

  try {
    const places = await loadCatalog();
    if (version !== searchVersion) return;
    const nameQuery = normalize(keyword);
    const matches = places.filter(place => {
      if ((area && area !== place.region) || (type && type !== place.category)) return false;
      const searchable = normalize([place.name, place.address, place.keywords || ''].join(' '));
      return terms.every(term => searchable.includes(term));
    }).sort((a, b) =>
      Number(normalize(b.name).includes(nameQuery)) - Number(normalize(a.name).includes(nameQuery)) ||
      a.name.localeCompare(b.name, 'ko')
    );
    message = matches.length
      ? '제주 장소 ' + matches.length.toLocaleString('ko-KR') + '곳을 찾았어요.'
      : '등록된 장소 목록에 검색 결과가 없어요. 카카오맵에서 더 찾아보세요.';

    function showPage(offset) {
      const page = matches.slice(offset, offset + pageSize);
      results = results.concat(page.map(place => ({
        ...place,
        url: mapSearch([place.name, place.address].filter(Boolean).join(' '))
      })));
      const end = offset + page.length;
      nextPage = end < matches.length ? () => showPage(end) : null;
      render();
    }
    showPage(0);
  } catch {
    if (version !== searchVersion) return;
    message = '장소 목록을 불러오지 못했어요. 다시 검색하거나 카카오맵에서 찾아보세요.';
    render();
  }
}
document.querySelector('#place-search').addEventListener('submit', event => {
  event.preventDefault();
  searchPlaces();
});
resultTab.addEventListener('click', () => { mode = 'results'; render(); });
favoriteTab.addEventListener('click', () => { mode = 'favorites'; render(); });
more.addEventListener('click', () => {
  const go = nextPage;
  nextPage = null;
  more.hidden = true;
  go?.();
});
for (const filter of [region, category]) filter.addEventListener('change', () => {
  if (field.value.trim()) searchPlaces();
});
render();
