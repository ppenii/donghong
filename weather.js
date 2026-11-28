const weatherWidget = document.querySelector('[data-weather-widget]');

if (weatherWidget) {
  const temperature = weatherWidget.querySelector('[data-weather-temperature]');
  const icon = weatherWidget.querySelector('[data-weather-icon]');
  const conditionText = weatherWidget.querySelector('[data-weather-condition]');
  const meta = weatherWidget.querySelector('[data-weather-meta]');
  const weatherApiUrl = 'https://api.open-meteo.com/v1/forecast?latitude=33.253&longitude=126.561&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code&timezone=Asia%2FSeoul';

  const getCondition = (code, isDay) => {
    if (code === 0) return { label: '맑음', icon: isDay ? '☀' : '☾' };
    if (code === 1) return { label: '대체로 맑음', icon: '🌤' };
    if (code === 2) return { label: '구름 조금', icon: '⛅' };
    if (code === 3) return { label: '흐림', icon: '☁' };
    if (code === 45 || code === 48) return { label: '안개', icon: '🌫' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: '이슬비', icon: '🌦' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: '비', icon: '🌧' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: '눈', icon: '❄' };
    if ([95, 96, 99].includes(code)) return { label: '뇌우', icon: '⛈' };
    return { label: '날씨 정보', icon: '🌡' };
  };

  const showError = (error) => {
    console.error('동홍동 날씨 정보를 불러오지 못했습니다.', error);
    temperature.textContent = '--°';
    conditionText.textContent = '날씨 정보를 불러오지 못했어요';
    meta.textContent = '잠시 후 다시 확인해 주세요';
  };

  fetch(weatherApiUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`날씨 API 응답 오류: ${response.status}`);
      return response.json();
    })
    .then((data) => {
      const current = data.current;
      if (!current || !Number.isFinite(current.temperature_2m)) {
        throw new Error('날씨 API 응답에 현재 기온 정보가 없습니다.');
      }

      const condition = getCondition(current.weather_code, current.is_day);
      const time = current.time?.slice(11, 16);
      icon.textContent = condition.icon;
      temperature.textContent = `${Math.round(current.temperature_2m)}°`;
      conditionText.textContent = condition.label;
      meta.textContent = `체감 ${Math.round(current.apparent_temperature)}° · ${time} 기준`;
    })
    .catch(showError);
}
