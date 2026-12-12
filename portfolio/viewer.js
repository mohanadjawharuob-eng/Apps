const MODEL_ID = '77f43c20e9934a54a22ba0177142ca3b';
const VIEWER_SCRIPT = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
const stage = document.querySelector('#model-stage');
const poster = document.querySelector('#model-poster');
const launch = document.querySelector('#load-model');
const tools = document.querySelector('#view-tools');
const status = document.querySelector('#viewer-status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let pending = false;
let viewer;
let initialCamera;

function loadViewerScript() {
  if (window.Sketchfab) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(fail, 12000);

    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('Viewer script unavailable'));
    }

    script.src = VIEWER_SCRIPT;
    script.onload = () => {
      if (!window.Sketchfab) {
        fail();
        return;
      }
      window.clearTimeout(timeout);
      resolve();
    };
    script.onerror = fail;
    document.head.append(script);
  });
}

function startViewer(frame) {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('Viewer timed out')), 25000);
    new window.Sketchfab(frame).init(MODEL_ID, {
      ui_infos: 0,
      success(api) {
        api.addEventListener('viewerready', () => {
          window.clearTimeout(timeout);
          resolve(api);
        });
        api.start();
      },
      error() {
        window.clearTimeout(timeout);
        reject(new Error('Viewer unavailable'));
      },
    });
  });
}

function setStatus(message) {
  status.hidden = false;
  status.textContent = message;
}

launch.addEventListener('click', async (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (pending || viewer) return;
  pending = true;
  launch.setAttribute('aria-disabled', 'true');
  launch.textContent = 'Loading 3D model…';
  setStatus('Loading the Sketchfab viewer…');

  const frame = document.createElement('iframe');
  frame.title = 'Interactive 3D model of Hammam al-Jadid';
  frame.allow = 'autoplay; fullscreen; xr-spatial-tracking';
  frame.allowFullscreen = true;
  frame.tabIndex = -1;

  try {
    await loadViewerScript();
    stage.prepend(frame);
    viewer = await startViewer(frame);
    const moveFocus = document.activeElement === launch;
    frame.removeAttribute('tabindex');
    poster.hidden = true;
    setStatus('Drag to rotate the model. Scroll, pinch, or use the controls to zoom.');
    if (moveFocus) frame.focus();
    viewer.getCameraLookAt((error, camera) => {
      if (error) return;
      initialCamera = camera;
      tools.hidden = false;
    });
  } catch {
    frame.remove();
    launch.removeAttribute('aria-disabled');
    launch.textContent = 'Retry 3D viewer';
    setStatus('The embedded viewer could not load. Try again or open the model on Sketchfab below.');
  } finally {
    pending = false;
  }
});

tools.addEventListener('click', (event) => {
  const button = event.target.closest('[data-view]');
  if (!button || !viewer || !initialCamera) return;
  const duration = reducedMotion.matches ? 0 : 0.35;

  if (button.dataset.view === 'reset') {
    viewer.setCameraLookAt(initialCamera.position, initialCamera.target, duration);
    return;
  }

  viewer.getCameraLookAt((error, camera) => {
    if (error) return;
    const scale = button.dataset.view === 'in' ? 0.8 : 1.25;
    const position = camera.position.map((coordinate, index) => {
      const target = camera.target[index];
      return target + (coordinate - target) * scale;
    });
    viewer.setCameraLookAt(position, camera.target, duration);
  });
});
