import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Footer } from '@/components/layout/Footer'
import { Logo } from '@/components/layout/Logo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { GoogleSignInButton } from '@/components/GoogleSignInButton'
import { MailfindSignInButton } from '@/components/MailfindSignInButton'
import { Icon, type IconName } from '@/components/ui/Icon'
import { usePageMeta } from '@/services/seo'

/**
 * The public home page, readable without signing in.
 *
 * It answers three questions before asking for anything: what Campaign Mailer
 * is for, what it does with a Google account, and what it cannot do. Google's
 * brand review reads this page, and so does a person deciding whether to hand
 * an app the right to send mail. The product name is spelled the way the OAuth
 * consent screen spells it, in the header and in the first heading.
 *
 * Only real facts appear here: the limits are the ones the send engine
 * enforces (docs/send-engine.md), and the permissions are the ones the
 * consent screen lists.
 */
export function Landing() {
  usePageMeta({
    title: 'Campaign Mailer – Campagnes d’e-mails personnalisés depuis votre Gmail',
    description:
      'Campaign Mailer envoie vos campagnes d’e-mails personnalisés depuis votre propre compte Gmail : un message, une liste de contacts, des envois étalés sur plusieurs jours.',
    path: '/',
  })

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5">
          <Link
            to="/"
            className="flex items-center gap-2 text-ink"
            aria-label="Campaign Mailer, accueil"
          >
            <Logo size={26} />
            <span className="font-display text-[15px] font-semibold tracking-tight">
              Campaign Mailer
            </span>
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1.5">
            <a
              href="#fonctionnement"
              className="hidden rounded-lg px-3 py-1.5 text-[13px] text-ink-muted hover:text-ink sm:inline"
            >
              Fonctionnement
            </a>
            <a
              href="#donnees"
              className="hidden rounded-lg px-3 py-1.5 text-[13px] text-ink-muted hover:text-ink sm:inline"
            >
              Vos données
            </a>
            <Link
              to="/login"
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-surface-2"
            >
              Se connecter
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-5xl gap-10 px-5 py-14 sm:py-20 md:grid-cols-[1.25fr_1fr] md:items-center md:gap-14">
          <div>
            <p className="text-[13px] font-medium text-accent">
              Application d’envoi d’e-mails pour Gmail
            </p>
            <h1 className="mt-3 text-[34px] leading-[1.1] font-semibold tracking-tight text-balance sm:text-[44px]">
              Campaign Mailer envoie vos campagnes d’e-mails depuis votre propre Gmail.
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-muted">
              Vous écrivez un seul message avec des variables comme le prénom ou
              l’entreprise. Vous importez vos contacts depuis un fichier CSV. Campaign
              Mailer envoie ensuite chaque e-mail personnalisé, un par un, étalé sur
              plusieurs jours, depuis votre adresse Gmail. Les réponses arrivent dans
              votre boîte, comme pour n’importe quel message écrit à la main.
            </p>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-ink-muted">
              Il sert à envoyer des candidatures, de la prospection, des relances ou des
              invitations à des personnes que vous connaissez ou que vous visez
              précisément. Ce n’est pas un outil de diffusion de masse.
            </p>
          </div>

          <div
            id="connexion"
            className="rounded-2xl border border-border bg-surface p-5 shadow-card"
          >
            <h2 className="text-[17px] font-semibold tracking-tight">
              Commencer avec Campaign Mailer
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
              Connectez-vous pour créer votre première campagne. Aucun mot de passe à
              créer.
            </p>
            <div className="mt-4 space-y-2.5">
              <GoogleSignInButton />
              <MailfindSignInButton />
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-ink-muted">
              En continuant, vous acceptez les{' '}
              <Link to="/legal/cgu" className="underline underline-offset-2">
                conditions d’utilisation
              </Link>{' '}
              et la{' '}
              <Link to="/legal/confidentialite" className="underline underline-offset-2">
                politique de confidentialité
              </Link>
              .
            </p>
          </div>
        </section>

        <section
          id="fonctionnement"
          aria-labelledby="fonctionnement-titre"
          className="border-t border-border bg-surface"
        >
          <div className="mx-auto max-w-5xl px-5 py-14">
            <h2
              id="fonctionnement-titre"
              className="text-[26px] font-semibold tracking-tight"
            >
              Comment fonctionne Campaign Mailer
            </h2>
            <ol className="mt-8 grid gap-x-10 gap-y-7 md:grid-cols-2">
              <Step n={1} title="Connectez votre compte Google">
                Vous autorisez Campaign Mailer à envoyer des e-mails en votre nom. Cette
                autorisation se retire à tout moment depuis votre compte Google.
              </Step>
              <Step n={2} title="Importez vos contacts">
                Un fichier CSV avec les adresses, et si vous le voulez le prénom, le nom
                et l’entreprise. Les doublons et les adresses invalides sont écartés.
              </Step>
              <Step n={3} title="Écrivez un message, joignez vos fichiers">
                Un objet, un texte avec des variables, jusqu’à cinq pièces jointes comme
                un CV ou une lettre de motivation. Un aperçu montre le résultat pour
                chaque contact.
              </Step>
              <Step n={4} title="Lancez, ou programmez le départ">
                Les envois partent un par un, du lundi au samedi de 9 h à 19 h, avec une
                pause entre deux messages. Vous suivez les envois, les erreurs et
                l’historique, et vous pouvez mettre en pause à tout moment.
              </Step>
            </ol>
          </div>
        </section>

        <section
          id="donnees"
          aria-labelledby="donnees-titre"
          className="border-t border-border"
        >
          <div className="mx-auto grid max-w-5xl gap-10 px-5 py-14 md:grid-cols-[1fr_1.2fr]">
            <div>
              <h2 id="donnees-titre" className="text-[26px] font-semibold tracking-tight">
                Ce que Campaign Mailer fait de votre compte Google
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
                L’application demande le minimum pour envoyer vos e-mails, et rien de
                plus. Elle ne lit pas votre boîte de réception.
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
                L’utilisation par Campaign Mailer des informations reçues des API Google
                respecte la{' '}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent underline underline-offset-2"
                >
                  Google API Services User Data Policy
                </a>
                , y compris les exigences d’utilisation limitée.
              </p>
            </div>

            <ul className="space-y-4">
              <Fact icon="mail" title="Adresse e-mail et nom du profil">
                Pour créer votre compte et afficher votre nom. Jamais revendus, jamais
                partagés.
              </Fact>
              <Fact icon="send" title="Envoi d’e-mails (gmail.send)">
                Pour envoyer vos campagnes depuis votre adresse. Cette autorisation ne
                permet ni de lire, ni de modifier, ni de supprimer vos messages.
              </Fact>
              <Fact icon="gauge" title="Un rythme qui protège votre compte">
                Au plus 450 messages par jour, sous la limite de Gmail, avec une pause
                entre deux envois.
              </Fact>
              <Fact icon="trash" title="Vos données restent les vôtres">
                Vous exportez ou supprimez votre compte et toutes ses données depuis la
                page Compte. Les accès Google sont chiffrés au repos.
              </Fact>
            </ul>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-[14px] font-semibold text-accent"
      >
        {n}
      </span>
      <div>
        <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{children}</p>
      </div>
    </li>
  )
}

function Fact({
  icon,
  title,
  children,
}: {
  icon: IconName
  title: string
  children: ReactNode
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-muted"
      >
        <Icon name={icon} size={15} />
      </span>
      <div>
        <h3 className="text-[15px] font-medium">{title}</h3>
        <p className="mt-0.5 text-[14px] leading-relaxed text-ink-muted">{children}</p>
      </div>
    </li>
  )
}
