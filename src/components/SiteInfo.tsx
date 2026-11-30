import React, { useEffect } from "react";
import { useTourStore } from "../store/tourStore";
import type { ContactInfo, SocialNetwork } from "../types/tour";
import { Icon } from "./icons";
import "./SiteInfo.scss";

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  linkedin: "LinkedIn",
};

const whatsappUrl = (contact?: ContactInfo) => {
  if (!contact?.whatsapp) return null;
  const number = contact.whatsapp.replace(/\D/g, "");
  const text = contact.whatsappMessage
    ? `?text=${encodeURIComponent(contact.whatsappMessage)}`
    : "";
  return `https://wa.me/${number}${text}`;
};

const hasAboutContent = (site: ReturnType<typeof useSite>) => {
  if (!site) return false;
  const { about, contact, social } = site;
  return Boolean(
    about?.description ||
      about?.schedule?.length ||
      about?.amenities?.length ||
      about?.details?.length ||
      (contact && Object.values(contact).some(Boolean)) ||
      social?.length
  );
};

const useSite = () => useTourStore((s) => s.tourConfig.site);

/** Logo y nombre de la marca. */
export const BrandHeader: React.FC = () => {
  const site = useSite();
  if (!site?.brand) return null;
  const { name, logo } = site.brand;
  if (!name && !logo) return null;

  return (
    <div className="brand-header">
      {logo && <img className="brand-header__logo" src={logo} alt={name} />}
      {name && <span className="brand-header__name">{name}</span>}
    </div>
  );
};

/** Botones de CTA, WhatsApp y "Más información" (dentro de la tarjeta inferior). */
export const SiteActions: React.FC = () => {
  const site = useSite();
  const setInfoPanelOpen = useTourStore((s) => s.setInfoPanelOpen);
  if (!site) return null;

  const wa = whatsappUrl(site.contact);
  const showInfo = hasAboutContent(site);
  if (!site.cta && !wa && !showInfo) return null;

  return (
    <div className="site-actions">
      {site.cta && (
        <a
          className="site-actions__btn site-actions__btn--cta"
          href={site.cta.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {site.cta.label}
        </a>
      )}
      {wa && (
        <a
          className="site-actions__btn site-actions__btn--whatsapp"
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="whatsapp" size={18} />
          WhatsApp
        </a>
      )}
      {showInfo && (
        <button
          className="site-actions__btn site-actions__btn--ghost"
          onClick={() => setInfoPanelOpen(true)}
        >
          <Icon name="info" size={18} />
          Más información
        </button>
      )}
    </div>
  );
};

/** Panel lateral con la ficha del lugar, contacto y redes. */
export const InfoPanel: React.FC = () => {
  const site = useSite();
  const isOpen = useTourStore((s) => s.isInfoPanelOpen);
  const setInfoPanelOpen = useTourStore((s) => s.setInfoPanelOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoPanelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, setInfoPanelOpen]);

  if (!isOpen || !site) return null;

  const { brand, about, contact, social, cta } = site;
  const wa = whatsappUrl(contact);

  return (
    <div className="info-panel" onClick={() => setInfoPanelOpen(false)}>
      <aside
        className="info-panel__sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`Información de ${brand.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="info-panel__header">
          {brand.logo && (
            <img className="info-panel__logo" src={brand.logo} alt="" />
          )}
          <h2>{brand.name}</h2>
          <button
            className="info-panel__close"
            onClick={() => setInfoPanelOpen(false)}
            aria-label="Cerrar"
          >
            <Icon name="close" />
          </button>
        </header>

        <div className="info-panel__body">
          {about?.description && (
            <p className="info-panel__description">{about.description}</p>
          )}

          {!!about?.details?.length && (
            <section className="info-panel__section">
              <h3>Detalles</h3>
              <dl className="info-panel__list">
                {about.details.map((d) => (
                  <div key={d.label} className="info-panel__row">
                    <dt>{d.label}</dt>
                    <dd>{d.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {!!about?.schedule?.length && (
            <section className="info-panel__section">
              <h3>
                <Icon name="clock" size={16} /> Horarios
              </h3>
              <dl className="info-panel__list">
                {about.schedule.map((s) => (
                  <div key={s.label} className="info-panel__row">
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {!!about?.amenities?.length && (
            <section className="info-panel__section">
              <h3>Servicios</h3>
              <ul className="info-panel__amenities">
                {about.amenities.map((a) => (
                  <li key={a}>
                    <Icon name="check" size={14} /> {a}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {contact && (
            <section className="info-panel__section">
              <h3>Contacto</h3>
              <ul className="info-panel__contact">
                {contact.phone && (
                  <li>
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                      <Icon name="phone" size={16} /> {contact.phone}
                    </a>
                  </li>
                )}
                {wa && (
                  <li>
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <Icon name="whatsapp" size={16} /> WhatsApp
                    </a>
                  </li>
                )}
                {contact.email && (
                  <li>
                    <a href={`mailto:${contact.email}`}>
                      <Icon name="mail" size={16} /> {contact.email}
                    </a>
                  </li>
                )}
                {contact.website && (
                  <li>
                    <a
                      href={contact.website}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icon name="globe" size={16} />{" "}
                      {contact.website.replace(/^https?:\/\//, "")}
                    </a>
                  </li>
                )}
                {contact.address && (
                  <li>
                    <span>
                      <Icon name="pin" size={16} /> {contact.address}
                    </span>
                  </li>
                )}
              </ul>
            </section>
          )}

          {!!social?.length && (
            <section className="info-panel__section">
              <h3>Redes</h3>
              <div className="info-panel__social">
                {social.map((s) => (
                  <a
                    key={s.network + s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={SOCIAL_LABELS[s.network] ?? s.network}
                    title={SOCIAL_LABELS[s.network] ?? s.network}
                  >
                    <Icon name={s.network} />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {cta && (
          <footer className="info-panel__footer">
            <a
              className="site-actions__btn site-actions__btn--cta"
              href={cta.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {cta.label}
            </a>
          </footer>
        )}
      </aside>
    </div>
  );
};
