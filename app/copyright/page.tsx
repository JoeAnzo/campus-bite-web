import type { Metadata } from 'next'
import { LegalPageLayout } from '@/components/legal-page-layout'

export const metadata: Metadata = {
  title: 'Copyright | Campus Bite',
  description: 'Copyright and permitted-use information for Campus Bite.',
}

export default function CopyrightPage() {
  return (
    <LegalPageLayout title="Copyright" updated="December 15, 2026">
      <p className="legal-copyright-notice">
        © 2026 Campus Bite. All rights reserved.
      </p>

      <section>
        <h2>Campus Bite materials</h2>
        <p>
          Unless otherwise stated, the Campus Bite name and logo, website design, original text,
          illustrations, and software are owned by or used with permission by the Campus Bite
          project. They are protected by applicable copyright and other intellectual-property laws.
        </p>
        <p>
          You may use the website for personal, non-commercial purposes. You may not reproduce,
          republish, distribute, modify, or commercially exploit Campus Bite materials without
          prior written permission, except where applicable law permits.
        </p>
      </section>

      <section>
        <h2>Third-party materials</h2>
        <p>
          Third-party names, trademarks, services, and content remain the property of their
          respective owners. Their appearance on Campus Bite does not imply endorsement or
          affiliation unless explicitly stated.
        </p>
      </section>

      <section>
        <h2>Meal and AI-generated content</h2>
        <p>
          Meal suggestions and AI Health Chat responses are provided for general informational
          purposes. They may be incomplete or inaccurate and are not a substitute for professional
          medical or nutrition advice. You are responsible for checking that food and health choices
          are appropriate for your circumstances.
        </p>
      </section>

      <section>
        <h2>Copyright concerns</h2>
        <p>
          If you believe material on Campus Bite infringes your copyright, contact the site operator
          with the material in question, its location, your contact details, and an explanation of
          your rights in the work. Publish an official contact email or support link here so
          copyright notices can be received.
        </p>
      </section>
    </LegalPageLayout>
  )
}