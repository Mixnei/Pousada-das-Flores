window.PousadaApp = window.PousadaApp || {};

(function initializeContentModule(app) {
  const { buildWhatsAppUrl, byId, getContactConfig, setLink, setText } = app.shared;
  const { wireInteractiveButtons } = app.buttons;
  const { renderHeroSpaces } = app.hero;
  const { renderRooms } = app.rooms;

  function getSiteContent() {
    return window.siteContent || {};
  }

  function populateContent() {
    const siteContent = getSiteContent();

    setText("brand-name", siteContent.innName);
    setText("brand-tagline", siteContent.brandTagline);
    setText("footer-brand-name", siteContent.innName);
    setText("hero-eyebrow", siteContent.home?.eyebrow);

    const { address, displayPhone, mapEmbedUrl, mapUrl, reserveMessage, whatsappNumber } =
      getContactConfig();
    const reserveUrl = buildWhatsAppUrl(whatsappNumber, reserveMessage);

    setLink("nav-whatsapp", reserveUrl);
    setLink("brand-whatsapp", reserveUrl);
    setText("brand-phone-text", displayPhone);
    setText("footer-phone-text", displayPhone);
    setText("footer-address", address);

    const navWhatsAppLink = byId("nav-whatsapp");
    if (navWhatsAppLink) {
      navWhatsAppLink.target = "_blank";
      navWhatsAppLink.rel = "noopener noreferrer";
    }

    const brandWhatsAppLink = byId("brand-whatsapp");
    if (brandWhatsAppLink) {
      brandWhatsAppLink.target = "_blank";
      brandWhatsAppLink.rel = "noopener noreferrer";
    }

    const heroWhatsAppLink = byId("hero-whatsapp");
    if (heroWhatsAppLink) {
      heroWhatsAppLink.href = reserveUrl;
      heroWhatsAppLink.target = "_blank";
      heroWhatsAppLink.rel = "noopener noreferrer";
    }

    const heroMapLink = byId("hero-map");
    if (heroMapLink) {
      heroMapLink.href = mapUrl;
    }

    const mobileWhatsAppLink = byId("mobile-whatsapp");
    if (mobileWhatsAppLink) {
      mobileWhatsAppLink.href = reserveUrl;
    }

    const mobileMapLink = byId("mobile-map");
    if (mobileMapLink) {
      mobileMapLink.href = mapUrl;
    }

    const floatingWhatsAppLink = byId("floating-whatsapp");
    if (floatingWhatsAppLink) {
      floatingWhatsAppLink.href = reserveUrl;
    }

    const footerWhatsAppLink = byId("footer-whatsapp");
    if (footerWhatsAppLink) {
      footerWhatsAppLink.href = reserveUrl;
    }

    const footerMapLink = byId("footer-map-link");
    if (footerMapLink) {
      footerMapLink.href = mapUrl;
    }

    const footerMapEmbed = byId("footer-map-embed");
    const footerMapLoad = byId("footer-map-load");
    if (footerMapEmbed) {
      footerMapEmbed.dataset.embedSrc = mapEmbedUrl;
    }

    if (footerMapEmbed && footerMapLoad && footerMapLoad.dataset.bound !== "true") {
      footerMapLoad.dataset.bound = "true";
      footerMapLoad.addEventListener("click", () => {
        const iframe = document.createElement("iframe");
        iframe.src = footerMapEmbed.dataset.embedSrc || mapEmbedUrl;
        iframe.width = "600";
        iframe.height = "450";
        iframe.style.border = "0";
        iframe.title =
          footerMapEmbed.dataset.title || "Mapa da localização da Pousada das Flores";
        iframe.allowFullscreen = true;
        iframe.loading = "lazy";
        iframe.referrerPolicy = "no-referrer-when-downgrade";

        footerMapEmbed.replaceChildren(iframe);
      });
    }

    renderHeroSpaces(siteContent.spaces);
    renderRooms(siteContent.rooms);
    wireInteractiveButtons();
  }

  function refreshMotionSensitiveContent() {
    const siteContent = getSiteContent();

    renderHeroSpaces(siteContent.spaces);
    renderRooms(siteContent.rooms);
    wireInteractiveButtons();
  }

  app.content = {
    populateContent,
    refreshMotionSensitiveContent
  };
})(window.PousadaApp);
