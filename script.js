const revealTargets = document.querySelectorAll(".reveal");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.14 },
);

revealTargets.forEach((target) => {
  observer.observe(target);
});

const topbar = document.querySelector(".topbar");
const menuToggle = document.querySelector(".menu-toggle");
let inactivityTimer;

const hideNavbarAfterDelay = () => {
  window.clearTimeout(inactivityTimer);
  inactivityTimer = window.setTimeout(() => {
    if (!topbar?.classList.contains("nav-open")) {
      topbar?.classList.add("is-hidden");
    }
  }, 3000);
};

const showNavbar = () => {
  topbar?.classList.remove("is-hidden");
  hideNavbarAfterDelay();
};

menuToggle?.addEventListener("click", () => {
  const isOpen = topbar?.classList.toggle("nav-open");
  menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  showNavbar();
});

["mousemove", "keydown", "touchstart", "scroll"].forEach((eventName) => {
  window.addEventListener(eventName, showNavbar, { passive: true });
});

showNavbar();

const navAnchors = document.querySelectorAll('a[href^="#"]');

navAnchors.forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const targetId = anchor.getAttribute("href");
    if (!targetId || targetId === "#") {
      return;
    }

    const target = document.querySelector(targetId);
    if (!target) {
      return;
    }

    event.preventDefault();
    const topbarHeight = topbar?.offsetHeight ?? 0;
    const targetTop = target.getBoundingClientRect().top + window.scrollY;
    let offsetTop = Math.max(targetTop - topbarHeight - 14, 0);

    if (targetId === "#contact") {
      const footer = document.querySelector(".footer");
      if (footer) {
        const footerTop = footer.getBoundingClientRect().top + window.scrollY;
        const viewportHeight = window.innerHeight;
        const contactWithFooterTop = Math.max(footerTop - viewportHeight + 140, 0);
        offsetTop = Math.max(offsetTop, contactWithFooterTop);
      }
    }

    window.scrollTo({ top: offsetTop, behavior: "smooth" });

    if (topbar?.classList.contains("nav-open")) {
      topbar.classList.remove("nav-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    }
  });
});

const tiltCards = document.querySelectorAll(".tilt-card");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion) {
  tiltCards.forEach((card) => {
    card.addEventListener("mousemove", (event) => {
      const bounds = card.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const rotateX = ((y / bounds.height) - 0.5) * -8;
      const rotateY = ((x / bounds.width) - 0.5) * 10;
      card.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
    });
  });
}

const heroSlider = document.querySelector(".hero-slider");
const heroDotsContainer = document.querySelector(".hero-dots");
let heroSlides = Array.from(document.querySelectorAll(".hero-slide"));
let heroDots = Array.from(document.querySelectorAll(".hero-dot"));
let activeSlide = 0;
let slideTimer;

const setActiveSlide = (index) => {
  if (heroSlides.length === 0) {
    return;
  }

  const boundedIndex = ((index % heroSlides.length) + heroSlides.length) % heroSlides.length;

  heroSlides.forEach((slide, slideIndex) => {
    slide.classList.toggle("is-active", slideIndex === boundedIndex);
  });

  heroDots.forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === boundedIndex);
  });

  activeSlide = boundedIndex;
};

const scheduleNextSlide = () => {
  window.clearTimeout(slideTimer);
  if (heroSlides.length <= 1) {
    return;
  }

  slideTimer = window.setTimeout(() => {
    const nextSlide = (activeSlide + 1) % heroSlides.length;
    setActiveSlide(nextSlide);
    scheduleNextSlide();
  }, 5200);
};

const bindHeroDotEvents = () => {
  heroDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const index = Number(dot.dataset.slide || 0);
      setActiveSlide(index);
      scheduleNextSlide();
    });
  });
};

const rebuildHeroDots = () => {
  if (!heroDotsContainer) {
    return;
  }

  heroDotsContainer.innerHTML = "";
  heroSlides.forEach((_, index) => {
    const dot = document.createElement("button");
    dot.className = `hero-dot${index === activeSlide ? " is-active" : ""}`;
    dot.type = "button";
    dot.dataset.slide = String(index);
    dot.setAttribute("aria-label", `Slide ${index + 1}`);
    heroDotsContainer.appendChild(dot);
  });

  heroDots = Array.from(heroDotsContainer.querySelectorAll(".hero-dot"));
  bindHeroDotEvents();
};

