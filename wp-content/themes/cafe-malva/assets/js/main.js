/* Café Malva — interacciones: filtros del menú y precio en vivo. */
(function () {
	'use strict';

	var fmt = function (n) {
		return '$' + Number(n).toLocaleString('es-CO');
	};

	/* ---------- Menú para celular ---------- */
	var menuBoton = document.querySelector('[data-menu-boton]');
	var nav = document.getElementById('menu-principal');
	if (menuBoton && nav) {
		var cerrarMenu = function () {
			nav.classList.remove('abierta');
			menuBoton.setAttribute('aria-expanded', 'false');
		};
		menuBoton.addEventListener('click', function () {
			var abrir = !nav.classList.contains('abierta');
			nav.classList.toggle('abierta', abrir);
			menuBoton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
		});
		nav.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarMenu(); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenu(); });
	}

	/* ---------- Filtros del menú ---------- */
	var filtros = document.querySelector('[data-filtros]');
	var rejilla = document.querySelector('[data-rejilla]');
	if (filtros && rejilla) {
		var vacio = document.querySelector('[data-vacio]');
		filtros.addEventListener('click', function (e) {
			var b = e.target.closest('.filtro');
			if (!b) return;
			var f = b.dataset.f;
			filtros.querySelectorAll('.filtro').forEach(function (x) {
				x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
			});
			var visibles = 0;
			rejilla.querySelectorAll('.producto-tarjeta').forEach(function (t) {
				var cats = (t.dataset.cat || '').split(' ');
				var ok = f === 'todo' || (f === 'sl' ? t.dataset.sl === '1' : cats.indexOf(f) > -1);
				t.hidden = !ok;
				if (ok) visibles++;
			});
			if (vacio) vacio.hidden = visibles > 0;
		});
	}

	/* ---------- Precio en vivo y mensaje de WhatsApp ---------- */
	var pedido = document.querySelector('[data-pedido]');
	if (pedido) {
		var base = parseInt(pedido.dataset.base, 10) || 0;
		var total = pedido.querySelector('[data-total]');
		var link = pedido.querySelector('[data-wa-link]');
		var actualizar = function () {
			var elegidas = Array.prototype.slice.call(pedido.querySelectorAll('input:checked'));
			var suma = elegidas.reduce(function (s, i) { return s + (parseInt(i.dataset.extra, 10) || 0); }, base);
			total.textContent = fmt(suma);
			var detalle = elegidas.map(function (i) { return i.value; }).join(', ');
			var msg = 'Hola, quiero pedir: ' + pedido.dataset.producto + (detalle ? ' (' + detalle + ')' : '') + ' — ' + fmt(suma);
			link.href = 'https://wa.me/' + pedido.dataset.wa + '?text=' + encodeURIComponent(msg);
		};
		pedido.addEventListener('change', actualizar);
		pedido.addEventListener('submit', function (e) { e.preventDefault(); });
		actualizar();
	}

	var sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ---------- Rastro de granos de café que sigue el mouse ---------- */
	var conMouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	if (conMouse) {
		var ultimoX = null, ultimoY = null, cuenta = 0;
		var GRANO = function (color) {
			return '<svg viewBox="0 0 16 22"><ellipse cx="8" cy="11" rx="7" ry="10" fill="' + color + '"/>' +
				'<path d="M8 2 Q4 11 8 20" fill="none" stroke="#f6efe4" stroke-width="1.6" stroke-linecap="round"/></svg>';
		};
		document.addEventListener('mousemove', function (e) {
			if (ultimoX === null) { ultimoX = e.clientX; ultimoY = e.clientY; return; }
			var dx = e.clientX - ultimoX, dy = e.clientY - ultimoY;
			if (dx * dx + dy * dy < 55 * 55) return; // un grano cada ~55 px de recorrido
			var angulo = Math.atan2(dy, dx) * 180 / Math.PI + 90;
			ultimoX = e.clientX; ultimoY = e.clientY; cuenta++;
			var g = document.createElement('span');
			g.className = 'grano';
			g.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) rotate(' + angulo + 'deg)';
			g.innerHTML = GRANO(cuenta % 7 === 0 ? '#6a2bd6' : '#5e3f2c'); // de vez en cuando, un grano violeta
			document.body.appendChild(g);
			setTimeout(function () { g.remove(); }, 1400);
		}, { passive: true });
	}

	/* ---------- Aparición suave al bajar por la página ---------- */
	if (!sinMovimiento && 'IntersectionObserver' in window) {
		var selector = '.titulo-seccion, .producto-tarjeta, .historia .contenedor > *, .visita__foto, .tarjeta-info, .mapa, .llamado .contenedor, .relacionados h2';
		var observador = new IntersectionObserver(function (entradas) {
			entradas.forEach(function (en) {
				if (!en.isIntersecting) return;
				var el = en.target;
				el.classList.add('visto');
				observador.unobserve(el);
				// Al terminar, se limpia para que el efecto al pasar el mouse vuelva a ser inmediato.
				setTimeout(function () {
					el.classList.remove('revelar', 'visto');
					el.style.transitionDelay = '';
				}, 1100);
			});
		}, { rootMargin: '0px 0px -8% 0px' });

		document.querySelectorAll(selector).forEach(function (el) {
			if (el.getBoundingClientRect().top < window.innerHeight) return; // lo que ya se ve, se queda quieto
			el.classList.add('revelar');
			if (el.classList.contains('producto-tarjeta')) {
				var i = Array.prototype.indexOf.call(el.parentNode.children, el);
				el.style.transitionDelay = (i % 4) * 90 + 'ms';
			}
			observador.observe(el);
		});
	}

	/* ---------- Taza que se llena al bajar por la página ---------- */
	var taza = document.querySelector('[data-taza]');
	if (taza) {
		var cafe = taza.querySelector('[data-cafe]');
		var ARRIBA = 20, ABAJO = 54; // borde y fondo de la taza en el dibujo
		var pendiente = false;
		var llenar = function () {
			pendiente = false;
			var max = document.documentElement.scrollHeight - window.innerHeight;
			var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
			var alto = (ABAJO - ARRIBA) * p;
			cafe.setAttribute('y', ABAJO - alto);
			cafe.setAttribute('height', alto);
			taza.classList.toggle('llena', p > 0.97);
			taza.hidden = max < 200; // en páginas muy cortas no hace falta
		};
		window.addEventListener('scroll', function () {
			if (!pendiente) { pendiente = true; requestAnimationFrame(llenar); }
		}, { passive: true });
		window.addEventListener('resize', llenar);
		taza.addEventListener('click', function () {
			window.scrollTo({ top: 0, behavior: sinMovimiento ? 'auto' : 'smooth' });
		});
		llenar();
	}
})();
