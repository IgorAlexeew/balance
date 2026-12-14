const seedTasks = [
  { id: 'top-shelf', name: 'Верхняя полка', minutes: 45 },
  { id: 'give-away', name: 'Вещи на отдачу', minutes: 40 },
  { id: 'winter-things', name: 'Зимние вещи', minutes: 25 },
  { id: 'boxes', name: 'Нижние коробки', minutes: 90 },
];
const seedProjects = [
  { id: 'closet', name: 'Разобрать кладовку', tasks: seedTasks },
  {
    id: 'documents', name: 'Подготовить документы', tasks: [
      { id: 'documents-collect', name: 'Собрать документы', minutes: 15 },
      { id: 'documents-check', name: 'Проверить данные', minutes: 10 },
      { id: 'documents-copy', name: 'Сделать копии', minutes: 10 },
    ],
  },
  {
    id: 'balcony', name: 'Навести порядок на балконе', tasks: [
      { id: 'balcony-shelves', name: 'Освободить полки', minutes: 20 },
      { id: 'balcony-boxes', name: 'Разобрать коробки', minutes: 25 },
      { id: 'balcony-clean', name: 'Протереть поверхности', minutes: 15 },
    ],
  },
  {
    id: 'medicine', name: 'Разобрать аптечку', tasks: [
      { id: 'medicine-expiry', name: 'Проверить сроки', minutes: 15 },
      { id: 'medicine-sort', name: 'Отложить просроченное', minutes: 10 },
      { id: 'medicine-arrange', name: 'Расставить по местам', minutes: 10 },
    ],
  },
];
const storageKey = 'balance-projects-demo-v2';
const legacyStorageKey = 'balance-closet-demo-v1';
const byId = (id) => document.getElementById(id);
const wideLayout = matchMedia('(min-width: 880px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const controlSelector = 'button, a[href], summary';
const controlInkTemplate = byId('control-ink-template');
const taskStates = {
  done: { label: 'Готово', icon: '#check' },
  running: { label: 'В работе', icon: '#clock' },
  paused: { label: 'На паузе', icon: '#pause' },
  next: { label: 'Дальше', icon: '#next' },
  later: { label: 'В очереди', icon: '#task-dot' },
};

const workspace = byId('workspace');
const list = byId('subtasks');
const saveButton = byId('save-tasks');
const saveLabel = byId('save-label');
const editor = byId('task-editor');
const nameInput = byId('task-name');
const minutesInput = byId('task-minutes');
const remaining = byId('remaining');
const timerTitle = byId('timer-title');
const timerStatus = byId('timer-status');
const statusLabel = byId('status-label');
const pauseLabel = byId('pause-label');
const finishLabel = byId('finish-label');

let savedProjectsSnapshot;
let saveFailed = false;
const projects = loadProjects();
let activeProjectId = projects[0].id;
let tasks = getActiveProject().tasks;
let activeTaskId = tasks.find((task) => !minutesError(task.minutes))?.id;
const selectedTasks = new Map([[activeProjectId, activeTaskId]]);
const expandedProjects = new Set([activeProjectId]);
let overviewSignature = '';
let editedTaskId;
let editorTrigger;
let editorFocusAfterClose;
let clockInterval;
const clocks = new Map();

function validTaskList(items) {
  return Array.isArray(items) && items.every((task) => task
    && typeof task.id === 'string' && task.id.length > 0
    && typeof task.name === 'string' && task.name.trim().length > 0
    && !minutesError(task.minutes));
}

function copyProject(project) {
  return {
    id: project.id,
    name: project.name,
    tasks: project.tasks.map(({ id, name, minutes }) => ({ id, name, minutes })),
  };
}

function loadProjects() {
  const defaults = seedProjects.map(copyProject);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const valid = Array.isArray(saved) && saved.length > 0 && saved.every((project) => project
      && typeof project.id === 'string' && project.id.length > 0
      && typeof project.name === 'string' && project.name.trim().length > 0
      && validTaskList(project.tasks));
    if (valid) {
      const taskIds = saved.flatMap((project) => project.tasks.map((task) => task.id));
      const uniqueIds = new Set(saved.map((project) => project.id)).size === saved.length
        && new Set(taskIds).size === taskIds.length;
      if (uniqueIds) {
        const restored = saved.map(copyProject);
        savedProjectsSnapshot = JSON.stringify(restored);
        for (const project of defaults) {
          if (!restored.some((item) => item.id === project.id)) restored.push(project);
        }
        return restored;
      }
    }
  } catch {
    // Continue with the older draft or the demo when storage is unavailable.
  }
  try {
    const legacy = JSON.parse(localStorage.getItem(legacyStorageKey));
    const otherIds = new Set(defaults.slice(1).flatMap((project) => project.tasks.map((task) => task.id)));
    if (validTaskList(legacy) && new Set(legacy.map((task) => task.id)).size === legacy.length
      && legacy.every((task) => !otherIds.has(task.id))) {
      defaults[0].tasks = legacy.map(({ id, name, minutes }) => ({ id, name, minutes }));
    }
  } catch {
    // Drafts remain editable in memory if the browser blocks localStorage.
  }
  return defaults;
}

