const STORAGE_KEY = "lesnaya-gavan-demo-v1";

const houses = [
  {id:1,name:"Сосновый",description:"Светлый домик в окружении высоких сосен. Идеален для спокойного отдыха вдвоём.",capacity:2,price:4200,x:35,y:27,busy:true},
  {id:2,name:"У озера",description:"Домик с видом на воду и собственной небольшой террасой. До пирса всего пара минут.",capacity:4,price:5900,x:22,y:55,busy:false},
  {id:3,name:"Лесной",description:"Уютное пространство с панорамными окнами и видом на хвойный лес.",capacity:3,price:5100,x:52,y:20,busy:false},
  {id:4,name:"Семейный",description:"Просторный дом для семейного отдыха, рядом прогулочная тропа.",capacity:6,price:7800,x:70,y:34,busy:false},
  {id:5,name:"Тихая бухта",description:"Уединённый домик в зелёной части посёлка, вдали от шума.",capacity:2,price:4600,x:78,y:67,busy:false},
  {id:6,name:"Шале",description:"Деревянное шале с большой гостиной и уютной атмосферой.",capacity:5,price:7200,x:47,y:75,busy:true},
  {id:7,name:"Берёзовый",description:"Небольшой светлый домик рядом с берёзовой рощей.",capacity:3,price:4900,x:28,y:82,busy:false},
  {id:8,name:"Панорама",description:"Дом с просторной террасой и красивым видом на лесной склон.",capacity:4,price:6500,x:88,y:40,busy:false}
];

const $ = (selector) => document.querySelector(selector);
const mapHouses = $("#map-houses");
const houseList = $("#house-list");
const guestFilter = $("#guest-filter");
const priceFilter = $("#price-filter");
const houseSearch = $("#house-search");
const sortHouses = $("#sort-houses");
const bookingForm = $("#booking-form");
let selectedId = null;
let bookings = [];
let toastTimer;

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Неверный формат сохранённых броней");
    return parsed.filter(item =>
      item && typeof item.id === "string" &&
      Number.isInteger(item.houseId) &&
      Number.isInteger(item.guests) && Number.isInteger(item.nights) &&
      Number.isFinite(item.total) && typeof item.houseName === "string"
    );
  } catch (error) {
    showToast("Не удалось прочитать сохранённые данные. Можно сбросить демо.");
    return [];
  }
}

function saveBookings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    return true;
  } catch (error) {
    showToast("Браузер не разрешил сохранить бронь. Проверьте настройки хранения.");
    return false;
  }
}

function isBooked(houseId) {
  return bookings.some(booking => booking.houseId === houseId);
}

function isBusy(house) {
  return house.busy || isBooked(house.id);
}

function formatPrice(value) {
  return new Intl.NumberFormat("ru-RU").format(value) + " ₽";
}

function visibleHouses() {
  const minGuests = Number(guestFilter.value);
  const maxPrice = Number(priceFilter.value);
  const search = houseSearch.value.trim().toLocaleLowerCase("ru");
  const filtered = houses.filter(house =>
    house.capacity >= minGuests &&
    house.price <= maxPrice &&
    house.name.toLocaleLowerCase("ru").includes(search)
  );
  const sort = sortHouses.value;
  if (sort === "price-asc") filtered.sort((a,b) => a.price - b.price);
  if (sort === "price-desc") filtered.sort((a,b) => b.price - a.price);
  if (sort === "capacity") filtered.sort((a,b) => b.capacity - a.capacity || a.price - b.price);
  return filtered;
}

function render() {
  const visible = visibleHouses();
  if (selectedId !== null && !visible.some(house => house.id === selectedId)) {
    selectedId = null;
    $("#selection-placeholder").hidden = false;
    $("#booking-layout").hidden = true;
    showToast("Выбранный дом скрыт фильтрами. Выберите другой вариант.");
  }
  renderMap(visible);
  renderList(visible);
  renderBookings();
  $("#booking-count").textContent = bookings.length;
  $("#result-count").textContent = `${visible.length} ${plural(visible.length, "вариант", "варианта", "вариантов")}`;
  $("#empty-results").hidden = visible.length !== 0;
}

