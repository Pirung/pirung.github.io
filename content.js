(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const text = value => typeof value === 'string' ? value.trim() : '';
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof value === 'string') el.textContent = value;
    return el;
  };
  async function json(path) {
    const response = await fetch(path, {cache: 'no-cache', credentials: 'same-origin'});
    if (!response.ok) throw new Error('Could not load ' + path);
    return response.json();
  }
  function publicLink(value) {
    if (!text(value)) return null;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  }
  function mediaPath(value, kind) {
    if (!text(value)) return null;
    const prefix = kind === 'images' ? '/media/images/' : '/media/papers/';
    const extensions = kind === 'images' ? /\.(jpe?g|png|webp|gif)$/i : /\.pdf$/i;
    try {
      const url = new URL(value, location.origin);
      return url.origin === location.origin && url.pathname.startsWith(prefix) &&
        extensions.test(url.pathname) && !url.search && !url.hash ? url.pathname : null;
    } catch { return null; }
  }
  const originalIcons = Array.from(document.querySelectorAll('.interest-icon'), icon => icon.cloneNode(true));
  function renderProfile(profile) {
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw new Error('Invalid profile data');
    document.querySelectorAll('[data-profile]').forEach(el => {
      const value = text(profile[el.dataset.profile]);
      if (value) el.textContent = value;
    });
    if (text(profile.name) && text(profile.role)) {
      document.title = profile.name + ' | ' + profile.role;
      document.querySelector('.name-identity').setAttribute('aria-label', profile.name + ', home');
    }
    const meta = document.querySelector('meta[name="description"]');
    if (text(profile.introduction)) meta.content = profile.introduction;
    const keywords = Array.isArray(profile.keywords) ? profile.keywords.map(text).filter(Boolean) : [];
    $('hero-keywords').textContent = keywords.join(' · ');
    $('about-keywords').replaceChildren(...keywords.map(value => make('span', '', value)));
    const validInterests = Array.isArray(profile.interests) ? profile.interests.filter(x => x && text(x.title) && text(x.description)) : [];
    if (validInterests.length) {
      $('interest-grid').replaceChildren(...validInterests.map((item, index) => {
        const card = make('article', 'interest-card');
        if (originalIcons.length) card.append(originalIcons[index % originalIcons.length].cloneNode(true));
        card.append(make('h3', '', text(item.title)), make('p', '', text(item.description)));
        return card;
      }));
    }
    const photo = mediaPath(profile.photo, 'images');
    if (photo) {
      const img = $('profile-photo');
      img.alt = text(profile.name) || 'Profile photo';
      img.addEventListener('error', () => { img.hidden = true; }, {once:true});
      img.src = photo;
      img.hidden = false;
    }
    const email = text(profile.email);
    if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      const contact = $('profile-contact');
      contact.href = 'mailto:' + email;
      contact.textContent = email;
      contact.hidden = false;
    }
  }
  function link(label, url) {
    const el = make('a', 'publication-link', label);
    el.href = url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
    return el;
  }
  function renderPublications(items) {
    if (!Array.isArray(items)) throw new Error('Invalid publications data');
    const valid = items.filter(item => item && text(item.title));
    if (!valid.length) return;
    const cards = valid.map(item => {
      const card = make('article', 'publication-card');
      const thumbnail = mediaPath(item.image, 'images');
      if (thumbnail) {
        const figure = make('figure', 'publication-image');
        const img = make('img');
        img.src = thumbnail;
        img.alt = text(item.image_alt) || 'Illustration for ' + text(item.title);
        img.loading = 'lazy';
        figure.append(img);
        card.classList.add('has-image');
        img.addEventListener('error', () => { figure.remove(); card.classList.remove('has-image'); }, {once:true});
        card.append(figure);
      }
      const body = make('div', 'publication-body');
      const year = Number.isFinite(item.year) ? String(item.year) : text(item.year);
      const meta = [text(item.kind), text(item.venue), year].filter(Boolean).join(' · ');
      if (meta) body.append(make('p', 'publication-meta', meta));
      body.append(make('h3', '', text(item.title)));
      if (text(item.authors)) body.append(make('p', 'publication-authors', text(item.authors)));
      if (text(item.summary)) body.append(make('p', 'publication-summary', text(item.summary)));
      if (text(item.contribution)) {
        const details = make('details', 'publication-contribution');
        details.append(make('summary', '', 'My contribution'), make('p', '', text(item.contribution)));
        body.append(details);
      }
      const paper = publicLink(item.paper_url) || mediaPath(item.paper_file, 'papers');
      const video = publicLink(item.video_url);
      if (paper || video) {
        const links = make('div', 'publication-links');
        if (paper) links.append(link('Paper', paper));
        if (video) links.append(link('Video', video));
        body.append(links);
      }
      card.append(body);
      return card;
    });
    $('publication-list').replaceChildren(...cards);
    $('publication-placeholder').hidden = true;
    $('publication-list').hidden = false;
    document.querySelector('.publications-layout').classList.add('has-items');
  }
  Promise.allSettled([
    json('./content/profile.json').then(renderProfile),
    json('./content/publications.json').then(renderPublications)
  ]).then(results => {
    if (results[0].status === 'rejected') console.warn('Profile content could not be loaded; using the page fallback.');
    if (results[1].status === 'rejected') {
      console.warn('Publication content could not be loaded.');
      const box = $('publication-placeholder');
      box.querySelector('h3').textContent = 'Publications temporarily unavailable';
      box.querySelector('p').textContent = 'Please check back later.';
    }
    window.dispatchEvent(new Event('portfolio:content-updated'));
  });
})();