const getInlineHeroImages = () => {
  return heroSlides
    .map((slide) => {
      const bgImage = slide.style.backgroundImage || "";
      const match = bgImage.match(/url\(["']?(.*?)["']?\)/i);
      return match?.[1] || "";
    })
    .filter((src) => src.trim() !== "");
};

const applyHeroImages = (imageList) => {
  if (!heroSlider || imageList.length === 0 || heroSlides.length === 0) {
    return;
  }

  const templateSlide = heroSlides[0].cloneNode(true);
  heroSlides.forEach((slide) => slide.remove());

  heroSlides = imageList.map((src, index) => {
    const slide = templateSlide.cloneNode(true);
    slide.classList.toggle("is-active", index === 0);
    slide.style.backgroundImage = `url('${src}')`;
    heroSlider.insertBefore(slide, heroDotsContainer || null);
    return slide;
  });

  activeSlide = 0;
  rebuildHeroDots();
  setActiveSlide(0);
  scheduleNextSlide();
};

const initHeroSlides = async () => {
  const fallbackImages = getInlineHeroImages();
  let manifestImages = [];

  try {
    const response = await fetch("assets/herosection/manifest.json", { cache: "no-store" });
    if (response.ok) {
      const manifest = await response.json();
      const rawList = Array.isArray(manifest) ? manifest : [];
      manifestImages = rawList
        .map((item) => (typeof item === "string" ? item : item?.src))
        .filter((src) => typeof src === "string" && src.trim() !== "");
    }
  } catch (error) {
    console.warn("Hero manifest could not be loaded", error);
  }

  const imagesToUse = manifestImages.length > 0 ? manifestImages : fallbackImages;
  if (imagesToUse.length > 0) {
    applyHeroImages(imagesToUse);
    return;
  }

  rebuildHeroDots();
  scheduleNextSlide();
};

initHeroSlides();

const galleryImageElement = document.getElementById("gallery-image");
const galleryLabelElement = document.getElementById("gallery-label");

const galleryImages = [
  "assets/images/PRK03966.JPG.jpeg",
  "assets/images/PRK04103.JPG.jpeg",
  "assets/images/PRK04107.JPG.jpeg",
  "assets/images/PRK03141.JPG.jpeg",
  "assets/images/PRK04476.JPG.jpeg",
  "assets/images/PRK04490.JPG.jpeg",
  "assets/images/PRK04534.JPG.jpeg",
  "assets/images/PRK04892.JPG.jpeg",
  "assets/images/SUM03279.JPG.jpeg",
  "assets/images/SUM03284.JPG.jpeg",
  "assets/images/SUM03305.JPG.jpeg",
  "assets/images/SUM03421.JPG.jpeg",
  "assets/images/PRK03339.JPG.jpeg",
  "assets/images/PRK04148.JPG.jpeg",
  "assets/images/PRK03079.JPG.jpeg",
  "assets/images/PRK03200.JPG.jpeg",
  "assets/images/PRK06200.JPG.jpeg",
  "assets/images/PRK06201.JPG.jpeg",
  "assets/images/PRK06203.JPG.jpeg",
  "assets/images/PRK06199.JPG.jpeg",
];

let currentImageIndex = 0;
let galleryTimer;
let galleryTransitionTimer;

const updateGalleryDisplay = () => {
  if (!galleryImageElement || galleryImages.length === 0) {
    return;
  }

  const nextSrc = galleryImages[currentImageIndex];

  galleryImageElement.onload = () => {
    galleryImageElement.classList.remove("is-loading");
    window.setTimeout(() => {
      galleryImageElement.classList.remove("is-turning");
    }, 140);
  };

  // Drop bad files from rotation so the card size remains visually stable.
  galleryImageElement.onerror = () => {
    galleryImageElement.classList.remove("is-loading", "is-turning");
    galleryImages.splice(currentImageIndex, 1);
    if (galleryImages.length === 0) {
      return;
    }
    currentImageIndex %= galleryImages.length;
    updateGalleryDisplay();
  };

  galleryImageElement.classList.add("is-loading", "is-turning");
  window.clearTimeout(galleryTransitionTimer);
  galleryTransitionTimer = window.setTimeout(() => {
    galleryImageElement.src = nextSrc;
  }, 170);

  if (galleryLabelElement) {
    galleryLabelElement.textContent = "Our Work";
  }
};

const scheduleGallerySlide = () => {
  clearTimeout(galleryTimer);
  if (galleryImages.length <= 1) {
    return;
  }
  galleryTimer = setTimeout(() => {
    currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
    updateGalleryDisplay();
    scheduleGallerySlide();
  }, 4000);
};

const nextGalleryImage = () => {
  currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
  updateGalleryDisplay();
  scheduleGallerySlide();
};

const prevGalleryImage = () => {
  currentImageIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
  updateGalleryDisplay();
  scheduleGallerySlide();
};

document.getElementById('gallery-next')?.addEventListener('click', nextGalleryImage);
document.getElementById('gallery-prev')?.addEventListener('click', prevGalleryImage);

// Initialize gallery
updateGalleryDisplay();
scheduleGallerySlide();

const videoSection = document.getElementById("videos");
const videoStage = document.getElementById("video-carousel-stage");
const videoDotsContainer = document.getElementById("video-dots");
const videoPrev = document.getElementById("video-prev");
const videoNext = document.getElementById("video-next");

let videoSlides = [];
let videoDots = [];
let muteToggles = [];
let activeVideoIndex = 0;
let videoSectionInView = false;
let userRequestedSound = false;
let videoScrollSyncTimer;
let videoWheelLocked = false;

const getSlideVideo = (slide) => slide?.querySelector("video") ?? null;

const pauseNonActiveVideos = (activeIndex) => {
  videoSlides.forEach((slide, index) => {
    if (index === activeIndex) {
      return;
    }

    const video = getSlideVideo(slide);
    if (!video) {
      return;
    }

    video.pause();
    video.currentTime = 0;
    video.muted = true;
  });
};

const updateMuteButtons = () => {
  muteToggles.forEach((button, index) => {
    const isActive = index === activeVideoIndex;
    button.textContent = isActive && userRequestedSound ? "Mute" : "Enable sound";
  });
};

const playActiveVideo = () => {
  const activeSlide = videoSlides[activeVideoIndex];
  const activeVideo = getSlideVideo(activeSlide);
  if (!activeVideo) {
    return;
  }

  pauseNonActiveVideos(activeVideoIndex);
  activeVideo.muted = !userRequestedSound;
  activeVideo.loop = true;
  activeVideo.play().catch(() => {
    userRequestedSound = false;
    activeVideo.muted = true;
    activeVideo.play().catch(() => {});
    updateMuteButtons();
  });
};

const setActiveVideoSlide = (index, options = {}) => {
  if (videoSlides.length === 0) {
    return;
  }

  const { scrollToSlide = true } = options;

  const boundedIndex = ((index % videoSlides.length) + videoSlides.length) % videoSlides.length;
  activeVideoIndex = boundedIndex;

  videoSlides.forEach((slide, slideIndex) => {
    slide.classList.toggle("is-active", slideIndex === boundedIndex);
  });

  videoDots.forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === boundedIndex);
  });

  updateMuteButtons();

  if (scrollToSlide && videoStage) {
    const targetLeft = boundedIndex * videoStage.clientWidth;
    videoStage.scrollTo({ left: targetLeft, behavior: "smooth" });
  }

  if (videoSectionInView) {
    playActiveVideo();
  }
};