function minutesError(minutes) {
  if (!Number.isInteger(minutes) || minutes < 1) return 'Укажи целое число от 1 до 119';
  if (minutes >= 120) return 'Нужно меньше 2 ч';
  return '';
}

function minutesLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} мин`;
  return rest === 0 ? `${hours} ч` : `${hours} ч ${rest} мин`;
}

function updateText(node, value) {
  if (node && node.textContent !== value) node.textContent = value;
}

function getActiveProject() {
  return projects.find((project) => project.id === activeProjectId);
}

function preferredTaskId(project) {
  const remembered = selectedTasks.get(project.id);
  return project.tasks.find((task) => task.id === remembered && !minutesError(task.minutes))?.id
    ?? project.tasks.find((task) => !minutesError(task.minutes) && clocks.get(task.id)?.state !== 'done')?.id
    ?? project.tasks.find((task) => !minutesError(task.minutes))?.id;
}

function renderProjectHeading() {
  const project = getActiveProject();
  updateText(byId('tasks-title'), project.name);
  document.querySelectorAll('.parent-title').forEach((node) => updateText(node, project.name));
  document.title = `Баланс · ${workspace.dataset.view === 'today' ? 'Сегодня' : project.name}`;
}

function projectTaskModels(project) {
  const rememberedId = selectedTasks.get(project.id);
  const ready = project.tasks.filter((task) => !minutesError(task.minutes)
    && (!clocks.has(task.id) || clocks.get(task.id).state === 'ready'));
  const current = project.tasks.find((task) => clocks.get(task.id)?.state === 'running')
    ?? project.tasks.find((task) => task.id === rememberedId && clocks.get(task.id)?.state === 'paused')
    ?? project.tasks.find((task) => clocks.get(task.id)?.state === 'paused');
  const selectedReady = ready.find((task) => task.id === rememberedId);
  const anchor = current ?? project.tasks.find((task) => task.id === rememberedId);
  const anchorIndex = project.tasks.indexOf(anchor);
  const next = selectedReady
    ?? ready.find((task) => project.tasks.indexOf(task) > anchorIndex)
    ?? ready[0];
  const rank = { done: 0, running: 1, paused: 2, next: 3, later: 4 };

  // Sorting is only a view concern: the saved project keeps its intended sequence.
  return project.tasks.map((task, index) => {
    const clockState = clocks.get(task.id)?.state;
    const state = clockState === 'done' || clockState === 'running' || clockState === 'paused'
      ? clockState : task === next ? 'next' : 'later';
    return { id: task.id, name: task.name, minutes: task.minutes, state, index };
  }).sort((a, b) => rank[a.state] - rank[b.state] || a.index - b.index);
}

function reconcileChildOrder(container, nodes) {
  const focused = document.activeElement;
  for (const [index, node] of nodes.entries()) {
    const before = container.children[index] ?? null;
    if (before === node) continue;
    // moveBefore preserves focus where available; the fallback restores it below.
    if (container.moveBefore && node.parentNode === container && container.isConnected) {
      container.moveBefore(node, before);
    } else {
      container.insertBefore(node, before);
    }
  }
  if (focused?.isConnected && document.activeElement !== focused && focused.getClientRects().length) {
    focused.focus({ preventScroll: true });
  }
}

function takeTaskIntoWork(projectId, taskId) {
  const project = projects.find((item) => item.id === projectId);
  const task = project?.tasks.find((item) => item.id === taskId);
  if (!task || minutesError(task.minutes) || clocks.get(task.id)?.state === 'done') return;
  expandedProjects.add(projectId);
  selectProject(projectId, false);
  openTask(task);
  const clock = getClock(task);
  // Returning to an already running timer must not restart its current interval.
  if (clock.state === 'ready' || clock.state === 'paused') startClock(clock);
}

function renderOverview() {
  const overviewList = byId('overview-list');
  const template = byId('project-card-template');
  const taskTemplate = byId('today-task-template');
  if (!overviewList || !template || !taskTemplate) return;

  const completed = (project) => project.tasks.length > 0
    && project.tasks.every((task) => clocks.get(task.id)?.state === 'done');
  const selectedIndex = projects.findIndex((project) => project.id === activeProjectId);
  const following = [...projects.slice(selectedIndex + 1), ...projects.slice(0, selectedIndex)];
  const nextProject = following.find((project) => project.tasks.length > 0 && !completed(project));
  const models = projects.map((project) => {
    const total = project.tasks.length;
    const done = project.tasks.filter((task) => clocks.get(task.id)?.state === 'done').length;
    const workState = project.tasks.some((task) => clocks.get(task.id)?.state === 'running') ? 'running'
      : project.tasks.some((task) => clocks.get(task.id)?.state === 'paused') ? 'paused' : '';
    const state = completed(project) ? 'done' : project.id === activeProjectId || workState === 'running' ? 'active'
      : project === nextProject ? 'next' : 'later';
    return {
      id: project.id,
      name: project.name,
      state,
      workState,
      meta: total ? `${done} из ${total} готово` : 'Пока без подзадач',
      selected: project.id === activeProjectId,
      expanded: expandedProjects.has(project.id),
      tasks: projectTaskModels(project),
    };
  });
  const signature = JSON.stringify(models);
  if (signature === overviewSignature) return;
  overviewSignature = signature;

  const cards = [...overviewList.querySelectorAll(':scope > .project-group')];
  const rebuild = cards.length !== models.length
    || cards.some((card, index) => card.dataset.projectId !== models[index].id);
  if (rebuild) {
    const focusedId = document.activeElement?.closest('.project-group')?.dataset.projectId;
    unobserveDrawnOutlines(overviewList);
    const newCards = models.map((model, index) => {
      const card = template.content.firstElementChild.cloneNode(true);
      card.dataset.projectId = model.id;
      const tag = card.querySelector('.project-tag');
      tag.id = `today-project-${index}`;
      card.setAttribute('aria-labelledby', tag.id);
      const content = card.querySelector('.project-content');
      content.id = `today-steps-${index}`;
      tag.setAttribute('aria-controls', content.id);
      tag.addEventListener('click', () => {
        if (expandedProjects.has(model.id)) expandedProjects.delete(model.id);
        else expandedProjects.add(model.id);
        renderOverview();
      });
      const open = card.querySelector('.project-open');
      open.href = `#tasks/${model.id}`;
      open.addEventListener('click', (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectProject(model.id);
      });
      return card;
    });
    overviewList.replaceChildren(...newCards);
    if (focusedId && !byId('overview').hidden) {
      newCards.find((card) => card.dataset.projectId === focusedId)?.querySelector('.project-tag').focus({ preventScroll: true });
    }
  }
  for (const [index, card] of [...overviewList.children].entries()) {
    const model = models[index];
    card.dataset.projectState = model.state;
    card.toggleAttribute('data-selected', model.selected);
    card.toggleAttribute('data-expanded', model.expanded);
    card.dataset.workState = model.workState;
    const tag = card.querySelector('.project-tag');
    tag.setAttribute('aria-expanded', String(model.expanded));
    card.querySelector('.project-content').hidden = !model.expanded;
    card.querySelector('.project-complete').toggleAttribute('hidden', model.state !== 'done');
    updateText(card.querySelector('.project-name'), model.name);
    updateText(card.querySelector('.project-meta'), model.meta);
    const workHeading = card.querySelector('.project-work-heading');
    if (workHeading) workHeading.hidden = true;

    const taskList = card.querySelector('.today-tasks');
    const existing = new Map([...taskList.children].map((button) => [button.dataset.taskId, button]));
    const wantedIds = new Set(model.tasks.map((task) => task.id));
    for (const [id, button] of existing) {
      if (!wantedIds.has(id)) {
        unobserveDrawnOutlines(button);
        button.remove();
      }
    }
    const taskButtons = model.tasks.map((task) => {
      let button = existing.get(task.id);
      if (!button) {
        button = taskTemplate.content.firstElementChild.cloneNode(true);
        button.dataset.taskId = task.id;
        button.addEventListener('click', () => {
          const project = projects.find((item) => item.id === model.id);
          const currentTask = project?.tasks.find((item) => item.id === task.id);
          if (!currentTask) return;
          if (clocks.get(task.id)?.state === 'done') {
            selectProject(model.id, false);
            openTask(currentTask);
          } else {
            takeTaskIntoWork(model.id, task.id);
          }
        });
      }
      const done = task.state === 'done';
      const action = task.state === 'running' ? 'К таймеру'
        : task.state === 'paused' ? 'Продолжить' : 'Взять в работу';
      button.dataset.taskState = task.state;
      button.setAttribute('aria-label', `${taskStates[task.state].label}. ${done ? 'Открыть' : action}: ${task.name}, ${minutesLabel(task.minutes)}`);
      const tab = button.querySelector('.today-task-tab');
      tab.hidden = task.state === 'later';
      updateText(tab, task.state === 'later' ? '' : taskStates[task.state].label);
      updateText(button.querySelector('.today-task-name'), task.name);
      button.querySelector('.today-task-check').toggleAttribute('hidden', !done);
      button.querySelector('.today-task-action').hidden = done;
      updateText(button.querySelector('.today-task-action-label'), action);
      button.querySelector('.today-task-action use').setAttribute('href', '#play');
      button.querySelector('.today-task-duration').dateTime = `PT${task.minutes}M`;
      updateText(button.querySelector('.today-task-minutes'), minutesLabel(task.minutes));
      return button;
    });
    reconcileChildOrder(taskList, taskButtons);
    const empty = card.querySelector('.project-empty');
    empty.hidden = model.tasks.length > 0;
    updateText(empty, 'Добавь первый маленький шаг.');
  }
  observeDrawnOutlines(overviewList);
}

