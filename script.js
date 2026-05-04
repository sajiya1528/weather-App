const API_GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const API_WEATHER = 'https://api.open-meteo.com/v1/forecast';

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const cityNameEl = document.getElementById('cityName');
const currentDateEl = document.getElementById('currentDate');
const tempEl = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDescEl = document.getElementById('weatherDesc');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const visibilityEl = document.getElementById('visibility');
const uvIndexEl = document.getElementById('uvIndex');
const forecastContainer = document.getElementById('forecastContainer');
const themeToggle = document.getElementById('themeToggle');
const body = document.body;

// Weather codes from WMO
const weatherCodeMap = {
    0: { desc: 'Clear Sky', icon: 'fa-sun', bg: 'sunny' },
    1: { desc: 'Mainly Clear', icon: 'fa-cloud-sun', bg: 'sunny' },
    2: { desc: 'Partly Cloudy', icon: 'fa-cloud-sun', bg: 'cloudy' },
    3: { desc: 'Overcast', icon: 'fa-cloud', bg: 'cloudy' },
    45: { desc: 'Foggy', icon: 'fa-smog', bg: 'foggy' },
    48: { desc: 'Depositing Rime Fog', icon: 'fa-smog', bg: 'foggy' },
    51: { desc: 'Light Drizzle', icon: 'fa-cloud-rain', bg: 'rainy' },
    53: { desc: 'Moderate Drizzle', icon: 'fa-cloud-rain', bg: 'rainy' },
    55: { desc: 'Dense Drizzle', icon: 'fa-cloud-showers-heavy', bg: 'rainy' },
    61: { desc: 'Slight Rain', icon: 'fa-cloud-rain', bg: 'rainy' },
    63: { desc: 'Moderate Rain', icon: 'fa-cloud-rain', bg: 'rainy' },
    65: { desc: 'Heavy Rain', icon: 'fa-cloud-showers-heavy', bg: 'rainy' },
    71: { desc: 'Slight Snow', icon: 'fa-snowflake', bg: 'snowy' },
    73: { desc: 'Moderate Snow', icon: 'fa-snowflake', bg: 'snowy' },
    75: { desc: 'Heavy Snow', icon: 'fa-snowflake', bg: 'snowy' },
    95: { desc: 'Thunderstorm', icon: 'fa-bolt', bg: 'stormy' },
};

const bgImages = {
    sunny: 'https://images.unsplash.com/photo-1506466010722-395ee2bef877?auto=format&fit=crop&q=80&w=1920',
    cloudy: 'https://images.unsplash.com/photo-1483977399921-6cf3832f79a6?auto=format&fit=crop&q=80&w=1920',
    rainy: 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&q=80&w=1920',
    snowy: 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&q=80&w=1920',
    stormy: 'https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&q=80&w=1920',
    foggy: 'https://images.unsplash.com/photo-1487621167305-5d248087c724?auto=format&fit=crop&q=80&w=1920'
};

async function getWeatherData(lat, lon, name, country) {
    body.classList.add('loading');
    try {
        const response = await fetch(`${API_WEATHER}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto`);
        const data = await response.json();
        
        updateUI(data, name, country);
    } catch (error) {
        console.error("Error fetching weather:", error);
        alert("Failed to fetch weather data. Please try again.");
    } finally {
        setTimeout(() => body.classList.remove('loading'), 500);
    }
}

async function searchCity(city) {
    if (!city) return;
    try {
        const response = await fetch(`${API_GEO}?name=${city}&count=1&language=en&format=json`);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            const cityData = data.results[0];
            getWeatherData(cityData.latitude, cityData.longitude, cityData.name, cityData.country);
        } else {
            alert("City not found!");
        }
    } catch (error) {
        console.error("Error searching city:", error);
    }
}

function updateUI(data, city, country) {
    const current = data.current;
    const weatherInfo = weatherCodeMap[current.weather_code] || { desc: 'Unknown', icon: 'fa-question', bg: 'sunny' };

    // Basic Info
    cityNameEl.innerText = `${city}, ${country}`;
    currentDateEl.innerText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    tempEl.innerText = Math.round(current.temperature_2m);
    weatherDescEl.innerText = weatherInfo.desc;
    weatherIcon.className = `fas ${weatherInfo.icon}`;
    
    // Details
    humidityEl.innerText = `${current.relative_humidity_2m}%`;
    windSpeedEl.innerText = `${current.wind_speed_10m} km/h`;
    visibilityEl.innerText = '10 km'; // Open-Meteo doesn't always provide visibility in basic plan
    uvIndexEl.innerText = getUVLabel(data.daily.uv_index_max[0]);

    // Background
    const bgUrl = bgImages[weatherInfo.bg];
    document.querySelector('.background-overlay').style.backgroundImage = `url('${bgUrl}')`;

    // Forecast
    renderForecast(data.daily);
}

function getUVLabel(uv) {
    if (uv <= 2) return 'Low';
    if (uv <= 5) return 'Moderate';
    if (uv <= 7) return 'High';
    return 'Very High';
}

function renderForecast(daily) {
    forecastContainer.innerHTML = '';
    // Skip today (index 0) and take next 6 days
    for (let i = 1; i < 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-GB', { weekday: 'short' });
        const weatherInfo = weatherCodeMap[daily.weather_code[i]] || { icon: 'fa-cloud' };
        
        const forecastItem = document.createElement('div');
        forecastItem.className = 'forecast-item';
        forecastItem.innerHTML = `
            <p class="day">${dayName}</p>
            <i class="fas ${weatherInfo.icon}"></i>
            <p class="temp">${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(daily.temperature_2m_min[i])}°</p>
        `;
        forecastContainer.appendChild(forecastItem);
    }
}

// Theme Toggle Logic
function toggleTheme() {
    body.classList.toggle('light-mode');
    const isLight = body.classList.contains('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    
    // Update Icon
    const icon = themeToggle.querySelector('i');
    if (isLight) {
        icon.classList.replace('fa-moon', 'fa-sun');
    } else {
        icon.classList.replace('fa-sun', 'fa-moon');
    }
}

// Initial Load
window.addEventListener('DOMContentLoaded', () => {
    // Check for saved theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        body.classList.add('light-mode');
        themeToggle.querySelector('i').classList.replace('fa-moon', 'fa-sun');
    }

    // Default to London
    searchCity('London');
    
    // Try to get user location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            getWeatherData(position.coords.latitude, position.coords.longitude, 'Your Location', '');
        }, () => {
            // If denied, stick with default
        });
    }
});

searchBtn.addEventListener('click', () => searchCity(cityInput.value));
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchCity(cityInput.value);
});
themeToggle.addEventListener('click', toggleTheme);
