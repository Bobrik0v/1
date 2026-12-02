// Вкладки разделов: подсветка раздела, который сейчас на экране
const tabs = document.getElementById('tabs');
if (tabs) {
  const box = tabs.querySelector('.tabs__inner');
  const links = [...tabs.querySelectorAll('.tabs__link')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  let current = null, ticking = false;
  const update = () => {
    ticking = false;
    const line = tabs.getBoundingClientRect().bottom + 40;
    let idx = -1;
    sections.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= line) idx = i; });
    // в самом низу страницы — последний раздел
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) idx = links.length - 1;
    const next = idx >= 0 ? links[idx] : null;
    if (next === current) return;
    if (current) current.classList.remove('is-active');
    current = next;
    if (current) {
      current.classList.add('is-active');
      box.scrollTo({ left: current.offsetLeft - box.clientWidth / 2 + current.clientWidth / 2, behavior: 'smooth' });
    }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// Кнопка «Наверх»
const toTop = document.getElementById('toTop');
if (toTop) {
  const sync = () => (toTop.hidden = window.scrollY < 700);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
}

// Аккордеон материалов: раскрытие карточки по клику
document.querySelectorAll('.material__head').forEach((head) => {
  head.addEventListener('click', () => {
    const card = head.closest('.material');
    const open = card.classList.toggle('is-open');
    head.setAttribute('aria-expanded', open);
  });
});

// Форма заявки: отправка на почту через Web3Forms
const form = document.getElementById('contactForm');
const success = document.getElementById('formSuccess');
const errorMsg = document.getElementById('formError');
const submitBtn = form.querySelector('button[type="submit"]');

// Тип заявки: поля «Печать по готовой модели» показываем только для этого варианта.
// Скрытые поля отключаем — тогда они не попадают в письмо.
const modelFields = document.getElementById('modelFields');
function syncRequestType() {
  const checked = form.querySelector('input[name="request_type"]:checked');
  const isModel = checked && checked.value === 'Печать по готовой модели';
  modelFields.hidden = !isModel;
  modelFields.querySelectorAll('input').forEach((f) => (f.disabled = !isModel));
  document.getElementById('messageTitle').textContent = isModel ? 'Комментарий (необязательно)' : 'Что нужно сделать?';
}
form.querySelectorAll('input[name="request_type"]').forEach((r) => r.addEventListener('change', syncRequestType));
syncRequestType();

// Если JavaScript выключен, форма уходит обычным POST и сервис
// возвращает посетителя на сайт с ?sent=1 — показываем «спасибо»
if (new URLSearchParams(window.location.search).has('sent')) {
  success.hidden = false;
  history.replaceState(null, '', window.location.pathname + '#contact');
  document.getElementById('contact').scrollIntoView();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  let valid = true;
  form.querySelectorAll('[required]').forEach((field) => {
    const empty = field.value.trim() === '';
    field.classList.toggle('is-invalid', empty);
    if (empty) valid = false;
  });
  if (!valid) return;

  success.hidden = true;
  errorMsg.hidden = true;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправляем…';

  try {
    const data = new FormData(form);
    data.delete('redirect'); // редирект нужен только без JavaScript

    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: data,
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    success.hidden = false;
    form.reset();
    syncRequestType();
    document.dispatchEvent(new Event('order:sent'));
  } catch (err) {
    errorMsg.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить заявку';
  }
});
