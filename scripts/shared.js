window.PousadaApp = window.PousadaApp || {};

(function initializeShared(app) {
  const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isMobile = window.matchMedia("(max-width: 768px)");
  const burstAssets = {
    flowers: [
      'url("assets/lirio-flower.webp")',
      'url("assets/amarilis-flower.webp")',
      'url("assets/violeta-flower.webp")',
      'url("assets/jasmim-flower.webp")'
    ],
    petals: [
      'url("assets/lirio-petal.webp")',
      'url("assets/amarilis-petal.webp")',
      'url("assets/violeta-petal.webp")',
      'url("assets/jasmim-petal.webp")'
    ],
    themes: {
      amarilis: {
        flowers: ['url("assets/amarilis-flower.webp")'],
        petals: ['url("assets/amarilis-petal.webp")']
      },
      flores: {
        flowers: [
          'url("assets/lirio-flower.webp")',
          'url("assets/amarilis-flower.webp")',
          'url("assets/violeta-flower.webp")',
          'url("assets/jasmim-flower.webp")'
        ],
        petals: [
          'url("assets/lirio-petal.webp")',
          'url("assets/amarilis-petal.webp")',
          'url("assets/violeta-petal.webp")',
          'url("assets/jasmim-petal.webp")'
        ]
      },
      jasmim: {
        flowers: ['url("assets/jasmim-flower.webp")'],
        petals: ['url("assets/jasmim-petal.webp")']
      },
      lirio: {
        flowers: ['url("assets/lirio-flower.webp")'],
        petals: ['url("assets/lirio-petal.webp")']
      },
      violeta: {
        flowers: ['url("assets/violeta-flower.webp")'],
        petals: ['url("assets/violeta-petal.webp")']
      }
    }
  };

  function getSiteContent() {
    return window.siteContent || {};
  }

  function buildWhatsAppUrl(number, message) {
    const sanitizedNumber = String(number || "").replace(/\D/g, "");
    if (!sanitizedNumber) {
      return "#quartos";
    }

    return `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(message)}`;
  }

  function getContactConfig() {
    const siteContent = getSiteContent();

    return {
      address:
        siteContent.contact?.address ||
        "R. Prudente de Morais, 570 - Centro, Frutal - MG, 38200-058",
      displayPhone: siteContent.contact?.displayPhone || "(34) 99204-0844",
      mapEmbedUrl:
        siteContent.contact?.mapEmbedUrl ||
        "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4739.407452847778!2d-48.9326024!3d-20.0264003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94bcb12b00b882a1%3A0x45c0f72b94e24fdb!2sHotel%20Pousada%20das%20Flores!5e1!3m2!1spt-BR!2sbr!4v1774241864869!5m2!1spt-BR!2sbr",
      mapUrl:
        siteContent.contact?.mapUrl ||
        "https://www.google.com/maps/place/Hotel+Pousada+das+Flores/data=!4m2!3m1!1s0x0:0x45c0f72b94e24fdb?sa=X&ved=1t:2428&ictx=111",
      reserveMessage:
        siteContent.contact?.reserveMessage ||
        "Olá! Quero reservar um quarto na Pousada das Flores. Pode me passar disponibilidade e valores?",
      whatsappNumber: siteContent.contact?.whatsappNumber || "5534992040844"
    };
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function debounce(callback, delay) {
    let timeoutId = null;

    return (...args) => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        callback(...args);
      }, delay);
    };
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function lerp(start, end, value) {
    return start + (end - start) * value;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function setText(id, value) {
    const element = byId(id);
    if (element && value !== undefined && value !== null) {
      element.textContent = value;
    }
  }

  function setLink(id, href) {
    const element = byId(id);
    if (element && href) {
      element.href = href;
    }
  }

  function shouldUseStaticMobileMode() {
    return isReducedMotion.matches || isMobile.matches;
  }

  app.shared = {
    burstAssets,
    buildWhatsAppUrl,
    byId,
    clamp,
    debounce,
    getContactConfig,
    isMobile,
    isReducedMotion,
    lerp,
    randomBetween,
    setLink,
    setText,
    shouldUseStaticMobileMode
  };
})(window.PousadaApp);
