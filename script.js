const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    navigation.classList.toggle("is-open", !isOpen);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      navigation.classList.remove("is-open");
    });
  });
}

const currentYear = document.querySelector("#current-year");
if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}

const revealTargets = document.querySelectorAll(
  ".hero-copy, .hero-visual, .intro-layout, .value-item, .services-heading, .service-card, .promise-layout, .contact-copy, .contact-details"
);

if ("IntersectionObserver" in window && revealTargets.length > 0) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -6% 0px",
    threshold: 0.12
  });

  revealTargets.forEach((target) => {
    target.classList.add("reveal-on-scroll");
    revealObserver.observe(target);
  });
}

const referenceTrack = document.querySelector(".reference-track");

if (referenceTrack) {
  const referenceSlides = Array.from(referenceTrack.querySelectorAll(".reference-slide"));
  const slideCount = referenceSlides.length;
  const referenceCarousel = referenceTrack.closest(".reference-carousel");
  const previousButton = document.querySelector(".reference-previous");
  const nextButton = document.querySelector(".reference-next");
  const playToggle = document.querySelector(".reference-play-toggle");
  const pagination = document.querySelector(".reference-pagination");
  const currentLabel = document.querySelector(".reference-current");
  const totalLabel = document.querySelector(".reference-total");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const referenceDots = [];
  let targetReference = 0;
  let scrollSettlementTimer = 0;
  let autoplayTimer = 0;
  let manuallyPaused = reducedMotion || slideCount < 2;
  let hoverPaused = false;
  let focusPaused = false;
  let pointerDown = false;
  let isLoopJump = false;

  const makeClone = (slide) => {
    const clone = slide.cloneNode(true);
    clone.classList.add("reference-clone");
    clone.setAttribute("aria-hidden", "true");
    clone.setAttribute("inert", "");
    return clone;
  };

  if (slideCount > 1) {
    referenceTrack.prepend(makeClone(referenceSlides[slideCount - 1]));
    referenceTrack.append(makeClone(referenceSlides[0]));
    referenceTrack.scrollLeft = referenceTrack.clientWidth;
  }

  const updateIndicators = (index) => {
    targetReference = index;
    if (currentLabel) {
      currentLabel.textContent = String(index + 1).padStart(2, "0");
    }

    referenceDots.forEach((dot, dotIndex) => {
      dot.setAttribute("aria-current", String(dotIndex === index));
    });
  };

  const stopAutoplay = () => {
    window.clearTimeout(autoplayTimer);
    autoplayTimer = 0;
  };

  const updatePlayToggle = () => {
    if (!playToggle) {
      return;
    }

    const paused = manuallyPaused || reducedMotion || referenceSlides.length < 2;
    const playLabel = playToggle.querySelector(".reference-play-label");
    playToggle.disabled = reducedMotion || referenceSlides.length < 2;
    playToggle.classList.toggle("is-paused", paused);
    if (playLabel) {
      playLabel.textContent = paused ? "Play" : "Pause";
    }
    playToggle.setAttribute("aria-pressed", String(paused));
    playToggle.setAttribute(
      "aria-label",
      reducedMotion
        ? "Automatic slide rotation is disabled by your motion preference"
        : paused
          ? "Resume automatic slide rotation"
          : "Pause automatic slide rotation"
    );
  };

  const scheduleAutoplay = () => {
    stopAutoplay();
    if (
      manuallyPaused ||
      reducedMotion ||
      hoverPaused ||
      focusPaused ||
      pointerDown ||
      document.visibilityState !== "visible" ||
      slideCount < 2
    ) {
      return;
    }

    autoplayTimer = window.setTimeout(() => {
      goToReference(targetReference + 1, 1);
      scheduleAutoplay();
    }, 6000);
  };

  const goToReference = (index, direction = 0) => {
    if (slideCount < 2) {
      return;
    }

    const nextIndex = (index + slideCount) % slideCount;
    let physicalIndex = nextIndex + 1;
    if (direction > 0 && targetReference === slideCount - 1 && nextIndex === 0) {
      physicalIndex = slideCount + 1;
    } else if (direction < 0 && targetReference === 0 && nextIndex === slideCount - 1) {
      physicalIndex = 0;
    }

    targetReference = nextIndex;
    referenceTrack.scrollTo({
      left: physicalIndex * referenceTrack.clientWidth,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  };

  const jumpToPhysicalSlide = (physicalIndex, logicalIndex) => {
    window.clearTimeout(scrollSettlementTimer);
    isLoopJump = true;
    referenceTrack.classList.add("is-jumping");
    referenceTrack.scrollLeft = physicalIndex * referenceTrack.clientWidth;
    updateIndicators(logicalIndex);
    window.requestAnimationFrame(() => {
      referenceTrack.classList.remove("is-jumping");
      window.requestAnimationFrame(() => {
        isLoopJump = false;
        scheduleAutoplay();
      });
    });
  };

  const settleScroll = () => {
    window.clearTimeout(scrollSettlementTimer);
    scrollSettlementTimer = 0;
    if (isLoopJump || pointerDown || slideCount === 0 || referenceTrack.clientWidth === 0) {
      return;
    }

    const physicalIndex = Math.round(referenceTrack.scrollLeft / referenceTrack.clientWidth);
    if (slideCount > 1 && physicalIndex === 0) {
      jumpToPhysicalSlide(slideCount, slideCount - 1);
      return;
    }
    if (slideCount > 1 && physicalIndex === slideCount + 1) {
      jumpToPhysicalSlide(1, 0);
      return;
    }

    const logicalIndex = Math.max(0, Math.min(slideCount - 1, physicalIndex - (slideCount > 1 ? 1 : 0)));
    updateIndicators(logicalIndex);
    scheduleAutoplay();
  };

  const scheduleScrollSettlement = () => {
    window.clearTimeout(scrollSettlementTimer);
    scrollSettlementTimer = window.setTimeout(settleScroll, 160);
  };

  if (totalLabel) {
    totalLabel.textContent = String(slideCount).padStart(2, "0");
  }

  if (slideCount === 0 && currentLabel) {
    currentLabel.textContent = "00";
  } else {
    updateIndicators(0);
  }

  if (previousButton) {
    previousButton.disabled = slideCount < 2;
    previousButton.addEventListener("click", () => {
      goToReference(targetReference - 1, -1);
      scheduleAutoplay();
    });
  }

  if (nextButton) {
    nextButton.disabled = slideCount < 2;
    nextButton.addEventListener("click", () => {
      goToReference(targetReference + 1, 1);
      scheduleAutoplay();
    });
  }

  if (playToggle) {
    playToggle.disabled = reducedMotion || slideCount < 2;
    playToggle.addEventListener("click", () => {
      manuallyPaused = !manuallyPaused;
      if (!manuallyPaused && referenceCarousel?.contains(document.activeElement)) {
        focusPaused = false;
      }
      updatePlayToggle();
      scheduleAutoplay();
    });
    updatePlayToggle();
  }

  if (pagination) {
    referenceSlides.forEach((slide, index) => {
      const dot = document.createElement("button");
      const title = slide.querySelector("h3")?.textContent?.trim() || `project ${index + 1}`;
      dot.className = "reference-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `Show ${title}`);
      dot.setAttribute("aria-current", String(index === 0));
      dot.addEventListener("click", () => {
        goToReference(index);
        scheduleAutoplay();
      });
      pagination.append(dot);
      referenceDots.push(dot);
    });
  }

  referenceTrack.addEventListener("scroll", () => {
    if (isLoopJump) {
      return;
    }

    scheduleScrollSettlement();
  }, { passive: true });
  referenceTrack.addEventListener("scrollend", settleScroll);

  referenceTrack.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToReference(targetReference - 1, -1);
      scheduleAutoplay();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToReference(targetReference + 1, 1);
      scheduleAutoplay();
    }
  });

  if (referenceCarousel) {
    if (window.matchMedia("(hover: hover)").matches) {
      referenceCarousel.addEventListener("pointerenter", () => {
        hoverPaused = true;
        scheduleAutoplay();
      });
      referenceCarousel.addEventListener("pointerleave", () => {
        hoverPaused = false;
        scheduleAutoplay();
      });
    }

    referenceCarousel.addEventListener("focusin", () => {
      focusPaused = true;
      scheduleAutoplay();
    });
    referenceCarousel.addEventListener("focusout", (event) => {
      if (!referenceCarousel.contains(event.relatedTarget)) {
        focusPaused = false;
        scheduleAutoplay();
      }
    });
    referenceCarousel.addEventListener("pointerdown", () => {
      pointerDown = true;
      scheduleAutoplay();
    });
    window.addEventListener("pointerup", () => {
      pointerDown = false;
      scheduleScrollSettlement();
      scheduleAutoplay();
    });
    window.addEventListener("pointercancel", () => {
      pointerDown = false;
      scheduleScrollSettlement();
      scheduleAutoplay();
    });
  }

  document.addEventListener("visibilitychange", scheduleAutoplay);

  window.addEventListener("resize", () => {
    if (slideCount === 0) {
      return;
    }

    const physicalIndex = slideCount > 1 ? targetReference + 1 : 0;
    jumpToPhysicalSlide(physicalIndex, targetReference);
  });

  scheduleAutoplay();
}