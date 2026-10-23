(() => {
  const h = React.createElement;
  const inlineHandlers = new Map();
  const currentMarkup = () => window.LEARNEASY_RENDERED_HTML || '';
  const eventNames = {
    click: 'onClick', input: 'onInput', change: 'onChange', keydown: 'onKeyDown', keyup: 'onKeyUp',
    keypress: 'onKeyPress', submit: 'onSubmit', focus: 'onFocus', blur: 'onBlur', mouseenter: 'onMouseEnter',
    mouseleave: 'onMouseLeave', mouseover: 'onMouseOver', mouseout: 'onMouseOut'
  };

  const attributeNames = {
    class: 'className', for: 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan',
    maxlength: 'maxLength', minlength: 'minLength', readonly: 'readOnly', contenteditable: 'contentEditable',
    autofocus: 'autoFocus', autocomplete: 'autoComplete', crossorigin: 'crossOrigin',
    'stroke-width': 'strokeWidth', 'stroke-dasharray': 'strokeDasharray', 'stroke-dashoffset': 'strokeDashoffset',
    'fill-rule': 'fillRule', 'clip-rule': 'clipRule', 'text-anchor': 'textAnchor',
    'dominant-baseline': 'dominantBaseline', viewbox: 'viewBox', 'xlink:href': 'xlinkHref'
  };
  const booleanAttributes = new Set([
    'allowfullscreen', 'async', 'autofocus', 'autoplay', 'checked', 'controls', 'default', 'defer', 'disabled',
    'formnovalidate', 'hidden', 'inert', 'ismap', 'loop', 'multiple', 'muted', 'nomodule', 'novalidate',
    'open', 'playsinline', 'readonly', 'required', 'reversed', 'selected'
  ]);

  function styleValue(value) {
    const styleNode = document.createElement('span');
    styleNode.setAttribute('style', value);
    const result = {};
    for (let i = 0; i < styleNode.style.length; i += 1) {
      const property = styleNode.style[i];
      const key = property.startsWith('--') ? property : property.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      result[key] = styleNode.style.getPropertyValue(property).trim();
    }
    return result;
  }

  function eventHandler(source) {
    let handler = inlineHandlers.get(source);
    if (!handler) {
      const execute = new Function('event', `with (this) { ${source} }`);
      handler = function runLegacyInteraction(event) { return execute.call(event.currentTarget, event); };
      inlineHandlers.set(source, handler);
    }
    return handler;
  }

  function toReact(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT') return null;
    const props = {};
    for (const attribute of node.attributes) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value;
      if (name === 'style') props.style = styleValue(value);
      else if (name.startsWith('on')) props[eventNames[name.slice(2)] || `on${name.slice(2, 3).toUpperCase()}${name.slice(3)}`] = eventHandler(value);
      else if (booleanAttributes.has(name)) props[attributeNames[name] || name] = true;
      // Markup strings set an initial value only; a React-controlled value would be reset after every keystroke.
      else if (name === 'value' && (node.localName === 'input' || node.localName === 'textarea')) props.defaultValue = value;
      else props[attributeNames[name] || name] = value;
    }
    const children = [...node.childNodes].map(toReact).filter(child => child !== null);
    return h(node.localName, props, ...children);
  }

  function pageElements(markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const fragment = template.content;
    const main = fragment.querySelector('main');
    if (main) main.id ||= 'main-content';
    else {
      const header = fragment.querySelector('.top, .auth-topbar');
      const footer = fragment.querySelector('.footer');
      if (header && footer) {
        const content = document.createElement('main');
        content.id = 'main-content';
        for (let node = header.nextSibling; node && node !== footer;) {
          const next = node.nextSibling;
          content.append(node);
          node = next;
        }
        footer.before(content);
      }
    }
    return [...fragment.childNodes].map(toReact).filter(child => child !== null);
  }

  function App() {
    const [page, setPage] = React.useState(() => ({ html: currentMarkup(), revision: 0 }));

    React.useLayoutEffect(() => {
      const renderPage = () => setPage(({ revision }) => ({ html: currentMarkup(), revision: revision + 1 }));
      window.addEventListener('learneasy:render', renderPage);
      renderPage();
      return () => window.removeEventListener('learneasy:render', renderPage);
    }, []);

    React.useLayoutEffect(() => {
      if (!page.html) return;

      const { path = '' } = window.routeParts?.() || {};

      const activePath = path.startsWith('course/') ? 'courses' : path;
      document.querySelectorAll('.links a, .auth-nav-links a').forEach((link) => {
        const href = decodeURIComponent((link.getAttribute('href') || '').replace(/^#\/?/, ''));
        const active = href === activePath;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });

      window.localizePage?.();
      window.refreshPlatformFeatures?.();
      window.refreshLearnEasyDashboard?.();
      window.mountLessonVideos?.();
      window.filterCourseCards?.();
      if (path === 'practice') {
        window.runCode?.();
        window.renderPracticeStudio?.();
      }
    }, [page]);

    return h(React.Fragment, null,
      h('a', { className: 'skip-link', href: '#main-content' }, 'Skip to main content'),
      h('div', { id: 'app-content', key: page.revision }, ...pageElements(page.html))
    );
  }

  const root = document.getElementById('app');
  if (!root || !window.ReactDOM?.createRoot) {
    console.error('LearnEasy could not start: the application root or React runtime is missing.');
    return;
  }
  window.LEARNEASY_REACT_ROOT = window.ReactDOM.createRoot(root);
  window.LEARNEASY_REACT_ROOT.render(h(App));
})();
