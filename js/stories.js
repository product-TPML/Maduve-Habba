// Loads each collection from the Quintype API and renders its stories.
(function () {
  'use strict';

  const cfg = window.MH_CONFIG;
  // Without `fields` the API returns full article bodies (about 25x more data).
  const FIELDS = 'headline,slug,url,hero-image-s3-key,hero-image-metadata,hero-image-alt-text';
  const WIDTHS = [320, 480, 720, 1080, 1440];
  const TIMEOUT_MS = 10000;
  // Set only in the single-file build (build.py): saved stories.
  const inline = window.MH_INLINE;

  // `sizes` per layout, so phones do not download desktop images.
  const SIZES = {
    bride: '(max-width: 899px) 115vw, 54vw', // a 16:9 photo cropped to a circle
    bridegroom: '(max-width: 899px) 130vw, 60vw',
    'the-wedding-experience': '(max-width: 899px) 80vw, 44vw',
    'the-wedding-shopping': '(max-width: 899px) 100vw, 44vw'
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function imageUrl(key, width) {
    const path = key.split('/').map(encodeURIComponent).join('/');
    return `${cfg.imageBase}${path}?w=${width}&auto=format,compress&fit=max`;
  }

  // The API returns http:// links. Only accept links to Prajavani.
  function storyUrl(story) {
    try {
      const url = new URL(story.url);
      if (url.hostname === 'prajavani.net' || url.hostname.endsWith('.prajavani.net')) {
        url.protocol = 'https:';
        return url.href;
      }
    } catch (e) { /* fall through to the slug */ }
    return `https://www.prajavani.net/maduvehabba/${story.slug}`;
  }

  function storyImage(story, sizes) {
    const img = el('img');
    const meta = story['hero-image-metadata'] || {};
    const key = story['hero-image-s3-key'];
    img.alt = story['hero-image-alt-text'] || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = meta.width || 1280;
    img.height = meta.height || 720;
    const focus = meta['focus-point'];
    if (focus && meta.width && meta.height) {
      img.style.objectPosition =
        `${(focus[0] / meta.width) * 100}% ${(focus[1] / meta.height) * 100}%`;
    }
    img.sizes = sizes;
    img.srcset = WIDTHS.map((w) => `${imageUrl(key, w)} ${w}w`).join(', ');
    img.src = imageUrl(key, 720);
    return img;
  }

  function storyLink(story, index, slug) {
    const link = el('a', 'story');
    link.href = storyUrl(story);
    link.style.setProperty('--i', index + 1);
    const frame = el('span', 'story__image');
    if (story['hero-image-s3-key']) frame.append(storyImage(story, SIZES[slug]));
    link.append(frame, el('h3', 'story__title', story.headline.trim()));
    return link;
  }

  function pickStories(data, limit) {
    return (data.items || [])
      .filter((item) => item.type === 'story' && item.story && item.story.headline)
      .map((item) => item.story)
      .slice(0, limit);
  }

  async function fetchStories(url, limit) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      return pickStories(await response.json(), limit);
    } finally {
      clearTimeout(timer);
    }
  }

  // Live stories first. The saved copy is used only if that request fails. An
  // empty live collection is a real answer, so it is not replaced.
  async function fetchCollection(slug, limit) {
    const saved = async () => (inline
      ? pickStories(inline.stories[slug], limit)
      : fetchStories(`${cfg.savedBase}/${slug}.json`, limit));
    // Opened as a file, the single-file build has no API to ask.
    if (cfg.savedOnly || (inline && location.protocol === 'file:')) return saved();
    try {
      return await fetchStories(
        `${cfg.apiBase}/collections/${slug}?limit=${limit}&fields=${FIELDS}`, limit
      );
    } catch (error) {
      console.warn(`Maduve Habba: using the saved stories for ${slug}`, error);
      return saved();
    }
  }

  async function load(section) {
    const slug = section.dataset.collection;
    const limit = Number(section.dataset.limit);
    const list = section.querySelector('.stories');
    list.setAttribute('aria-busy', 'true');
    list.replaceChildren(...Array.from({ length: limit }, (_, i) => {
      const ghost = el('div', 'story story--ghost');
      ghost.style.setProperty('--i', i + 1);
      ghost.append(el('span', 'story__image'), el('span', 'story__title'));
      return ghost;
    }));

    try {
      const stories = await fetchCollection(slug, limit);
      if (!stories.length) {
        // The showcase still has a sponsor to show, so only its story list goes.
        const sponsor = section.querySelector('[data-sponsor]:not([hidden])');
        if (sponsor) list.remove();
        else {
          section.hidden = true;
          document.querySelectorAll(`a[href="#${section.id}"]:not(.hero__half)`).forEach((a) => { a.hidden = true; });
        }
        return;
      }
      list.replaceChildren(...stories.map((s, i) => storyLink(s, i, slug)));
      section.dispatchEvent(new CustomEvent('mh:stories')); // see collections.js
    } catch (error) {
      console.error('Maduve Habba: collection failed to load', error);
      const box = el('div', 'failed');
      const retry = el('button', null, 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ');
      retry.type = 'button';
      retry.addEventListener('click', () => load(section));
      box.append(el('p', null, 'ಲೇಖನಗಳು ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.'), retry);
      list.replaceChildren(box);
    } finally {
      list.setAttribute('aria-busy', 'false');
    }
  }

  function renderSponsor() {
    const sponsor = cfg.sponsor;
    if (!sponsor) return;
    document.querySelectorAll('[data-sponsor]').forEach((slot) => {
      const isHeader = slot.dataset.sponsor === 'header';
      const art = isHeader ? sponsor.logo : sponsor.panel;
      if (!art) return;
      slot.href = sponsor.url;
      slot.target = '_blank';
      slot.rel = 'sponsored noopener';
      const img = el('img');
      img.src = art.src;
      img.width = art.width;
      img.height = art.height;
      img.alt = sponsor.name;
      if (isHeader) {
        slot.style.background = art.background;
        slot.append(el('span', null, 'Powered by'), img);
      } else {
        img.loading = 'lazy';
        slot.append(img, el('span', null, 'ಜಾಹೀರಾತು'));
      }
      slot.hidden = false;
    });
  }

  renderSponsor();
  document.querySelectorAll('[data-collection]').forEach(load);
})();