function selectProject(projectId, shouldNavigate = true) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return;
  expandedProjects.add(projectId);
  if (projectId !== activeProjectId) {
    const currentTask = getActiveTask();
    const currentClock = currentTask && clocks.get(currentTask.id);
    if (currentClock?.state === 'running') stopClock(currentClock, 'paused', currentTask.minutes * 60_000);
    selectedTasks.set(activeProjectId, activeTaskId);
    activeProjectId = projectId;
    tasks = project.tasks;
    activeTaskId = preferredTaskId(project);
    selectedTasks.set(activeProjectId, activeTaskId);
    renderProjectHeading();
    renderTasks();
    renderTimer();
  }
  if (shouldNavigate) navigate('tasks');
}

function fadeControlInk(ink) {
  ink.dataset.retiring = '';
  const fade = ink.animate([{ opacity: getComputedStyle(ink).opacity }, { opacity: 0 }], {
    duration: 110,
    easing: 'ease-out',
    fill: 'forwards',
  });
  const removeInk = () => ink.remove();
  fade.finished.then(removeInk, removeInk);
}

function playControlInk(control) {
  if (reducedMotion.matches || !control?.isConnected || control.matches(':disabled')) return;
  if (control.querySelector('input:disabled')) return;
  const surface = control.closest('.task-row') ?? control;
  const previous = surface.querySelector(':scope > .control-ink:not([data-retiring])');

  const ink = controlInkTemplate.content.firstElementChild.cloneNode(true);
  surface.append(ink);
  const [fade] = ink.getAnimations();
  if (!fade) {
    ink.remove();
    return;
  }
  if (previous) fadeControlInk(previous);
  const removeInk = () => ink.remove();
  fade.finished.then(removeInk, removeInk);
}

