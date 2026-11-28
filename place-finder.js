// Kakao Developers에서 발급받은 JavaScript 키를 넣으면 사이트 안에서 제주 전역 검색이 활성화됩니다.
const kakaoJavaScriptKey = '';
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
let sdk;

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
    item.append(title, address, actions);
    list.append(item);
  }
}
function loadKakao() {
  if (!sdk) {
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(reject, 10000);
      script.src = 'https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services&appkey=' + encodeURIComponent(kakaoJavaScriptKey);
      script.onerror = () => { clearTimeout(timeout); reject(); };
      script.onload = () => {
        if (!window.kakao?.maps?.load) { clearTimeout(timeout); reject(); return; }
        kakao.maps.load(() => {
          clearTimeout(timeout);
          if (kakao.maps.services?.Places) resolve(kakao.maps);
          else reject();
        });
      };
      document.head.append(script);
    }).catch(error => { sdk = null; throw error; });
  }
  return sdk;
}
async function searchPlaces() {
  const keyword = field.value.trim();
  if (!keyword) { field.focus(); return; }
  const version = ++searchVersion;
  const area = region.value;
  const type = category.value;
  const query = [area || '제주', keyword, type === 'food' ? '음식점' : type === 'cafe' ? '카페' : ''].filter(Boolean).join(' ');
  mapLink.href = mapSearch(query);
  hasSearch = true;
  mode = 'results';
  nextPage = null;
  results = [];
  if (!kakaoJavaScriptKey) {
    message = '카카오맵에서 ‘' + query + '’ 검색 결과를 볼 수 있어요.';
    render();
    return;
  }
  message = '제주 장소를 검색 중이에요.';
  render();
  try {
    const maps = await loadKakao();
    if (version !== searchVersion) return;
    const bounds = new maps.LatLngBounds(new maps.LatLng(32.95, 125.95), new maps.LatLng(34.06, 127.05));
    const options = { bounds };
    if (type) options.category_group_code = type === 'food' ? 'FD6' : 'CE7';
    const service = new maps.services.Places();
    service.keywordSearch([area, keyword].filter(Boolean).join(' '), (places, state, pagination) => {
      if (version !== searchVersion) return;
      const flags = maps.services.Status;
      nextPage = null;
      if (state === flags.ERROR) {
        message = '장소 검색에 연결하지 못했어요. 카카오맵에서 직접 검색해 보세요.';
      } else {
        results = (places || []).filter(place => /^제주(?:특별자치도)?\s/.test(place.address_name) &&
          (!area || place.address_name.split(/\s+/)[1] === area))
          .map(place => ({ id: 'kakao-' + place.id, name: place.place_name, address: place.road_address_name || place.address_name, url: place.place_url }));
        message = results.length ? '제주 검색 결과예요.' : '이 결과 페이지에 조건에 맞는 장소가 없어요.';
        if (pagination?.hasNextPage) nextPage = () => pagination.nextPage();
      }
      render();
    }, options);
  } catch {
    if (version !== searchVersion) return;
    message = '장소 검색에 연결하지 못했어요. 카카오맵에서 직접 검색해 보세요.';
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
