const mapElement = document.querySelector('#field-map');
const atlasFilters = document.querySelector('.atlas-filters');
const status = document.querySelector('#atlas-status');
const rows = new Map([...document.querySelectorAll('[data-site]')].map((row) => [row.dataset.site, row]));
const markers = new Map();
const dashboard = document.querySelector('#dashboard-selection');
const siteSelect = document.querySelector('#dashboard-site');
const fieldworkSites = new Map(atlasData.sites.map((site) => [site.id, site]));
const initialBounds = [[33.67, 35.49], [34.74, 36.38]];
const map = L.map(mapElement, {
  maxBounds: [[32.7, 32.1], [35.7, 37]],
  minZoom: 6,
  maxZoom: 14,
  scrollWheelZoom: false,
  zoomSnap: 0.25,
});
const attribution = 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / AWS Open Data</a> · <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a>';
L.imageOverlay('./assets/fieldwork-relief.jpg', atlasData.overview, { attribution }).addTo(map);
L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
map.fitBounds(initialBounds, { padding: [18, 18] });

const overviewControl = L.control({ position: 'topright' });
overviewControl.onAdd = () => {
  const container = L.DomUtil.create('div', 'leaflet-bar map-navigation');
  for (const [label, bounds] of [['Lebanon', initialBounds], ['Regional view', atlasData.overview]]) {
    const button = L.DomUtil.create('button', '', container);
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => map.fitBounds(bounds, { padding: [18, 18] }));
  }
  L.DomEvent.disableClickPropagation(container);
  return container;
};
overviewControl.addTo(map);

function showDetails(site) {
  if (dashboard) {
    siteSelect.value = site.id;
    dashboard.querySelector('#dashboard-site-meta').textContent = [site.place, site.date].join(' · ');
    dashboard.querySelector('#dashboard-site-team').textContent = site.with;
    dashboard.querySelector('#dashboard-site-work').textContent = site.work;
    const link = dashboard.querySelector('#dashboard-site-link');
    link.hidden = !site.case;
    if (site.case) link.href = './projects/' + site.case + '.html';
    else link.removeAttribute('href');
    return;
  }

  for (const row of rows.values()) {
    const selected = row.dataset.site === site.id;
    row.classList.toggle('selected', selected);
    row.querySelector('details').open = selected;
  }
  status.textContent = site.name + ' selected';
}

for (const site of atlasData.sites) {
  const row = rows.get(site.id);
  if (!site.point) continue;

  const icon = L.divIcon({
    className: 'field-pin ' + atlasData.categories[site.category],
    html: '<span aria-hidden="true"></span>',
    iconSize: [25, 25],
    iconAnchor: [12, 12],
  });
  const marker = L.marker(site.point, { icon, title: site.name, alt: site.name, riseOnHover: true }).addTo(map);
  marker.getElement().setAttribute('aria-label', site.name + ', ' + site.place);
  const popup = document.createElement('div');
  const title = document.createElement('strong');
  const collaborator = document.createElement('p');
  title.textContent = site.name;
  collaborator.textContent = site.with;
  popup.append(title, collaborator);
  marker.bindPopup(popup);
  marker.on('click', () => showDetails(site));
  markers.set(site.id, marker);
  if (row) {
    row.querySelector('summary').addEventListener('click', (event) => {
      if (row.querySelector('details').open) return;
      event.preventDefault();
      openSite(site);
    });
  }
}

function openSite(site) {
  showDetails(site);
  if (!site.point) {
    map.closePopup();
    return;
  }
  if (!map.getBounds().pad(-0.08).contains(site.point)) map.setView(site.point, 9);
  markers.get(site.id).openPopup();
}

if (dashboard) {
  for (const site of atlasData.sites) {
    siteSelect.add(new Option(site.name, site.id));
  }
  siteSelect.addEventListener('change', () => openSite(fieldworkSites.get(siteSelect.value)));
  showDetails(atlasData.sites[0]);
  dashboard.hidden = false;
  map.invalidateSize({ pan: false });
  map.fitBounds(initialBounds, { padding: [18, 18] });
  new ResizeObserver(() => map.invalidateSize({ pan: false })).observe(mapElement);
}

if (atlasFilters) {
  atlasFilters.hidden = false;
  atlasFilters.addEventListener('click', (event) => {
    const control = event.target.closest('[data-atlas-filter]');
    if (!control) return;
    const category = control.dataset.atlasFilter;
    const visible = atlasData.sites.filter((site) => category === 'all' || category === site.category);

    for (const button of atlasFilters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === control));
    }
    for (const site of atlasData.sites) {
      const show = visible.includes(site);
      rows.get(site.id).hidden = !show;
      const marker = markers.get(site.id);
      if (marker && show && !map.hasLayer(marker)) marker.addTo(map);
      if (marker && !show && map.hasLayer(marker)) marker.remove();
    }
    const points = visible.filter((site) => site.point).map((site) => site.point);
    if (category === 'all') map.fitBounds(initialBounds, { padding: [18, 18] });
    else if (points.length) map.fitBounds(points, { padding: [30, 30], maxZoom: 9 });
    status.textContent = visible.length + (visible.length === 1 ? ' entry' : ' entries');
  });
}

for (const [text, point, style] of [
  ['Mediterranean Sea', [34.17, 35.14], 'sea'],
  ['Lebanon', [33.93, 36.10], 'country'],
  ['Tripoli', [34.51, 35.88], 'town'],
  ['Beirut', [33.89, 35.51], 'town'],
  ['Cyprus', [34.94, 33.20], 'country'],
]) {
  L.marker(point, {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({ className: 'atlas-place ' + style, html: text, iconSize: [0, 0] }),
  }).addTo(map);
}
