const filters = document.querySelector('.filters');
if (filters) {
  const projects = [...document.querySelectorAll('[data-category]')];
  const filterStatus = document.querySelector('#filter-status');
  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;

    const category = button.dataset.filter;
    for (const choice of filters.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    for (const project of projects) {
      project.hidden = category !== 'all' && !project.dataset.category.split(' ').includes(category);
    }
    const count = projects.filter((project) => !project.hidden).length;
    filterStatus.textContent = `${count} ${count === 1 ? 'project' : 'projects'} shown.`;
  });
}