const bindVideoStageScroll = () => {
  if (!videoStage) {
    return;
  }

  videoStage.addEventListener("scroll", () => {
    window.clearTimeout(videoScrollSyncTimer);
    videoScrollSyncTimer = window.setTimeout(() => {
      const width = videoStage.clientWidth || 1;
      const scrolledIndex = Math.round(videoStage.scrollLeft / width);
      setActiveVideoSlide(scrolledIndex, { scrollToSlide: false });
    }, 90);
  });
};

const bindVideoWheelNavigation = () => {
  if (!videoStage) {
    return;
  }

  videoStage.addEventListener(
    "wheel",
    (event) => {
      if (videoSlides.length <= 1) {
        return;
      }

      if (event.target instanceof Element && event.target.closest(".video-mute-toggle")) {
        return;
      }

      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 10 || videoWheelLocked) {
        return;
      }

      event.preventDefault();
      videoWheelLocked = true;
      setActiveVideoSlide(delta > 0 ? activeVideoIndex + 1 : activeVideoIndex - 1);

      window.setTimeout(() => {
        videoWheelLocked = false;
      }, 380);
    },
    { passive: false },
  );
};

const requestVideoFullscreen = (videoElement) => {
  if (!videoElement) {
    return;
  }

  const fullscreenFn =
    videoElement.requestFullscreen ||
    videoElement.webkitEnterFullscreen ||
    videoElement.webkitRequestFullscreen ||
    videoElement.msRequestFullscreen;

  if (typeof fullscreenFn === "function") {
    try {
      fullscreenFn.call(videoElement);
    } catch (error) {
      console.warn("Unable to open video fullscreen", error);
    }
  }
};