function plural(number, one, few, many) {
  const n = Math.abs(number) % 100;
  const last = n % 10;
  if (n > 10 && n < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

function renderMap(visible) {
  mapHouses.innerHTML = "";
  visible.forEach(house => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-house";
    button.style.left = `${house.x}%`;
    button.style.top = `${house.y}%`;
    button.textContent = "⌂";
    button.dataset.number = house.id;
    const busy = isBusy(house);
    const selected = selectedId === house.id;
    const status = busy ? "занят" : selected ? "выбран" : "свободен";
    button.setAttribute("aria-label", `Дом ${house.id}: ${house.name}, ${status}`);
    button.title = `${house.name}: ${status}`;
    if (busy) {
      button.classList.add("busy");
      button.disabled = true;
    } else {
      button.addEventListener("click", () => selectHouse(house.id));
    }
    if (selected) button.classList.add("selected");
    mapHouses.append(button);
  });
}

function renderList(visible) {
  houseList.innerHTML = "";
  visible.forEach(house => {
    const busy = isBusy(house);
    const selected = selectedId === house.id;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `house-item${selected ? " selected" : ""}`;
    button.disabled = busy;
    button.setAttribute("aria-label", `${house.name}, ${house.capacity} гост., ${formatPrice(house.price)} за ночь, ${busy ? "занят" : "свободен"}`);
    button.innerHTML = `
      <span class="house-thumb" aria-hidden="true">⌂</span>
      <span class="house-item-info"><strong>${house.name}</strong><small>До ${house.capacity} гостей · ${busy ? "Сейчас занят" : "Можно забронировать"}</small></span>
      <span class="house-item-price">${formatPrice(house.price)}<small>за ночь</small></span>
      <span class="status-pill ${busy ? "busy" : selected ? "selected" : "free"}">${busy ? "Занят" : selected ? "Выбран" : "Свободен"}</span>`;
    if (!busy) button.addEventListener("click", () => selectHouse(house.id));
    houseList.append(button);
  });
}

function selectHouse(id) {
  const house = houses.find(item => item.id === id);
  if (!house || isBusy(house)) return;
  selectedId = id;
  $("#selection-placeholder").hidden = true;
  $("#booking-layout").hidden = false;
  $("#selected-name").textContent = house.name;
  $("#selected-description").textContent = house.description;
  $("#selected-capacity").textContent = `♙ До ${house.capacity} гостей`;
  $("#selected-price").textContent = `${formatPrice(house.price)} / ночь`;
  $("#booking-guests").value = Math.min(2, house.capacity);
  $("#booking-nights").value = 2;
  $("#guests-error").textContent = "";
  $("#nights-error").textContent = "";
  $("#form-error").textContent = "";
  updateTotal();
  renderMap(visibleHouses());
  renderList(visibleHouses());
  $("#booking-layout").scrollIntoView({behavior:"smooth",block:"nearest"});
}

function validate() {
  const house = houses.find(item => item.id === selectedId);
  const guests = Number($("#booking-guests").value);
  const nights = Number($("#booking-nights").value);
  let valid = true;
  $("#guests-error").textContent = "";
  $("#nights-error").textContent = "";
  $("#form-error").textContent = "";
  if (!house || isBusy(house)) {
    $("#form-error").textContent = "Выберите свободный домик.";
    valid = false;
  }
  if (!Number.isInteger(guests) || guests < 1 || (house && guests > house.capacity)) {
    $("#guests-error").textContent = house ? `Укажите от 1 до ${house.capacity} гостей.` : "Укажите корректное число гостей.";
    valid = false;
  }
  if (!Number.isInteger(nights) || nights < 1 || nights > 30) {
    $("#nights-error").textContent = "Укажите от 1 до 30 ночей.";
    valid = false;
  }
  return valid ? {house,guests,nights} : null;
}

function updateTotal() {
  const house = houses.find(item => item.id === selectedId);
  const guests = Number($("#booking-guests").value);
  const nights = Number($("#booking-nights").value);
  const valid = house && Number.isInteger(nights) && nights >= 1 && nights <= 30 &&
    Number.isInteger(guests) && guests >= 1 && guests <= house.capacity;
  $("#total-price").textContent = valid ? formatPrice(house.price * nights) : "— ₽";
  $("#price-breakdown").textContent = valid ? `${formatPrice(house.price)} × ${nights} ${plural(nights,"ночь","ночи","ночей")}` : "Проверьте количество гостей и ночей";
}

function renderBookings() {
  const container = $("#my-bookings");
  container.innerHTML = "";
  if (!bookings.length) {
    container.innerHTML = `<div class="no-bookings"><span>▤</span><strong>Пока нет бронирований</strong><p>Выберите домик и оформите первую учебную бронь.</p></div>`;
    $("#bookings-subtitle").textContent = "Здесь будут отображаться ваши бронирования.";
    return;
  }
  $("#bookings-subtitle").textContent = `Всего бронирований: ${bookings.length}`;
  bookings.forEach(booking => {
    const record = document.createElement("article");
    record.className = "booking-record";
    record.innerHTML = `
      <div class="record-icon" aria-hidden="true">⌂</div>
      <div class="record-main"><strong>${booking.houseName}</strong><p>Бронь № ${booking.id} · ${booking.guests} ${plural(booking.guests,"гость","гостя","гостей")} · ${booking.nights} ${plural(booking.nights,"ночь","ночи","ночей")}</p></div>
      <div class="record-price">${formatPrice(booking.total)}<small>Итого</small></div>
      <button class="cancel-button" type="button" data-cancel="${booking.id}">Отменить бронь</button>`;
    container.append(record);
  });
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "reset-demo";
  reset.textContent = "Сбросить демо-данные";
  reset.addEventListener("click", resetDemo);
  container.append(reset);
  container.querySelectorAll("[data-cancel]").forEach(button => {
    button.addEventListener("click", () => cancelBooking(button.dataset.cancel));
  });
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

bookingForm.addEventListener("submit", event => {
  event.preventDefault();
  const values = validate();
  if (!values) return;
  const {house,guests,nights} = values;
  if (isBusy(house)) {
    $("#form-error").textContent = "Этот дом уже занят. Выберите другой.";
    return;
  }
  const booking = {
    id: `LG-${Date.now().toString().slice(-8)}`,
    houseId: house.id,
    houseName: house.name,
    guests,
    nights,
    total: house.price * nights
  };
  if (bookings.some(item => item.houseId === house.id)) {
    $("#form-error").textContent = "Для этого дома уже существует бронь.";
    return;
  }
  bookings.push(booking);
  if (!saveBookings()) {
    bookings.pop();
    return;
  }
  selectedId = null;
  $("#selection-placeholder").hidden = false;
  $("#booking-layout").hidden = true;
  render();
  showToast(`Бронь ${booking.id} успешно создана!`);
  $("#bookings").scrollIntoView({behavior:"smooth",block:"start"});
});

$("#booking-guests").addEventListener("input", updateTotal);
$("#booking-nights").addEventListener("input", updateTotal);
guestFilter.addEventListener("change", render);
priceFilter.addEventListener("change", render);
houseSearch.addEventListener("input", render);
sortHouses.addEventListener("change", render);
$("#reset-filters").addEventListener("click", () => {
  guestFilter.value = "1";
  priceFilter.value = "999999";
  houseSearch.value = "";
  sortHouses.value = "recommended";
  render();
});

function cancelBooking(id) {
  const booking = bookings.find(item => item.id === id);
  if (!booking || !confirm(`Отменить бронь домика «${booking.houseName}»?`)) return;
  const previous = bookings;
  bookings = bookings.filter(item => item.id !== id);
  if (!saveBookings()) {
    bookings = previous;
    return;
  }
  render();
  showToast("Бронь отменена. Домик снова свободен.");
}

function resetDemo() {
  if (!confirm("Удалить все ваши учебные бронирования и вернуть исходное состояние демо?")) return;
  const previous = bookings;
  bookings = [];
  if (!saveBookings()) {
    bookings = previous;
    return;
  }
  selectedId = null;
  $("#selection-placeholder").hidden = false;
  $("#booking-layout").hidden = true;
  render();
  showToast("Демо-данные сброшены.");
}

bookings = loadBookings();
render();