function updateTaskStates() {
  const models = projectTaskModels(getActiveProject());
  const rowsById = new Map([...list.children].map((row) => [row.dataset.taskId, row]));
  const orderedRows = [];
  for (const task of models) {
    const row = rowsById.get(task.id);
    if (!row) continue;
    orderedRows.push(row);
    const surface = row.firstElementChild;
    const selected = task.id === activeTaskId;
    surface.toggleAttribute('data-selected', selected);
    if (selected) row.setAttribute('aria-current', 'step');
    else row.removeAttribute('aria-current');
    if (surface.hasAttribute('data-invalid')) continue;

    if (surface.dataset.taskState === task.state) continue;
    surface.dataset.taskState = task.state;
    const { label, icon } = taskStates[task.state];
    const status = row.querySelector('.task-status');
    updateText(status, label);
    status.hidden = false;
    row.querySelector('.task-state-icon use').setAttribute('href', icon);
  }
  reconcileChildOrder(list, orderedRows);
  renderOverview();
}

function renderSaveState() {
  const dirty = JSON.stringify(projects) !== savedProjectsSnapshot;
  const invalid = projects.some((project) => project.tasks.some((task) => Boolean(minutesError(task.minutes))));
  const state = invalid || saveFailed ? 'error' : dirty ? 'dirty' : 'saved';
  saveButton.disabled = invalid || !dirty;
  saveButton.dataset.state = state;
  if (state !== 'saved') saveButton.removeAttribute('data-save-feedback');
  updateText(saveLabel, saveFailed ? 'Повторить сохранение' : dirty ? 'Сохранить' : 'Сохранено');
  const feedback = byId('save-status');
  feedback.dataset.state = state;
  updateText(feedback, invalid ? 'Проверь длительность подзадач'
    : saveFailed ? 'Не удалось сохранить. Попробуй ещё раз'
      : dirty ? 'Изменения пока не сохранены' : 'Сохранено в этом браузере');
}

