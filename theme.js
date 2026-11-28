const themeKey = 'donghong-theme';
const root = document.documentElement;

try {
  if (localStorage.getItem(themeKey) === 'dark') root.dataset.theme = 'dark';
} catch (error) {
  console.error('저장된 화면 테마를 불러오지 못했습니다.', error);
}

document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;

  const updateButton = () => {
    const isDark = root.dataset.theme === 'dark';
    button.textContent = isDark ? '밝은 화면' : '어두운 화면';
    button.setAttribute('aria-pressed', String(isDark));
  };

  updateButton();
  button.addEventListener('click', () => {
    const isDark = root.dataset.theme !== 'dark';
    root.dataset.theme = isDark ? 'dark' : 'light';
    updateButton();

    try {
      localStorage.setItem(themeKey, isDark ? 'dark' : 'light');
    } catch (error) {
      console.error('화면 테마 설정을 저장하지 못했습니다.', error);
    }
  });
});
