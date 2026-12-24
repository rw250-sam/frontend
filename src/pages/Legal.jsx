import { Link } from 'react-router'
import { useSiteContent } from '../data/SiteContentContext'
import { wrap } from '../components/uiStyles'

function LegalLayout({ title, effectiveDate, children }) {
  return (
    <section className={`${wrap} py-16 md:py-24`}>
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stone-500">Legal</p>
        <h1 className="mt-3 font-serif text-4xl md:text-6xl">{title}</h1>
        <p className="mt-5 text-sm text-stone-600">Effective Date: {effectiveDate}</p>
        <article className="mt-10 space-y-8 text-base leading-7 text-stone-700">
          {children}
        </article>
      </div>
    </section>
  )
}

function LegalSection({ title, children }) {
  return (
    <section>
      <h2 className="mb-3 font-serif text-2xl text-stone-900">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

export function Terms() {
  return (
    <>
      <title>Terms of Service | Form8 Studio</title>
      <LegalLayout title="Terms of Service" effectiveDate="May 26, 2026">
        <p>
          Welcome to the website of Form8 Studio (“Form8 Studio”, “we”, “us”). By accessing or using our website, you agree to comply with and be bound by the following Terms of Service.
        </p>
        <LegalSection title="1. Use of Site Content">
          <p>
            All content on this website, including text, photographs, project descriptions, floor plans, 3D renderings, and logo graphics, is the intellectual property of Form8 Studio unless otherwise noted. You may view and download material for personal, non-commercial use only. Any unauthorized reproduction or distribution is strictly prohibited.
          </p>
        </LegalSection>
        <LegalSection title="2. Accuracy of Project Materials">
          <p>
            Case studies, area specifications, and construction materials listed on this site represent completed or conceptual work and are provided for general informational purposes. They do not constitute a binding guarantee of design outcomes for new commissions.
          </p>
        </LegalSection>
        <LegalSection title="3. Disclaimers">
          <p>
            This website is provided on an “as is” basis. While we strive to present accurate and up-to-date information, we make no representations or warranties of any kind regarding the website’s completeness, reliability, or availability.
          </p>
        </LegalSection>
        <LegalSection title="4. Governing Law">
          <p>
            These Terms of Service are governed by and construed in accordance with the laws of the Republic of Rwanda, without regard to its conflict of law principles.
          </p>
        </LegalSection>
      </LegalLayout>
    </>
  )
}

export function Privacy() {
  const { settings } = useSiteContent()

  return (
    <>
      <title>Privacy Policy | Form8 Studio</title>
      <LegalLayout title="Privacy Policy" effectiveDate="November 17, 2026">
        <p>
          This Privacy Policy explains how Form8 Studio handles information when you use this website or submit an enquiry. Data controller: Form8 Studio, [registered office address].
        </p>
        <LegalSection title="1. Information We Collect">
          <p>
            When you submit the contact form, we collect the name, email address, phone number, project type, and message you provide so the studio can respond to your enquiry. The server may process your network address temporarily in memory for abuse prevention; it is not saved with your enquiry or written to application logs.
          </p>
          <p>
            Visitor analytics are optional and start only after you select “Accept analytics.” If enabled, we collect page paths, selected clicks (WhatsApp, View projects, Contact, and project cards), event times, and a random browser visitor ID. We do not collect form contents, query strings, referral URLs, or precise location. The server handles the network address briefly in memory for rate limiting, masks it before an offline approximate-city-and-country lookup, and does not store or log the full or masked address.
          </p>
        </LegalSection>
        <LegalSection title="2. How We Use Your Information">
          <p>
            Enquiry information is used to respond to your project request and protect the contact service from abuse. With your consent, analytics help us understand which pages and selected links are used. We do not sell personal information or share it for third-party advertising.
          </p>
          <p>
            Enquiry records and analytics events are stored in our Supabase-hosted database. The website and API hosting providers process information to operate the service. If a Google Maps embed is displayed, Google may receive connection information when that map loads.
          </p>
        </LegalSection>
        <LegalSection title="3. Analytics Choices and Retention">
          <p>
            Your Accept or Reject choice is saved in this browser’s local storage until you change or clear it. A random visitor ID is created only after you accept. Select “Cookie preferences” in the footer to withdraw consent; this stops future analytics collection and removes the ID from this browser. Rejecting analytics does not affect browsing or contact-form submissions.
          </p>
          <p>
            Analytics events are retained for up to 90 days and then deleted automatically. Withdrawing consent does not erase events already received; you may request their deletion using the contact details below. Enquiry information is kept only as needed to respond and maintain the enquiry record, and may be deleted on request.
          </p>
        </LegalSection>
        <LegalSection title="4. Data Security">
          <p>
            We use administrative and technical safeguards designed to protect information handled by this website. No transmission or storage over the internet can be guaranteed completely secure. To request access to or deletion of an enquiry or analytics events, contact us using the email below. Please describe the request and, for analytics, include an approximate visit date and pages if known; do not send your full IP address.
          </p>
        </LegalSection>
        <LegalSection title="5. Contact Us">
          {settings?.email ? (
            <p>
              If you have questions or concerns about our privacy practices, contact us at{' '}
              <a className="font-medium text-stone-900 underline underline-offset-2" href={`mailto:${settings.email}`}>
                {settings.email}
              </a>.
            </p>
          ) : (
            <p>
              If you have questions or concerns about our privacy practices, please use our <Link className="underline underline-offset-2" to="/contact" data-analytics-event="contact">contact page</Link>.
            </p>
          )}
        </LegalSection>
      </LegalLayout>
    </>
  )
}