function renderTasks() {
  const rows = tasks.map((task) => {
    const row = byId('task-row-template').content.firstElementChild.cloneNode(true);
    const open = row.querySelector('.task-open');
    const edit = row.querySelector('.task-edit');
    const error = row.querySelector('.task-error');
    const message = minutesError(task.minutes);
    const surface = row.querySelector('.task-row');
    row.dataset.taskId = task.id;
    row.querySelector('.task-name').textContent = task.name;
    const duration = row.querySelector('.minutes');
    duration.dateTime = `PT${task.minutes}M`;
    duration.querySelector('.minutes-value').textContent = minutesLabel(task.minutes);
    edit.setAttribute('aria-label', `Редактировать «${task.name}»`);
    surface.toggleAttribute('data-invalid', Boolean(message));
    if (message) {
      row.querySelector('.task-state-icon use').setAttribute('href', '#alert');
      error.id = `duration-error-${task.id}`;
      error.hidden = false;
      error.lastElementChild.textContent = message;
      open.setAttribute('aria-describedby', error.id);
    } else {
      surface.dataset.hoverEffect = 'hatch';
    }
    open.addEventListener('click', () => openTask(task));
    edit.addEventListener('click', () => openEditor(task));
    return row;
  });
  unobserveDrawnOutlines(list);
  list.replaceChildren(...rows);
  updateTaskStates();
  observeDrawnOutlines(list);
  renderSaveState();
  if (byId('tasks-empty')) byId('tasks-empty').hidden = tasks.length > 0;
  byId('open-timer').hidden = tasks.every((task) => minutesError(task.minutes));
}

