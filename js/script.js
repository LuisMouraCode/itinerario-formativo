'use strict';

const FIRE_SEASON_MONTHS = [8, 9, 10, 11];
const COPY_FEEDBACK_DURATION_MS = 3000;

const HABITS = [
  { id: 'burn-trash', type: 'risk', text: 'Já queimei lixo ou folhas secas no quintal ou em terreno baldio.' },
  { id: 'throw-butt', type: 'risk', text: 'Já joguei bituca de cigarro pela janela do carro ou em mato seco.' },
  { id: 'unwatched-fire', type: 'risk', text: 'Faço fogueira sem vigiar ou sem apagar com água até acabar a brasa.' },
  { id: 'burn-field', type: 'risk', text: 'Uso fogo para limpar roçado sem aceiro e sem avisar os vizinhos.' },
  { id: 'balloons', type: 'risk', text: 'Solto balão ou fogos no período seco.' },
  { id: 'regular-collection', type: 'good', text: 'Descarto lixo e folhas na coleta regular, sem queimar.' },
  { id: 'butt-container', type: 'good', text: 'Apago bitucas em recipiente próprio e nunca no mato.' },
  { id: 'firebreaks', type: 'good', text: 'Mantenho aceiros limpos ao redor da propriedade.' },
  { id: 'saved-numbers', type: 'good', text: 'Tenho os telefones de emergência salvos no celular.' },
  { id: 'report-fire', type: 'good', text: 'Aviso os bombeiros quando vejo foco de fogo.' }
];

function enableRevealAnimations() {
  const elements = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || elements.length === 0) return;

  document.documentElement.classList.add('reveal-ready');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  elements.forEach((element) => observer.observe(element));
}

function setupMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('main-menu');
  if (!toggle || !menu) return;

  const setOpen = (isOpen) => {
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('is-open', isOpen);
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
}

function renderSeasonStatus() {
  const statusElement = document.getElementById('season-status');
  const monthItems = document.querySelectorAll('.season-months li');
  if (!statusElement) return;

  const currentMonth = new Date().getMonth();
  const isCriticalPeriod = FIRE_SEASON_MONTHS.includes(currentMonth);

  monthItems.forEach((item) => {
    item.classList.toggle('is-current', Number(item.dataset.month) === currentMonth);
  });

  statusElement.textContent = isCriticalPeriod
    ? 'Estamos no período crítico. Vegetação seca e ar com pouca umidade: qualquer faísca é perigosa.'
    : 'Fora do pico, mas a vegetação já pode estar seca. Boas práticas valem o ano todo.';
}

function activateTab(selectedTab, tabs) {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    if (panel) panel.hidden = !isSelected;
  });
  selectedTab.focus();
}

function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  if (tabs.length === 0) return;

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab, tabs));

    tab.addEventListener('keydown', (event) => {
      const lastIndex = tabs.length - 1;
      const keyTargets = {
        ArrowRight: index === lastIndex ? 0 : index + 1,
        ArrowLeft: index === 0 ? lastIndex : index - 1,
        Home: 0,
        End: lastIndex
      };

      if (!(event.key in keyTargets)) return;
      event.preventDefault();
      activateTab(tabs[keyTargets[event.key]], tabs);
    });
  });
}

function createHabitItem({ id, type, text }) {
  const label = document.createElement('label');
  label.className = 'habit';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'habit';
  checkbox.id = `habit-${id}`;
  checkbox.dataset.type = type;

  const description = document.createElement('span');
  description.textContent = text;

  label.append(checkbox, description);
  return label;
}

function countCheckedByType(form, type) {
  return form.querySelectorAll(`input[data-type="${type}"]:checked`).length;
}

function evaluateHabits(riskCount, goodCount) {
  if (riskCount === 0 && goodCount === 0) {
    return {
      level: 'neutral',
      title: 'Marque os hábitos ao lado',
      text: 'Seu resultado aparece aqui assim que você marcar o primeiro item.'
    };
  }

  if (riskCount === 0 && goodCount >= 3) {
    return {
      level: 'good',
      title: 'Excelente: você previne!',
      text: 'Seus hábitos protegem a vegetação, o ar e os vizinhos. Compartilhe o que sabe com quem convive com você.'
    };
  }

  if (riskCount === 0) {
    return {
      level: 'good',
      title: 'Bom começo',
      text: 'Nenhum hábito de risco marcado. Que tal adotar mais cuidados, como salvar os telefones de emergência ou fazer aceiros?'
    };
  }

  if (riskCount <= 2) {
    return {
      level: 'warn',
      title: 'Atenção: há pontos de risco',
      text: 'Alguns hábitos podem iniciar incêndios, mesmo sem intenção. Veja o guia prático acima e troque o fogo por alternativas seguras.'
    };
  }

  return {
    level: 'risk',
    title: 'Risco alto: vale mudar já',
    text: 'Vários hábitos marcados favorecem incêndios, que ainda podem render multa e responsabilização. Comece cortando um deles hoje.'
  };
}

function renderHabitResult(form, resultBox) {
  const riskCount = countCheckedByType(form, 'risk');
  const goodCount = countCheckedByType(form, 'good');
  const { level, title, text } = evaluateHabits(riskCount, goodCount);

  resultBox.dataset.level = level;
  resultBox.querySelector('h3').textContent = title;
  resultBox.querySelector('p').textContent = text;
}

function setupHabitChecklist() {
  const form = document.getElementById('habit-form');
  const fieldset = document.getElementById('habit-fieldset');
  const resultBox = document.getElementById('habit-result');
  if (!form || !fieldset || !resultBox) return;

  HABITS.forEach((habit) => fieldset.appendChild(createHabitItem(habit)));

  const refresh = () => renderHabitResult(form, resultBox);
  form.addEventListener('change', refresh);
  form.addEventListener('reset', () => window.setTimeout(refresh, 0));
  refresh();
}

async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.className = 'visually-hidden';
  document.body.appendChild(helper);
  helper.select();
  const succeeded = document.execCommand('copy');
  helper.remove();

  if (!succeeded) throw new Error('Copy command failed');
}

function setupCopyButtons() {
  const buttons = document.querySelectorAll('[data-copy]');
  const feedback = document.getElementById('copy-feedback');
  if (buttons.length === 0 || !feedback) return;

  let clearTimer;

  const showFeedback = (message) => {
    feedback.textContent = message;
    window.clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => {
      feedback.textContent = '';
    }, COPY_FEEDBACK_DURATION_MS);
  };

  buttons.forEach((button) => {
    button.addEventListener('click', async () => {
      const number = button.dataset.copy;
      try {
        await copyToClipboard(number);
        showFeedback(`Número ${number} copiado.`);
      } catch {
        showFeedback(`Não foi possível copiar. Anote o número: ${number}`);
      }
    });
  });
}

function init() {
  enableRevealAnimations();
  setupMobileMenu();
  renderSeasonStatus();
  setupTabs();
  setupHabitChecklist();
  setupCopyButtons();
}

init();