const bindMobileVideoOpen = () => {
  const isMobileViewport = window.matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  if (!isMobileViewport) {
    return;
  }

  videoSlides.forEach((slide, index) => {
    const video = getSlideVideo(slide);
    if (!video) {
      return;
    }

    video.addEventListener("click", () => {
      setActiveVideoSlide(index);
      userRequestedSound = true;
      video.muted = false;
      video.controls = true;
      playActiveVideo();
      requestVideoFullscreen(video);
    });
  });
};

const renderVideoCarousel = (videos) => {
  if (!videoStage || !videoDotsContainer) {
    return;
  }

  videoStage.innerHTML = "";
  videoDotsContainer.innerHTML = "";

  videos.forEach((videoItem, index) => {
    const article = document.createElement("article");
    article.className = `video-slide${index === 0 ? " is-active" : ""}`;
    article.dataset.videoIndex = String(index);

    const video = document.createElement("video");
    video.className = "work-video";
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("preload", "metadata");
    if (videoItem.poster) {
      video.poster = videoItem.poster;
    }

    const source = document.createElement("source");
    source.src = videoItem.src;
    source.type = "video/mp4";
    video.appendChild(source);

    const muteButton = document.createElement("button");
    muteButton.type = "button";
    muteButton.className = "video-mute-toggle";
    muteButton.setAttribute("aria-label", "Enable sound");
    muteButton.textContent = "Enable sound";

    const title = document.createElement("h3");
    title.textContent = videoItem.title || `Video ${index + 1}`;

    article.appendChild(video);
    article.appendChild(muteButton);
    article.appendChild(title);
    videoStage.appendChild(article);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `video-dot${index === 0 ? " is-active" : ""}`;
    dot.dataset.videoDot = String(index);
    dot.setAttribute("aria-label", `Video ${index + 1}`);
    videoDotsContainer.appendChild(dot);
  });

  videoSlides = Array.from(videoStage.querySelectorAll(".video-slide"));
  videoDots = Array.from(videoDotsContainer.querySelectorAll(".video-dot"));
  muteToggles = Array.from(videoStage.querySelectorAll(".video-mute-toggle"));
};

const bindVideoControls = () => {
  videoPrev?.addEventListener("click", () => {
    setActiveVideoSlide(activeVideoIndex - 1);
  });

  videoNext?.addEventListener("click", () => {
    setActiveVideoSlide(activeVideoIndex + 1);
  });

  videoDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const nextIndex = Number(dot.dataset.videoDot || 0);
      setActiveVideoSlide(nextIndex);
    });
  });

  muteToggles.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (index !== activeVideoIndex) {
        setActiveVideoSlide(index);
      }

      userRequestedSound = !userRequestedSound;
      playActiveVideo();
      updateMuteButtons();
    });
  });
};

const initVideoCarousel = async () => {
  if (!videoSection || !videoStage || !videoDotsContainer) {
    return;
  }

  try {
    let manifest = [];
    let response = await fetch("assets/videos/manifest.json", { cache: "no-store" });

    // Backward-compatible fallback for older project structure.
    if (!response.ok) {
      response = await fetch("assets/video/manifest.json", { cache: "no-store" });
    }

    if (!response.ok) {
      throw new Error("Unable to load video manifest");
    }

    manifest = await response.json();
    const videos = Array.isArray(manifest)
      ? manifest.filter((item) => typeof item?.src === "string" && item.src.trim() !== "")
      : [];

    if (videos.length === 0) {
      return;
    }

    renderVideoCarousel(videos);
    bindVideoControls();
    bindVideoStageScroll();
    bindVideoWheelNavigation();
    bindMobileVideoOpen();

    const videoObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        videoSectionInView = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0.52);

        if (videoSectionInView) {
          playActiveVideo();
        } else {
          pauseNonActiveVideos(-1);
        }
      },
      { threshold: [0.2, 0.52, 0.8] },
    );

    videoObserver.observe(videoSection);
    setActiveVideoSlide(0, { scrollToSlide: false });
  } catch (error) {
    console.error(error);
  }
};

initVideoCarousel();