function openEditor(task) {
  editorTrigger = document.activeElement;
  editorFocusAfterClose = null;
  editedTaskId = task?.id;
  byId('editor-title').textContent = task ? 'Редактировать подзадачу' : 'Новая подзадача';
  nameInput.value = task?.name ?? '';
  showNameError(false);
  minutesInput.value = task?.minutes ?? '';
  byId('delete-task').hidden = !task;
  const error = task ? minutesError(task.minutes) : '';
  showMinutesFeedback(error);
  editor.showModal();
  if (error) {
    minutesInput.focus();
    minutesInput.select();
  } else {
    nameInput.focus();
    nameInput.setSelectionRange(nameInput.value.length, nameInput.value.length);
  }
}

function restoreEditorFocus() {
  let target = editorFocusAfterClose ?? editorTrigger;
  const menu = target?.closest('.options');
  if (menu && !menu.open) target = menu.querySelector('summary');
  if (!target?.isConnected || !target.getClientRects().length) {
    target = workspace.dataset.view === 'timer' && !wideLayout.matches
      ? byId(getActiveTask() ? 'pause-timer' : 'timer-empty-add')
      : byId('add-task');
  }
  target?.focus({ preventScroll: true });
  editorTrigger = null;
  editorFocusAfterClose = null;
}

function showNameError(invalid) {
  byId('name-feedback').hidden = !invalid;
  nameInput.setAttribute('aria-invalid', String(invalid));
  if (invalid) nameInput.setAttribute('aria-describedby', 'name-feedback');
  else nameInput.removeAttribute('aria-describedby');
}

function showMinutesFeedback(message) {
  const feedback = byId('minutes-feedback');
  const minutes = minutesInput.valueAsNumber;
  feedback.textContent = message || (minutes >= 60 ? minutesLabel(minutes) : 'От 1 до 119 минут');
  feedback.toggleAttribute('data-error', Boolean(message));
  minutesInput.setAttribute('aria-invalid', String(Boolean(message)));
}

function markDraftChanged() {
  saveFailed = false;
  renderTasks();
}

function getActiveTask() {
  return tasks.find((task) => task.id === activeTaskId);
}

function getClock(task) {
  if (!task) return null;
  let clock = clocks.get(task.id);
  if (!clock) {
    clock = { state: 'ready', elapsed: 0, startedAt: 0 };
    clocks.set(task.id, clock);
  }
  return clock;
}

function usedTime(clock) {
  return clock.elapsed + (clock.state === 'running' ? performance.now() - clock.startedAt : 0);
}

function stopClock(clock, state, limit) {
  if (!clock) return;
  clock.elapsed = Math.min(usedTime(clock), limit);
  clock.state = state;
  clearInterval(clockInterval);
}

function startClock(clock) {
  if (!clock) return;
  clock.state = 'running';
  clock.startedAt = performance.now();
  clearInterval(clockInterval);
  clockInterval = setInterval(renderTimer, 200);
  renderTimer();
  updateTaskStates();
}

function finishClock(clock, limit) {
  if (!clock || (clock.state !== 'running' && clock.state !== 'paused')) return;
  stopClock(clock, 'done', limit);
  updateTaskStates();
}

