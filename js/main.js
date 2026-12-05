(function () {
  const menu = document.getElementById('menu');
  const openBtn = document.getElementById('menuOpen');
  const closeBtn = document.getElementById('menuClose');
  const scrim = document.getElementById('scrim');

  function setMenu(open) {
    menu.classList.toggle('open', open);
    scrim.classList.toggle('show', open);
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  openBtn.addEventListener('click', () => setMenu(true));
  closeBtn.addEventListener('click', () => setMenu(false));
  scrim.addEventListener('click', () => setMenu(false));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const links = [...menu.querySelectorAll('a[href^="#"]:not(.btn)')];
  const map = new Map(links.map(l => [l.getAttribute('href').slice(1), l]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting && map.has(en.target.id)) {
        links.forEach(l => l.classList.remove('is-active'));
        map.get(en.target.id).classList.add('is-active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  map.forEach((_, id) => { const section = document.getElementById(id); if (section) io.observe(section); });

  const form = document.getElementById('contactForm');
  const msg = document.getElementById('formMsg');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = (data.get('name') || '').trim();
    const email = (data.get('email') || '').trim();
    const text = (data.get('message') || '').trim();
    msg.className = 'form__msg';
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || !text) {
      msg.textContent = 'Please fill in your name, a valid email and a message.';
      msg.classList.add('err');
      return;
    }
    const body = encodeURIComponent(text + '\n\n— ' + name + ' (' + email + ')');
    const contactEmail = document.querySelector('[data-profile-email]').textContent.trim();
    window.location.href = 'mailto:' + encodeURIComponent(contactEmail) + '?subject=' +
      encodeURIComponent('Portfolio message from ' + name) + '&body=' + body;
    msg.textContent = 'Opening your email app…';
    msg.classList.add('ok');
    form.reset();
  });

  async function updateAdminLink() {
    const adminLink = document.querySelector('[data-admin-link]');
    try {
      const response = await fetch('api/session', { headers: { Accept: 'application/json' } });
      if (response.status === 404) return;
      if (!response.ok) throw new Error('Could not check the admin session.');
      const status = await response.json();
      if (typeof status.admin_authenticated !== 'boolean') {
        throw new Error('The admin session response was invalid.');
      }
      adminLink.href = status.admin_authenticated ? 'admin' : 'login';
      adminLink.textContent = status.admin_authenticated ? 'Admin' : 'Login';
      adminLink.hidden = false;
    } catch (error) {
      console.error(error);
    }
  }

  updateAdminLink();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addProjectDetail(list, label, value) {
    list.append(element('dt', '', label), element('dd', '', value));
  }

  function createProjectCard(project) {
    const card = element(project.demoUrl ? 'a' : 'article', 'project' + (project.demoUrl ? ' project--link' : ''));
    if (project.demoUrl) {
      card.href = localAssetUrl(project.demoUrl);
      card.setAttribute('aria-label', `Open the ${project.title} interactive sample website`);
    }
    card.id = project.id;
    if (project.image) {
      const image = element('img');
      image.src = localAssetUrl(project.image);
      image.alt = `Mockup of ${project.title}`;
      image.width = 480;
      image.height = 300;
      image.loading = 'lazy';
      card.append(image);
    } else {
      card.append(element('div', 'project__placeholder', 'PROJECT'));
    }

    const body = element('div', 'project__body');
    body.append(
      element('span', 'tag', project.category),
      element('h3', '', project.title),
      element('p', '', project.summary)
    );
    if (project.demoUrl) {
      const callToAction = element('p', 'project__cta');
      callToAction.append(document.createTextNode('Open interactive sample '));
      callToAction.append(element('span', '', '→'));
      body.append(callToAction);
    }
    const details = element('dl');
    addProjectDetail(details, 'Purpose', project.purpose);
    addProjectDetail(details, 'Tools', project.tools);
    addProjectDetail(details, 'My contribution', project.contribution);
    body.append(details);
    card.append(body);
    return card;
  }

  function createAchievementCard(achievement) {
    const card = element('article', 'ach');
    if (achievement.image) {
      card.classList.add('ach--with-image');
      const image = element('img', 'ach__image');
      image.src = localAssetUrl(achievement.image);
      image.alt = `Certificate or achievement image for ${achievement.title}`;
      image.loading = 'lazy';
      card.append(image);
    }
    const content = element('div', 'ach__link');
    content.append(
      element('span', 'ach__ico', '★')
    );
    const text = element('div');
    text.append(element('h4', '', achievement.title), element('p', '', achievement.description));
    content.append(text);
    card.append(content);
    return card;
  }

  function localAssetUrl(path) {
    if (!path || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) return path;
    return new URL(path.replace(/^\/+/, ''), document.baseURI).href;
  }

  async function loadContent() {
    let response = await fetch('api/content', { headers: { Accept: 'application/json' } });
    if (response.status === 404) response = await fetch('content.json');
    const content = await response.json();
    if (!response.ok) throw new Error(content.error || 'Could not load portfolio content.');

    document.querySelectorAll('[data-profile]').forEach(node => {
      node.textContent = content.profile[node.dataset.profile];
    });
    document.querySelectorAll('[data-profile-email]').forEach(node => {
      node.href = `mailto:${content.profile.email}`;
    });
    const profileImage = document.querySelector('[data-profile-image]');
    if (content.profile.photo) {
      profileImage.src = localAssetUrl(content.profile.photo);
      profileImage.hidden = false;
    } else {
      profileImage.hidden = true;
    }
    document.title = `${content.profile.name} | BSIT Student Portfolio`;
    document.querySelector('.brand[aria-label]').setAttribute(
      'aria-label',
      `${content.profile.name} home`
    );
    document.querySelector('meta[name="description"]').content =
      `Portfolio of ${content.profile.name}. ${content.profile.tagline}`;
    document.querySelector('[data-contact="email"]').href = `mailto:${content.profile.email}`;
    ['linkedin', 'github'].forEach(network => {
      document.querySelector(`[data-contact="${network}"]`).href = content.profile[network];
    });
    profileImage.alt = `Profile photo of ${content.profile.name}`;

    const projectGrid = document.getElementById('projectGrid');
    projectGrid.replaceChildren(...content.projects.map(createProjectCard));
    document.getElementById('achievementGrid').replaceChildren(
      ...content.achievements.map(createAchievementCard)
    );
  }

  loadContent().catch(error => {
    const status = document.getElementById('projectStatus');
    status.textContent = error.message;
    status.classList.add('is-error');
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
