(() => {
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const menu = one('.menu-toggle');
  const mobileNav = one('#mobile-nav');
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileNav.hidden = !open;
  }
  menu.addEventListener('click', () => setMenu(mobileNav.hidden));
  matchMedia('(min-width:651px)').addEventListener('change', e => { if(e.matches) setMenu(false); });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && !mobileNav.hidden){setMenu(false);menu.focus();}
  });
  const dialog = one('#search-dialog');
  const input = one('#site-search');
  const resultList = one('.search-results');
  const status = one('.search-status');
  let opener;
  function showResults() {
    const q = input.value.trim().toLowerCase();
    const matched = window.KEYMIR_SEARCH.filter(r => !q || (r.title+' '+r.group).toLowerCase().includes(q));
    if(q) matched.sort((a,b) => Number(b.title.toLowerCase().startsWith(q)) - Number(a.title.toLowerCase().startsWith(q)));
    resultList.replaceChildren();
    const shown = matched.slice(0,q?35:5);
    status.textContent = q ? (matched.length ? 'Showing '+shown.length+' of '+matched.length+' results' : 'No results. Try a part or equipment family.') : 'Browse Keymir Energy';
    shown.forEach(r => {
      const a = document.createElement('a'), li = document.createElement('li'), name = document.createElement('span'), group = document.createElement('small');
      name.textContent = r.title; group.textContent = r.group; a.href = r.url;
      a.append(name, group); li.append(a);resultList.append(li);
      a.addEventListener('click', () => {if(dialog.open)dialog.close();});
    });
  }
  function openSearch(button) {
    opener = button;setMenu(false);input.value='';showResults();
    if(!dialog.open) dialog.showModal();input.focus();
  }
  all('.search-open').forEach(b => b.addEventListener('click', () => openSearch(b)));
  one('.close-search').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if(opener && opener.offsetParent) opener.focus(); else menu.focus(); });
  dialog.addEventListener('click', e => {if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  input.addEventListener('input',showResults);
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!dialog.open)openSearch(one('.navtools .search-open'));}});
  const sectorRows=all('.sector-row');
  sectorRows.forEach(row => row.addEventListener('toggle',()=>{
    if(!row.open)return;
    sectorRows.forEach(other=>{if(other!==row&&other.open)other.open=false;});
    all('.industry-image').forEach(im=>im.classList.toggle('selected',im.dataset.image===row.dataset.industry));
  }));
  const filter=one('#catalog-filter');
  if(filter){
    const families=all('.family');
    const select=one('#family-select');
    const familyNav=all('.catalog-index nav a');
    function applyFilter(){
      const q=filter.value.trim().toLowerCase();let count=0;
      families.forEach(f=>{
        const whole=f.dataset.family.includes(q);
        const rows=[...f.querySelectorAll('li')];
        rows.forEach(li=>{li.hidden=!(whole||li.dataset.item.includes(q));if(!li.hidden)count++;});
        f.hidden=!rows.some(li=>!li.hidden);
      });
      one('#filter-status').textContent=q?(count?count+' matching entries':'No matching equipment. Try another search.'):'';
    }
    filter.addEventListener('input',applyFilter);
    function highlight(id){familyNav.forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});select.value=id;}
    function reveal(id){const f=document.getElementById(id);if(!f||!f.classList.contains('family'))return;filter.value='';applyFilter();highlight(id);f.scrollIntoView({block:'start'});}
    select.addEventListener('change',()=>{location.hash=select.value;reveal(select.value);});
    familyNav.forEach(a=>a.addEventListener('click',()=>reveal(a.hash.slice(1))));
    window.addEventListener('hashchange',()=>reveal(location.hash.slice(1)));
    if(location.hash)reveal(location.hash.slice(1));
    const wanted = new URLSearchParams(location.search).get('part');
    const current = families.find(f => '#'+f.id === location.hash);
    if(wanted && current){
      const item = [...current.querySelectorAll('li')].find(li => li.dataset.item === wanted.toLowerCase());
      if(item){ item.classList.add('is-selected'); current.querySelector('.quiet').href = item.querySelector('a').href; }
    }
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting);if(visible.length)highlight(visible[0].target.id);},{rootMargin:'0px 0px -65% 0px',threshold:0});
      families.forEach(f=>observer.observe(f));
    }
  }
  const params=new URLSearchParams(location.search);
  if(params.has('service') && /^\d+$/.test(params.get('service'))){
    const rows=all('.reading-row');const selected=rows[Number(params.get('service'))];if(selected){rows.forEach(r=>r.open=r===selected);selected.scrollIntoView({block:'start'});}
  }
  const form = one('#enquiry');
  if (form) {
    const button = form.querySelector('button[type="submit"]');
    const feedback = one('#form-status');
    form.elements.subject.value = (params.get('subject') || '').slice(0, 250);

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;

      const body = new URLSearchParams(new FormData(form));
      button.disabled = true;
      feedback.textContent = 'Sending your enquiry…';
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body,
          credentials: 'omit',
          signal: AbortSignal.timeout(20000)
        });
        if (response.status === 429) {
          feedback.textContent = 'Too many attempts. Please wait a few minutes before trying again.';
          return;
        }
        const result = await response.json();
        if (response.ok && result.ok === true) {
          // Keep any edits made while the enquiry was being sent.
          if (new URLSearchParams(new FormData(form)).toString() === body.toString()) form.reset();
          feedback.textContent = 'Thank you. Your enquiry has been sent to our commercial team.';
        } else {
          feedback.textContent = result.error || 'Please try again or email commercial@keymir-energy.com directly.';
        }
      } catch {
        feedback.textContent = 'We could not confirm submission. Please try again or email commercial@keymir-energy.com directly.';
      } finally {
        button.disabled = false;
      }
    });
  }
})();