function showTimerState(state) {
  const labels = {
    ready: ['Готово к запуску', 'Начать', '#play'],
    running: ['В работе', 'Пауза', '#pause'],
    paused: ['На паузе', 'Продолжить', '#play'],
    done: ['Завершено', 'Заново', '#play'],
  };
  const [status, pause, icon] = labels[state];
  timerStatus.dataset.state = state;
  byId('timer-field').dataset.state = state;
  updateText(statusLabel, status);
  updateText(pauseLabel, pause);
  updateText(finishLabel, state === 'done' ? 'К списку' : 'Завершить');
  byId('finish-timer').disabled = state === 'ready';
  const statusIcon = { ready: '#play', running: '#play', paused: '#pause', done: '#check' };
  byId('status-icon').setAttribute('href', statusIcon[state]);
  byId('pause-icon').setAttribute('href', icon);
  byId('finish-icon').setAttribute('href', state === 'done' ? '#arrow' : '#check');
}

function renderTimer() {
  const task = getActiveTask();
  const vacant = !task;
  for (const id of ['timer-field', 'timer-actions', 'timer-status', 'restart-timer']) byId(id).hidden = vacant;
  byId('timer-empty').hidden = !vacant;
  if (!task) {
    updateText(timerTitle, 'Таймер');
    byId('timer-field').dataset.state = 'empty';
    return;
  }

  const clock = getClock(task);
  const limit = task.minutes * 60_000;
  const secondsLeft = Math.max(0, Math.ceil((limit - usedTime(clock)) / 1000));
  if (secondsLeft === 0 && clock.state !== 'done') finishClock(clock, limit);
  updateText(timerTitle, task.name);
  remaining.toggleAttribute('data-three-minute-digits', secondsLeft >= 100 * 60);
  updateText(remaining, `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`);
  updateText(byId('timer-total'), `Из ${minutesLabel(task.minutes)}`);
  if (timerStatus.dataset.state !== clock.state || byId('timer-field').dataset.state !== clock.state) showTimerState(clock.state);
  byId('finish-timer').disabled = clock.state === 'ready';
}

function openTask(task) {
  if (!task) return;
  if (minutesError(task.minutes)) {
    openEditor(task);
    return;
  }
  const current = getActiveTask();
  if (current && current.id !== task.id) {
    const currentClock = getClock(current);
    if (currentClock.state === 'running') stopClock(currentClock, 'paused', current.minutes * 60_000);
  }
  activeTaskId = task.id;
  selectedTasks.set(activeProjectId, activeTaskId);
  renderTimer();
  updateTaskStates();
  navigate('timer');
}

function resetTimer() {
  const task = getActiveTask();
  if (!task) return;
  const clock = getClock(task);
  clock.elapsed = 0;
  startClock(clock);
}

function navigate(view) {
  if (location.hash === `#${view}`) {
    renderRoute(true);
  } else {
    location.hash = view;
  }
}

function renderRoute(focusHeading) {
  const [fragment, routeProjectId] = location.hash.slice(1).split('/');
  if (routeProjectId && routeProjectId !== activeProjectId) selectProject(routeProjectId, false);
  const view = fragment === 'timer' || fragment === 'today' ? fragment : 'tasks';
  workspace.dataset.view = view;
  byId('overview').hidden = view !== 'today';
  byId('task-details').hidden = view === 'today';
  byId('overview-link').hidden = view === 'today';
  byId('overview-link').parentNode.querySelector('.options').hidden = view === 'today';
  document.querySelectorAll('.options[open]').forEach((menu) => { menu.open = false; });
  renderProjectHeading();
  if (view === 'today') renderOverview();
  if (focusHeading) {
    const titleId = view === 'timer' ? 'timer-title' : `${view}-title`;
    byId(titleId).focus({ preventScroll: true });
    if (!wideLayout.matches) window.scrollTo(0, 0);
  }
}

