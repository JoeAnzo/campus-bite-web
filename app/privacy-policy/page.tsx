import type { Metadata } from 'next'
import { LegalPageLayout } from '@/components/legal-page-layout'

export const metadata: Metadata = {
  title: 'Privacy Policy | Campus Bite',
  description: 'Learn what information Campus Bite uses and how it is handled.',
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout title="Privacy Policy" updated="December 15, 2026">
      <p>
        Campus Bite helps you explore meal planning, food budgeting, and general nutrition ideas.
        This policy describes information handled when you use the Campus Bite website and its
        account and AI Health Chat features.
      </p>

      <section>
        <h2>Information we handle</h2>
        <ul>
          <li>
            <strong>Account information:</strong> If you create an account, we receive the username
            and email address you provide. Passwords are handled by our authentication service and
            are stored as password hashes, not readable passwords.
          </li>
          <li>
            <strong>Google sign-in:</strong> If you choose Google sign-in, Google provides account
            details needed to authenticate you, such as your email and profile identifier.
          </li>
          <li>
            <strong>Session cookies:</strong> When you sign in, the site uses HTTP-only authentication
            cookies to keep your session active and secure.
          </li>
          <li>
            <strong>AI Health Chat:</strong> Questions and recent conversation context you submit are
            sent to the Google Gemini model currently configured for Campus Bite to generate a
            response. Do not include passwords, payment details, or other sensitive information in
            chat.
          </li>
          <li>
            <strong>Usage and technical information:</strong> Campus Bite uses Vercel Analytics in
            production. Vercel may process usage and technical information to provide that service.
          </li>
        </ul>
      </section>

      <section>
        <h2>Profiles, market prices, and meal plans</h2>
        <p>
          Your profile name and avatar are saved with your account, and uploaded avatar images are
          stored with our object-storage provider. Market-price defaults and your personal market
          price entries are stored by the backend. Meal-plan, pantry, shopping-list, and food
          preference controls remain a browser-session preview and may disappear when you leave or
          refresh the page.
        </p>
      </section>

      <section>
        <h2>How information is used</h2>
        <p>Information is used to:</p>
        <ul>
          <li>create and authenticate accounts;</li>
          <li>operate, protect, and maintain the website;</li>
          <li>generate responses when you use AI Health Chat; and</li>
          <li>understand site usage and improve the service.</li>
        </ul>
      </section>

      <section>
        <h2>Service providers and sharing</h2>
        <p>
          Campus Bite relies on service providers to host the website and backend, provide analytics,
          authenticate Google sign-ins, and generate AI Health Chat responses. Information needed for
          those functions may be processed by the relevant provider under its own terms and privacy
          practices. We do not sell personal information. We may also disclose information when
          required by law or when reasonably necessary to protect the service, users, or others.
        </p>
      </section>

      <section>
        <h2>Retention and security</h2>
        <p>
          Account and authentication information is retained while needed to provide and secure your
          account, subject to applicable legal requirements. Authentication cookies expire according
          to their configured lifetimes. Chat messages are held in the active browser conversation
          and sent to the AI service for responses; provider retention is governed by that provider&apos;s
          policies. We use reasonable safeguards, but no online service can guarantee absolute
          security.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can choose not to create an account, use Google sign-in, or submit messages to AI Health
          Chat. You can clear the chat shown in the current page with its reset control. Depending on
          where you live, privacy laws may give you rights to access, correct, or delete personal
          information. We will need to verify a request before acting on it.
        </p>
      </section>

      <section>
        <h2>Children&apos;s privacy</h2>
        <p>
          Campus Bite is not designed for children under 13, and we do not knowingly seek personal
          information from children under 13. If you believe a child has provided account information,
          contact us so we can review the request.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update this policy as the service changes. The date at the top shows when it was
          last revised. For privacy questions or requests, contact the Campus Bite service operator
          using its published support contact.
        </p>
        <p className="legal-contact-reminder">
          Site owner: publish an official privacy contact email or support link here before relying
          on this policy for production.
        </p>
      </section>
    </LegalPageLayout>
  )
}