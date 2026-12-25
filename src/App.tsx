import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Activity,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Instagram,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { auth, db, functions, isFirebaseConfigured } from "./lib/firebase";
import type { BusinessHours, Reservation, Service } from "./types";

const days = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;

const EGP = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 0,
});

type SlotResponse = { slots: string[] };
type BookingResponse = { reference: string; status: "pending" };

function App() {
  const isAdminRoute = window.location.pathname.startsWith("/admin");
  const [services, setServices] = useState<Service[]>([]);
  const [serviceError, setServiceError] = useState("");
  const [bookingService, setBookingService] = useState<Service | null>(null);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, "services"), where("isPublished", "==", true)),
      (snapshot) => {
        setServices(
          snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }) as Service)
            .sort((left, right) => left.sortOrder - right.sortOrder),
        );
        setServiceError("");
      },
      (error) => setServiceError(error.message),
    );
  }, []);

  if (isAdminRoute) {
    return <Admin />;
  }

  return (
    <>
      <Landing
        services={services}
        serviceError={serviceError}
        onBook={setBookingService}
      />
      {bookingService && (
        <BookingDialog
          services={services}
          initialService={bookingService}
          onClose={() => setBookingService(null)}
        />
      )}
    </>
  );
}

function Landing({
  services,
  serviceError,
  onBook,
}: {
  services: Service[];
  serviceError: string;
  onBook: (service: Service) => void;
}) {
  const [headerCompact, setHeaderCompact] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const publishedServices = services.filter((service) => service.isPublished);

  useEffect(() => {
    const updateHeader = () => setHeaderCompact(window.scrollY > 26);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealItems = document.querySelectorAll<HTMLElement>("[data-reveal]");
    let revealObserver: IntersectionObserver | undefined;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver?.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      revealItems.forEach((item) => revealObserver?.observe(item));
    }

    let sectionObserver: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      sectionObserver = new IntersectionObserver((entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0];
        if (visibleSection) setActiveSection(visibleSection.target.id);
      }, { rootMargin: "-20% 0px -70% 0px" });
      ["about", "services", "community", "contact"].forEach((id) => {
        const section = document.getElementById(id);
        if (section) sectionObserver?.observe(section);
      });
    }

    return () => {
      window.removeEventListener("scroll", updateHeader);
      revealObserver?.disconnect();
      sectionObserver?.disconnect();
    };
  }, []);

  const openBooking = (service?: Service) => {
    if (service) {
      onBook(service);
      return;
    }
    if (publishedServices[0]) {
      onBook(publishedServices[0]);
      return;
    }
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <div className={`site-header-wrap${headerCompact ? " is-compact" : ""}`}>
        <div className="topline">
          <span>HELIÓPOLIS <i /> CAIRO, EGYPT</span>
          <span className="topline-right">M13 RECOVERY HUB <span className="topline-divider">/</span> EST. FOR THE WORK</span>
        </div>
        <header className="site-header">
          <a className="brand" href="#home" aria-label="M13 Recovery Hub home">
            <img className="brand-logo-light" src="/assets/m13-recovery-hub-white.png" alt="" />
            <img className="brand-logo-dark" src="/assets/m13-recovery-hub-navy.png" alt="M13 Recovery Hub" />
          </a>
          <nav className="nav-links" aria-label="Main navigation">
            <a href="#about">ABOUT</a>
            <a href="#services">SERVICES</a>
            <a href="#community">COMMUNITY</a>
            <a href="#contact">CONTACT</a>
            <button className="nav-book" onClick={() => openBooking()}>
              BOOK A SESSION <ArrowUpRight size={15} />
            </button>
          </nav>
        </header>
      </div>

      <main className="public-site">
        <section className="hero" id="home">
          <div className="hero-monogram" aria-hidden="true">M13</div>
          <div className="hero-content">
            <div className="eyebrow hero-label" data-reveal>
              <span className="eyebrow-rule" /> M13 RECOVERY HUB <span className="label-slash">/</span> HELIOPOLIS, CAIRO
            </div>
            <h1 data-reveal>WHERE<br /><span>CHAMPIONS</span><br />RECOVER<span className="hero-period">.</span></h1>
            <div className="hero-bottom" data-reveal>
              <p>Recovery is not an afterthought.<br />It is part of performance.</p>
              <div className="hero-actions">
                <button className="button button-light" onClick={() => openBooking()}>
                  BOOK YOUR SESSION <ArrowUpRight size={16} />
                </button>
                <a className="hero-secondary" href="#about">DISCOVER M13 <ArrowDownRight size={15} /></a>
              </div>
            </div>
          </div>
          <div className="hero-index"><span>01</span><i /> SPORTS RECOVERY</div>
          <div className="hero-edge-note">MOVE WELL / RETURN WITH INTENTION</div>
        </section>

        <section className="brand-statement" id="approach">
          <div className="statement-index section-marker" data-reveal>01 <span>/</span> THE M13 APPROACH</div>
          <div className="statement-copy" data-reveal>
            <p>TRAINING IS ONLY<br />PART OF THE WORK.</p>
            <h2>Recovery belongs<br />in the process.</h2>
          </div>
          <p className="statement-foot" data-reveal>
            A considered space for recovery services in Heliopolis. Built around the people who put in the work.
          </p>
          <span className="statement-watermark" aria-hidden="true">M13</span>
        </section>

        <section className="about-section" id="about">
          <div className="about-visual" data-reveal>
            <img src="/assets/athlete-conditioning.webp" alt="Athlete moving through a floor conditioning session" loading="lazy" />
            <div className="image-caption"><span>02 / MOVEMENT & RECOVERY</span><span>EDITORIAL IMAGE</span></div>
          </div>
          <div className="about-copy" data-reveal>
            <div className="section-marker"><span>02</span> <i /> A PLACE TO RESET</div>
            <h2>RECOVERY<br />IS PART OF<br /><em>THE PROCESS.</em></h2>
            <p>
              M13 Recovery Hub is a focused space for people who train, move, and want to give recovery its place in the routine.
            </p>
            <a className="editorial-link" href="#services">EXPLORE THE SESSIONS <ArrowUpRight size={16} /></a>
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="services-heading" data-reveal>
            <div>
              <div className="section-marker"><span>03</span> <i /> THE SESSION COLLECTION</div>
              <h2>MAKE ROOM<br /><em>TO RECOVER.</em></h2>
            </div>
            <p>Find a session that meets you where you are. Service details and availability are managed by the M13 team.</p>
          </div>
          {serviceError && (
            <div className="inline-error" role="alert">
              We couldn’t load the service list. Please try again later.
            </div>
          )}
          {publishedServices.length === 0 ? (
            <div className="empty-services">
              <span className="empty-index">M13 / SESSIONS</span>
              <h3>SESSIONS ARE<br />BEING PREPARED.</h3>
              <p>Published recovery services will appear here.</p>
            </div>
          ) : (
            <div className="service-list">
              {publishedServices.map((service, index) => {
                const image = service.imageUrl || [
                  "/assets/hero-training.webp",
                  "/assets/athlete-conditioning.webp",
                  "/assets/strength-session.webp",
                ][index % 3];
                return (
                  <article className={`service-entry${index % 2 ? " service-entry-reverse" : ""}`} key={service.id} data-reveal>
                    <figure className="service-visual">
                      <img src={image} alt="" loading="lazy" />
                      <figcaption><span>SESSION</span><span>{String(index + 1).padStart(2, "0")}</span></figcaption>
                    </figure>
                    <div className="service-details">
                      <div className="service-kicker">M13 / RECOVERY SERVICE</div>
                      <h3>{service.name}</h3>
                      <p>{service.description}</p>
                      <div className="service-meta">
                        <span><Clock3 size={14} /> {service.durationMinutes} MINUTES</span>
                        <strong>{EGP.format(service.priceEgp)}</strong>
                      </div>
                      <button className="editorial-link" onClick={() => openBooking(service)}>
                        BOOK THIS SESSION <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="community-section" id="community">
          <div className="community-copy" data-reveal>
            <div className="section-marker"><span>04</span> <i /> THE WORK CONTINUES</div>
            <h2>BUILT AROUND<br /><em>THE WORK.</em></h2>
            <p>Training days, recovery days, and all the effort in between. Follow along with the M13 community.</p>
            <a className="editorial-link" href="https://www.instagram.com/m13_recoveryhub/" target="_blank" rel="noreferrer">
              FOLLOW @M13_RECOVERYHUB <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="community-visual" data-reveal>
            <img src="/assets/strength-session.webp" alt="Athlete preparing for a strength training session" loading="lazy" />
            <div className="community-image-note"><span>ATHLETIC TRAINING</span><span>EDITORIAL IMAGE</span></div>
          </div>
        </section>

        <section className="closing-cta" data-reveal>
          <div className="section-marker"><span>05</span> <i /> WHEN YOU’RE READY</div>
          <h2>YOUR RECOVERY<br /><em>STARTS HERE.</em></h2>
          <button className="button button-light" onClick={() => openBooking()}>
            BOOK YOUR SESSION <ArrowUpRight size={16} />
          </button>
          <span className="closing-mark" aria-hidden="true">13</span>
        </section>

        <footer className="site-footer" id="contact">
          <div className="footer-main">
            <div className="footer-brand">
              <img src="/assets/m13-recovery-hub-white.png" alt="M13 Recovery Hub" loading="lazy" />
              <p>WHERE CHAMPIONS RECOVER.</p>
            </div>
            <div className="footer-location">
              <span className="section-marker">FIND THE HUB</span>
              <p><MapPin size={14} /> Heliopolis, Cairo, Egypt</p>
              <span className="footer-note">Visit by reservation.</span>
            </div>
            <a
              className="instagram-link"
              href="https://www.instagram.com/m13_recoveryhub/"
              target="_blank"
              rel="noreferrer"
            >
              <Instagram size={17} /> @M13_RECOVERYHUB <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} M13 RECOVERY HUB</span>
            <span>HELIÓPOLIS / CAIRO</span>
            <a href="/admin"><LockKeyhole size={12} /> STAFF ACCESS</a>
          </div>
        </footer>
      </main>
      <nav className="mobile-dock public-mobile-dock" aria-label="Mobile navigation">
        <a className={activeSection === "about" ? "dock-active" : undefined} aria-current={activeSection === "about" ? "location" : undefined} href="#about" aria-label="About M13"><Activity size={17} /><span>ABOUT</span></a>
        <a className={activeSection === "services" ? "dock-active" : undefined} aria-current={activeSection === "services" ? "location" : undefined} href="#services" aria-label="Services"><Sparkles size={17} /><span>SERVICES</span></a>
        <a className={activeSection === "community" ? "dock-active" : undefined} aria-current={activeSection === "community" ? "location" : undefined} href="#community" aria-label="Community"><Instagram size={17} /><span>COMMUNITY</span></a>
        <a className={activeSection === "contact" ? "dock-active" : undefined} aria-current={activeSection === "contact" ? "location" : undefined} href="#contact" aria-label="Contact"><MapPin size={17} /><span>CONTACT</span></a>
        <button className="dock-book" type="button" onClick={() => openBooking()}><CalendarDays size={17} /><span>BOOK</span></button>
      </nav>
    </>
  );
}

function BookingDialog({
  services,
  initialService,
  onClose,
}: {
  services: Service[];
  initialService: Service;
  onClose: () => void;
}) {
  const [serviceId, setServiceId] = useState(initialService.id);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState("");
  const service = services.find((item) => item.id === serviceId);
  const minDate = useMemo(() => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }, []);

  useEffect(() => {
    if (!functions || !date || !serviceId) {
      setSlots([]);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    setSlots([]);
    setTime("");
    setFormError("");
    httpsCallable<{ serviceId: string; date: string }, SlotResponse>(
      functions,
      "getAvailableSlots",
    )({ serviceId, date })
      .then(({ data }) => {
        if (active) setSlots(data.slots);
      })
      .catch((error: Error) => {
        if (active) setFormError(error.message);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [date, serviceId]);

  function continueToDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setStep(2);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!functions || !service) {
      setFormError("Firebase is not configured yet. See the project setup guide.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setFormError("");
    try {
      const { data } = await httpsCallable<
        {
          serviceId: string;
          date: string;
          startTime: string;
          customerName: string;
          phone: string;
          whatsapp: string;
          email: string;
          notes: string;
        },
        BookingResponse
      >(functions, "createReservation")({
        serviceId,
        date,
        startTime: time,
        customerName: String(formData.get("customerName") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        whatsapp: String(formData.get("whatsapp") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        notes: String(formData.get("notes") || "").trim(),
      });
      setReference(data.reference);
      setMessage("Your request has been received. The M13 team will confirm your session.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The reservation could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <aside className="booking-rail">
          <a href="/" className="booking-logo"><img src="/assets/m13-recovery-hub-white.png" alt="M13 Recovery Hub" /></a>
          <div>
            <span className="booking-rail-label">THE M13 SESSION</span>
            <p>Make time<br />to reset.</p>
          </div>
          <span className="booking-rail-bottom">HELIÓPOLIS / CAIRO</span>
        </aside>
        <div className="booking-main">
          <button className="modal-close" onClick={onClose} aria-label="Close booking form"><X /></button>
          {reference ? (
            <div className="booking-success">
              <div className="success-icon"><Check size={22} /></div>
              <div className="section-marker">REQUEST RECEIVED</div>
              <h2 id="booking-title">YOU’RE<br /><em>ON THE WAY.</em></h2>
              <p>{message}</p>
              <div className="reference-box"><span>REFERENCE</span><strong>{reference}</strong></div>
              <button className="button button-dark" onClick={onClose}>DONE <ArrowRight size={16} /></button>
            </div>
          ) : (
            <>
              <div className="booking-heading">
                <div className="section-marker">RESERVE YOUR SESSION</div>
                <h2 id="booking-title">LET’S MAKE<br /><em>ROOM TO RECOVER.</em></h2>
              </div>
              {!isFirebaseConfigured && (
                <div className="setup-notice">
                  Firebase is not connected yet. Booking will be enabled after project setup.
                </div>
              )}
              <div className="booking-progress" aria-label={`Step ${step} of 2`}>
                <div className={step === 1 ? "progress-step current" : "progress-step complete"}>
                  <span>{step === 1 ? "01" : <Check size={13} />}</span><b>SESSION</b>
                </div>
                <i className={step === 2 ? "progress-line active" : "progress-line"} />
                <div className={step === 2 ? "progress-step current" : "progress-step"}>
                  <span>02</span><b>YOUR DETAILS</b>
                </div>
              </div>
              <form className="booking-form" onSubmit={step === 1 ? continueToDetails : submit}>
                {step === 1 ? (
                  <div className="booking-step-content">
                    <label>
                      SELECT A SESSION
                      <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} required>
                        {services.map((item) => (
                          <option key={item.id} value={item.id}>{item.name} · {EGP.format(item.priceEgp)}</option>
                        ))}
                      </select>
                    </label>
                    <div className="form-two">
                      <label>
                        PREFERRED DATE
                        <input type="date" name="date" value={date} min={minDate} onChange={(event) => setDate(event.target.value)} required />
                      </label>
                      <label>
                        AVAILABLE TIME
                        <select value={time} onChange={(event) => setTime(event.target.value)} required disabled={!date || loadingSlots}>
                          <option value="">{loadingSlots ? "CHECKING AVAILABILITY…" : "CHOOSE A TIME"}</option>
                          {slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                        </select>
                      </label>
                    </div>
                    {date && !loadingSlots && slots.length === 0 && (
                      <p className="field-note">No available times for this date. Choose another day.</p>
                    )}
                    {service && (
                      <div className="booking-summary">
                        <span>{service.durationMinutes} MINUTES <i /> {date || "DATE TO BE SELECTED"}{time && ` · ${time}`}</span>
                        <strong>{EGP.format(service.priceEgp)}</strong>
                      </div>
                    )}
                    {formError && <p className="form-error" role="alert">{formError}</p>}
                    <button className="button button-dark submit-booking" type="submit" disabled={!date || !time}>
                      CONTINUE TO YOUR DETAILS <ArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="booking-step-content">
                    <div className="booking-review">
                      <span>{service?.name}</span>
                      <span>{date} / {time}</span>
                      <strong>{service ? EGP.format(service.priceEgp) : ""}</strong>
                    </div>
                    <label>
                      FULL NAME
                      <input name="customerName" autoComplete="name" required maxLength={100} placeholder="Your name" />
                    </label>
                    <div className="form-two">
                      <label>
                        PHONE
                        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="+20" />
                      </label>
                      <label>
                        WHATSAPP <span className="optional">OPTIONAL</span>
                        <input name="whatsapp" type="tel" maxLength={30} placeholder="Same as phone" />
                      </label>
                    </div>
                    <label>
                      EMAIL <span className="optional">OPTIONAL</span>
                      <input name="email" type="email" autoComplete="email" maxLength={200} placeholder="you@example.com" />
                    </label>
                    <label>
                      NOTE FOR THE TEAM <span className="optional">OPTIONAL</span>
                      <textarea name="notes" rows={2} maxLength={500} placeholder="Anything you would like us to know" />
                    </label>
                    {formError && <p className="form-error" role="alert">{formError}</p>}
                    <div className="booking-actions">
                      <button className="booking-back" type="button" onClick={() => setStep(1)}>BACK TO SESSION</button>
                      <button className="button button-dark submit-booking" type="submit" disabled={submitting || !isFirebaseConfigured || services.length === 0}>
                        {submitting ? <LoaderCircle className="spin" size={16} /> : null}
                        {submitting ? "SENDING REQUEST…" : "REQUEST RESERVATION"}
                        {!submitting && <ArrowRight size={16} />}
                      </button>
                    </div>
                    <p className="booking-disclaimer">Your request remains pending until the M13 team confirms it.</p>
                  </div>
                )}
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeDashboardSection, setActiveDashboardSection] = useState("reservations");
  const [accessError, setAccessError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [adminServices, setAdminServices] = useState<Service[]>([]);
  const [reservationError, setReservationError] = useState("");
  const [hours, setHours] = useState<BusinessHours>({});
  const [hoursMessage, setHoursMessage] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [serviceDuration, setServiceDuration] = useState("60");
  const [servicePrice, setServicePrice] = useState("");
  const [adminMessage, setAdminMessage] = useState("");

  useEffect(() => {
    if (!isStaff) return;
    const sectionIds = ["reservations", "services-admin", "hours-admin"];
    const updateActiveSection = () => {
      let activeSection = sectionIds[0];
      for (const id of sectionIds) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.4) {
          activeSection = id;
        }
      }
      setActiveDashboardSection(activeSection);
    };
    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  }, [isStaff]);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    let stopProfile: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, (nextUser) => {
      stopProfile?.();
      stopProfile = undefined;
      setUser(nextUser);
      setAuthReady(true);
      setAccessError("");
      setIsStaff(false);
      if (!nextUser || !db) return;
      stopProfile = onSnapshot(
        doc(db, "profiles", nextUser.uid),
        (profile) => {
          const role = profile.data()?.role;
          setIsStaff(role === "owner" || role === "staff");
          setAccessError(role === "owner" || role === "staff" ? "" : "This account does not have M13 admin access.");
        },
        (error) => setAccessError(error.message),
      );
    });
    return () => {
      stopAuth();
      stopProfile?.();
    };
  }, []);

  useEffect(() => {
    if (!db || !isStaff) return;
    const stopServices = onSnapshot(
      query(collection(db, "services"), orderBy("sortOrder", "asc")),
      (snapshot) => setAdminServices(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Service)),
      (error) => setAdminMessage(error.message),
    );
    const stopReservations = onSnapshot(
      query(collection(db, "reservations"), orderBy("createdAt", "desc")),
      (snapshot) => {
        setReservations(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Reservation));
        setReservationError("");
      },
      (error) => setReservationError(error.message),
    );
    const stopHours = onSnapshot(doc(db, "businessSettings", "main"), (snapshot) => {
      setHours((snapshot.data()?.businessHours as BusinessHours) || {});
    });
    return () => { stopServices(); stopReservations(); stopHours(); };
  }, [isStaff]);

  async function login(event: FormEvent) {
    event.preventDefault();
    if (!auth) return;
    setLoginError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Sign-in failed.");
    }
  }

  async function createService(event: FormEvent) {
    event.preventDefault();
    if (!db) return;
    try {
      await addDoc(collection(db, "services"), {
        name: serviceName.trim(),
        description: serviceDescription.trim(),
        durationMinutes: Number(serviceDuration),
        priceEgp: Number(servicePrice),
        isPublished: true,
        sortOrder: adminServices.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setServiceName("");
      setServiceDescription("");
      setServicePrice("");
      setAdminMessage("Service published on the website.");
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not save this service.");
    }
  }

  async function toggleService(service: Service) {
    if (!db) return;
    try {
      await updateDoc(doc(db, "services", service.id), {
        isPublished: !service.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not update this service.");
    }
  }

  async function updateStatus(reservation: Reservation, status: Reservation["status"]) {
    if (!db) return;
    try {
      await updateDoc(doc(db, "reservations", reservation.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Could not update this reservation.");
    }
  }

  async function saveHours(event: FormEvent) {
    event.preventDefault();
    if (!db) return;
    try {
      await setDoc(doc(db, "businessSettings", "main"), { businessHours: hours }, { merge: true });
      setHoursMessage("Availability settings saved.");
    } catch (error) {
      setHoursMessage(error instanceof Error ? error.message : "Could not save business hours.");
    }
  }

  if (!isFirebaseConfigured) {
    return (
      <div className="admin-screen">
        <a href="/" className="admin-back">← BACK TO WEBSITE</a>
        <div className="admin-auth-card">
          <div className="admin-lock"><LockKeyhole /></div>
          <div className="section-marker">M13 / BUSINESS ADMIN</div>
          <h1>YOUR CONTROL<br /><em>ROOM.</em></h1>
          <div className="setup-notice">
            Firebase is not connected yet. Add the project settings from the setup guide to activate secure admin access.
          </div>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return <div className="admin-screen"><LoaderCircle className="spin" /></div>;
  }

  if (!user || !isStaff) {
    return (
      <div className="admin-screen">
        <a href="/" className="admin-back">← BACK TO WEBSITE</a>
        <form className="admin-auth-card" onSubmit={login}>
          <div className="admin-lock"><ShieldCheck /></div>
          <div className="section-marker">M13 / SECURE STAFF ACCESS</div>
          <h1>YOUR CONTROL<br /><em>ROOM.</em></h1>
          {!user ? (
            <>
              <label>ADMIN EMAIL<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
              <label>PASSWORD<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
              {loginError && <p className="form-error">{loginError}</p>}
              <button className="button button-dark">SIGN IN <ArrowRight size={16} /></button>
            </>
          ) : (
            <>
              <p className="field-note">{accessError || "Checking account permissions…"}</p>
              {accessError && <button type="button" className="button button-outline-dark" onClick={() => void signOut(auth!)}>SIGN OUT</button>}
            </>
          )}
          <p className="admin-footnote">Admin accounts are created and assigned a role in Firebase.</p>
        </form>
      </div>
    );
  }

  return (
    <div className={`dashboard${sidebarCollapsed ? " dashboard-sidebar-collapsed" : ""}`}>
      <aside className="dashboard-sidebar">
        <div className="dash-brand-row">
          <a href="/" className="dash-brand"><img src="/assets/m13-recovery-hub-white.png" alt="M13 Recovery Hub" /></a>
          <button
            className="dashboard-sidebar-toggle"
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            {sidebarCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
        <span className="section-marker">BUSINESS ADMIN</span>
        <nav className="mobile-dock dashboard-mobile-dock" aria-label="Admin sections">
          <a className={activeDashboardSection === "reservations" ? "dash-nav-active" : undefined} aria-current={activeDashboardSection === "reservations" ? "location" : undefined} href="#reservations" aria-label="Reservations" title={sidebarCollapsed ? "Reservations" : undefined}><CalendarDays size={17} /><span>Reservations</span></a>
          <a className={activeDashboardSection === "services-admin" ? "dash-nav-active" : undefined} aria-current={activeDashboardSection === "services-admin" ? "location" : undefined} href="#services-admin" aria-label="Services" title={sidebarCollapsed ? "Services" : undefined}><Sparkles size={17} /><span>Services</span></a>
          <a className={activeDashboardSection === "hours-admin" ? "dash-nav-active" : undefined} aria-current={activeDashboardSection === "hours-admin" ? "location" : undefined} href="#hours-admin" aria-label="Availability" title={sidebarCollapsed ? "Availability" : undefined}><Clock3 size={17} /><span>Availability</span></a>
        </nav>
        <div className="dash-sidebar-bottom">
          <span><span className="status-dot" /><span className="dash-status-label">FIREBASE CONNECTED</span></span>
          <button aria-label="Sign out" onClick={() => void signOut(auth!)}><LogOut size={16} /><span className="dash-sign-out-label">SIGN OUT</span></button>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div><div className="section-marker">M13 / CONTROL ROOM</div><h1>THE DAILY<br /><em>LINE-UP.</em></h1></div>
          <div className="dashboard-user"><span>{user.email}</span><div>{user.email?.slice(0, 1).toUpperCase()}</div></div>
        </header>
        <div className="dashboard-content">
          <section className="dashboard-stats">
            <div><span>TOTAL REQUESTS</span><strong>{reservations.length}</strong></div>
            <div><span>AWAITING CONFIRMATION</span><strong>{reservations.filter((item) => item.status === "pending").length}</strong></div>
            <div><span>CONFIRMED</span><strong>{reservations.filter((item) => item.status === "confirmed").length}</strong></div>
            <div><span>PUBLISHED SERVICES</span><strong>{adminServices.filter((item) => item.isPublished).length}</strong></div>
          </section>
          <section className="admin-panel" id="reservations">
            <div className="panel-heading"><div><div className="section-marker">YOUR BOOKINGS</div><h2>RESERVATIONS</h2></div><span className="panel-count">{reservations.length} TOTAL</span></div>
            {reservationError && <p className="form-error">{reservationError}</p>}
            {reservations.length === 0 ? (
              <div className="admin-empty">No reservations yet. New booking requests will appear here.</div>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>CLIENT / REF</th><th>SESSION</th><th>DATE / TIME</th><th>PRICE</th><th>STATUS</th><th>ACTION</th></tr></thead>
                  <tbody>{reservations.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.customerName}</strong><small>{item.reference} · {item.phone}</small></td>
                      <td>{item.serviceName}</td>
                      <td>{item.date}<small>{item.startTime}</small></td>
                      <td>{EGP.format(item.priceEgp)}</td>
                      <td><span className={`status-pill status-${item.status}`}>{item.status}</span></td>
                      <td>
                        {item.status === "pending" && <button className="table-action" onClick={() => void updateStatus(item, "confirmed")}>CONFIRM</button>}
                        {item.status === "confirmed" && <button className="table-action" onClick={() => void updateStatus(item, "completed")}>COMPLETE</button>}
                        {["pending", "confirmed"].includes(item.status) && <button className="table-action muted-action" onClick={() => void updateStatus(item, "cancelled")}>CANCEL</button>}
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-panel" id="services-admin">
            <div className="panel-heading"><div><div className="section-marker">PUBLIC WEBSITE</div><h2>SERVICES</h2></div></div>
            <div className="service-admin-list">
              {adminServices.map((service) => (
                <div className="service-admin-row" key={service.id}>
                  <div><strong>{service.name}</strong><span>{service.durationMinutes} MIN · {EGP.format(service.priceEgp)}</span></div>
                  <button className={`publish-toggle ${service.isPublished ? "is-published" : ""}`} onClick={() => void toggleService(service)}>
                    {service.isPublished ? "PUBLISHED" : "HIDDEN"}
                  </button>
                </div>
              ))}
              {adminServices.length === 0 && <div className="admin-empty">Create your first service to publish it on the website.</div>}
            </div>
            <form className="create-service-form" onSubmit={createService}>
              <div className="section-marker"><Plus size={14} /> ADD A SERVICE</div>
              <label>SERVICE NAME<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} required maxLength={80} /></label>
              <label>DESCRIPTION<input value={serviceDescription} onChange={(event) => setServiceDescription(event.target.value)} required maxLength={300} /></label>
              <div className="form-two">
                <label>DURATION / MIN<input type="number" min="15" max="360" step="15" value={serviceDuration} onChange={(event) => setServiceDuration(event.target.value)} required /></label>
                <label>PRICE / EGP<input type="number" min="0" step="1" value={servicePrice} onChange={(event) => setServicePrice(event.target.value)} required /></label>
              </div>
              {adminMessage && <p className="field-note">{adminMessage}</p>}
              <button className="button button-dark">PUBLISH SERVICE <ArrowRight size={16} /></button>
            </form>
          </section>

          <section className="admin-panel" id="hours-admin">
            <div className="panel-heading"><div><div className="section-marker">BOOKING RULES</div><h2>AVAILABILITY</h2></div></div>
            <form className="hours-form" onSubmit={saveHours}>
              <p className="field-note">Set actual opening hours before customers can choose a slot. All times use Cairo local time.</p>
              {days.map(([key, label]) => {
                const current = hours[key] || { enabled: false, open: "", close: "" };
                return (
                  <div className="hours-row" key={key}>
                    <label className="day-check"><input type="checkbox" checked={current.enabled} onChange={(event) => setHours({ ...hours, [key]: { ...current, enabled: event.target.checked } })} />{label}</label>
                    <div className="hours-time">
                      <span>OPEN</span>
                      <input type="time" aria-label={`${label} opening time`} value={current.open} required={current.enabled} disabled={!current.enabled} onChange={(event) => setHours({ ...hours, [key]: { ...current, open: event.target.value } })} />
                    </div>
                    <div className="hours-time">
                      <span>CLOSE</span>
                      <input type="time" aria-label={`${label} closing time`} value={current.close} required={current.enabled} disabled={!current.enabled} onChange={(event) => setHours({ ...hours, [key]: { ...current, close: event.target.value } })} />
                    </div>
                  </div>
                );
              })}
              {hoursMessage && <p className="field-note">{hoursMessage}</p>}
              <button className="button button-dark">SAVE AVAILABILITY <ArrowRight size={16} /></button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;