window.addEventListener('hashchange', () => renderRoute(true));
wideLayout.addEventListener('change', () => renderRoute(false));
document.addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.button === 0) playControlInk(event.target.closest(controlSelector));
});
document.addEventListener('click', (event) => {
  document.querySelectorAll('.options[open]').forEach((menu) => {
    const action = event.target.closest('.menu a, .menu button');
    if (!menu.contains(event.target) || action) {
      menu.open = false;
      if (action?.tagName === 'BUTTON' && !editor.open && menu.contains(document.activeElement)) {
        menu.querySelector('summary').focus({ preventScroll: true });
      }
    }
  });
  if (event.detail === 0) playControlInk(event.target.closest(controlSelector));
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || editor.open) return;
  const menus = [...document.querySelectorAll('.options[open]')];
  if (!menus.length) return;
  event.preventDefault();
  const focusedMenu = menus.find((menu) => menu.contains(document.activeElement)) ?? menus[0];
  menus.forEach((menu) => { menu.open = false; });
  focusedMenu.querySelector('summary')?.focus();
});

for (const id of ['add-task', 'menu-add']) byId(id).addEventListener('click', () => openEditor());
byId('timer-empty-add')?.addEventListener('click', () => openEditor());
byId('cancel-edit').addEventListener('click', () => editor.close());
byId('editor-close')?.addEventListener('click', () => editor.close());
editor.addEventListener('close', restoreEditorFocus);
nameInput.addEventListener('input', () => showNameError(false));
minutesInput.addEventListener('input', () => {
  const hasValue = minutesInput.value !== '' || minutesInput.validity.badInput;
  showMinutesFeedback(hasValue ? minutesError(minutesInput.valueAsNumber) : '');
});
byId('edit-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const minutes = minutesInput.valueAsNumber;
  const message = minutesError(minutes);
  showMinutesFeedback(message);
  showNameError(!name);
  if (!name) {
    nameInput.focus();
    return;
  }
  if (message) {
    minutesInput.focus();
    return;
  }
  const task = tasks.find((item) => item.id === editedTaskId);
  if (task) {
    if (task.minutes !== minutes) {
      clocks.delete(task.id);
      if (task.id === activeTaskId) {
        clearInterval(clockInterval);
      }
    }
    Object.assign(task, { name, minutes });
  } else {
    tasks.push({ id: `${activeProjectId}-${crypto.randomUUID()}`, name, minutes });
  }
  activeTaskId ??= tasks.find((item) => !minutesError(item.minutes))?.id;
  selectedTasks.set(activeProjectId, activeTaskId);
  markDraftChanged();
  renderTimer();
  editorFocusAfterClose = task
    ? [...list.children].find((row) => row.dataset.taskId === task.id)?.querySelector('.task-edit')
    : byId('add-task');
  editor.close();
});
byId('delete-task').addEventListener('click', () => {
  const index = tasks.findIndex((task) => task.id === editedTaskId);
  if (index !== -1) tasks.splice(index, 1);
  clocks.delete(editedTaskId);
  if (editedTaskId === activeTaskId) {
    clearInterval(clockInterval);
    activeTaskId = preferredTaskId(getActiveProject());
  }
  selectedTasks.set(activeProjectId, activeTaskId);
  markDraftChanged();
  renderTimer();
  editorFocusAfterClose = byId('add-task');
  editor.close();
});
saveButton.addEventListener('click', () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(projects));
    savedProjectsSnapshot = JSON.stringify(projects);
    saveFailed = false;
    saveButton.setAttribute('data-save-feedback', '');
  } catch {
    saveFailed = true;
  }
  renderSaveState();
});
byId('pause-timer').addEventListener('click', () => {
  const task = getActiveTask();
  if (!task) return;
  const clock = getClock(task);
  if (clock.state === 'running') {
    stopClock(clock, 'paused', task.minutes * 60_000);
    renderTimer();
    updateTaskStates();
  } else if (clock.state === 'done') {
    resetTimer();
  } else {
    startClock(clock);
  }
});
byId('finish-timer').addEventListener('click', () => {
  const task = getActiveTask();
  if (!task) return;
  const clock = getClock(task);
  if (clock.state === 'done') {
    navigate('tasks');
  } else {
    finishClock(clock, task.minutes * 60_000);
    renderTimer();
  }
});
byId('restart-timer').addEventListener('click', resetTimer);

renderTasks();
renderTimer();
renderRoute(false);
observeDrawnOutlines(document);
