(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Lightweight preloader
  const preloader = $('#preloader');
  const loadPercent = $('#loadPercent');
  const loadBar = $('#loadBar');
  let progress = 0;
  const loaderTimer = setInterval(() => {
    progress = Math.min(progress + Math.ceil(Math.random() * 13), 100);
    loadPercent.textContent = `${String(progress).padStart(2, '0')}%`;
    loadBar.style.width = `${progress}%`;
    if (progress >= 100) {
      clearInterval(loaderTimer);
      setTimeout(() => preloader?.classList.add('done'), 220);
    }
  }, 55);
  window.addEventListener('load', () => {
    progress = 100;
    if (loadPercent) loadPercent.textContent = '100%';
    if (loadBar) loadBar.style.width = '100%';
    setTimeout(() => preloader?.classList.add('done'), 350);
  });

  // Current year
  $('#year').textContent = new Date().getFullYear();

  // Mobile navigation
  const menuToggle = $('.menu-toggle');
  const nav = $('.main-nav');
  function closeMenu() {
    nav?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    nav?.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  });
  $$('.main-nav a').forEach(link => link.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => { if (window.innerWidth > 720) closeMenu(); });

  // Smooth anchor navigation with native fallback
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const target = $(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // Cursor glow and subtle magnetic buttons
  const glow = $('.cursor-glow');
  if (glow && window.matchMedia('(pointer:fine)').matches) {
    window.addEventListener('pointermove', event => {
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
    }, { passive: true });
  }
  if (!reduceMotion && window.matchMedia('(pointer:fine)').matches) {
    $$('.magnetic').forEach(button => {
      button.addEventListener('pointermove', event => {
        const rect = button.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        button.style.transform = `translate(${x * .08}px, ${y * .12}px)`;
      });
      button.addEventListener('pointerleave', () => button.style.transform = '');
    });
  }

  // Scroll reveal and active navigation
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    revealItems.forEach(item => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(24px)';
      item.style.transition = 'opacity .75s ease, transform .75s cubic-bezier(.2,.7,.2,1)';
      revealObserver.observe(item);
    });
  }
  const revealStyle = document.createElement('style');
  revealStyle.textContent = '.reveal.is-visible{opacity:1!important;transform:translateY(0)!important}';
  document.head.appendChild(revealStyle);

  const sections = $$('main section[id]');
  const navLinks = $$('.nav-link');
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach(section => sectionObserver.observe(section));
  }

  // Back to top control
  const backTop = $('.back-top');
  window.addEventListener('scroll', () => {
    backTop?.classList.toggle('visible', window.scrollY > 700);
  }, { passive: true });

  // 3D orb: Three.js, with CSS-only visual fallback if CDN is unavailable.
  const canvas = $('#orbCanvas');
  if (canvas && window.THREE && !reduceMotion) {
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
      camera.position.z = 5.1;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      const orbGroup = new THREE.Group();
      scene.add(orbGroup);
      const geometry = new THREE.IcosahedronGeometry(1.45, 5);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x6541a5, metalness: .78, roughness: .24,
        clearcoat: 1, clearcoatRoughness: .18, wireframe: false
      });
      const orb = new THREE.Mesh(geometry, material);
      orbGroup.add(orb);
      const wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.49, 2),
        new THREE.MeshBasicMaterial({ color: 0xb99aff, wireframe: true, transparent: true, opacity: .13 })
      );
      orbGroup.add(wire);
      scene.add(new THREE.AmbientLight(0x9c7be8, 1.1));
      const key = new THREE.PointLight(0xc4a1ff, 3.2, 12);
      key.position.set(2.8, 2.5, 3.5); scene.add(key);
      const blue = new THREE.PointLight(0x4f46e5, 2, 10);
      blue.position.set(-3, -2, 1); scene.add(blue);
      const resize = () => {
        const rect = canvas.parentElement.getBoundingClientRect();
        renderer.setSize(rect.width, rect.height, false);
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });
      let pointerX = 0, pointerY = 0;
      window.addEventListener('pointermove', e => {
        pointerX = (e.clientX / window.innerWidth - .5) * .5;
        pointerY = (e.clientY / window.innerHeight - .5) * .35;
      }, { passive: true });
      const clock = new THREE.Clock();
      const animate = () => {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        orbGroup.rotation.y += .0025;
        orbGroup.rotation.x += (pointerY - orbGroup.rotation.x) * .012;
        orbGroup.rotation.z = Math.sin(t * .25) * .08 + pointerX * .15;
        renderer.render(scene, camera);
      };
      animate();
    } catch (error) {
      console.warn('3D orb unavailable; CSS artwork remains visible.', error);
    }
  }

  // GSAP enhancement when CDN is available
  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from('.hero-copy .reveal', { y: 28, opacity: 0, duration: .9, stagger: .09, ease: 'power3.out', delay: .35 });
    gsap.from('.hero-art', { opacity: 0, x: 35, duration: 1.2, ease: 'power3.out', delay: .45 });
    $$('.section-pad').forEach(section => {
      gsap.from(section.querySelectorAll('.section-kicker, .section-heading'), {
        scrollTrigger: { trigger: section, start: 'top 78%' },
        y: 25, opacity: 0, duration: .8, stagger: .12, ease: 'power2.out'
      });
    });
    gsap.to('.statement-orb', {
      y: -80, scrollTrigger: { trigger: '.statement', scrub: 1, start: 'top bottom', end: 'bottom top' }
    });
  }

  // Small tilt on project and skill cards
  if (!reduceMotion && window.matchMedia('(pointer:fine)').matches) {
    $$('.skill-card, .project-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const rx = ((event.clientY - rect.top) / rect.height - .5) * -3;
        const ry = ((event.clientX - rect.left) / rect.width - .5) * 3;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => card.style.transform = '');
    });
  }
})();