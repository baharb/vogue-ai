import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Trenxia — Terms of Use',
  description: 'The terms for using the Trenxia app.',
}

const wrap: React.CSSProperties = {
  maxWidth: 720, margin: '0 auto', padding: '48px 20px 64px',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  lineHeight: 1.6, color: '#1a1a1a',
}

export default function Terms() {
  return (
    <main style={wrap}>
      <h1>Trenxia Terms of Use</h1>
      <p><em>Last updated: December 11, 2026</em></p>

      <p>
        These terms apply when you use the Trenxia app on iPhone, iPad or Android. Trenxia
        is made by Bahareh Bahreman (&ldquo;we&rdquo;). By using the app you agree to these
        terms. If you don&rsquo;t agree, please don&rsquo;t use the app.
      </p>

      <h2>Who can use Trenxia</h2>
      <p>
        You must be at least 13 years old to use Trenxia. If you are under the age of
        adulthood where you live, please use it with a parent&rsquo;s or guardian&rsquo;s
        permission.
      </p>

      <h2>Style advice from AI</h2>
      <p>
        Trenxia&rsquo;s ratings, body and colour results, outfit ideas and answers are
        made by artificial intelligence (Google Gemini). They are suggestions for fun and
        inspiration, not professional, medical or health advice, and they can be wrong.
        Please use your own judgment.
      </p>

      <h2>Your photos</h2>
      <p>
        Only use photos of yourself, or of people who have agreed, and only photos you
        have the right to use. Don&rsquo;t upload anything illegal, sexual, hateful or
        harmful. You keep all rights to your photos. You allow us to send them to our AI
        provider only to create your result, as described in our{' '}
        <a href="/privacy">Privacy Policy</a>.
      </p>

      <h2>Fair use</h2>
      <p>
        Please don&rsquo;t misuse the app or its server, for example by trying to get
        around daily limits, copying the service, or using it to harm others. We may limit
        or stop access for anyone who does.
      </p>

      <h2>Shopping links</h2>
      <p>
        Find &amp; shop shows products from other stores. We don&rsquo;t sell these
        products, and prices, stock, delivery and returns are set by each store. Some
        links may be affiliate links, which means we may earn a small commission at no
        extra cost to you.
      </p>

      <h2>Purchases and subscriptions</h2>
      <p>
        If Trenxia offers paid features, you buy them through the App Store or Google
        Play, and their payment, renewal and refund rules apply. A subscription renews
        automatically until you cancel it in your App Store or Google Play account
        settings, at least 24 hours before the end of the current period.
      </p>

      <h2>App stores</h2>
      <p>
        If you got Trenxia from Apple&rsquo;s App Store, Apple&rsquo;s{' '}
        <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">
          Standard End User License Agreement
        </a>{' '}
        also applies. Apple and Google are not responsible for the app or for support.
      </p>

      <h2>No warranty</h2>
      <p>
        The app is provided &ldquo;as is&rdquo;. We work to keep it running well, but we
        can&rsquo;t promise it will always be available, free of errors, or that its
        results will be accurate. To the extent the law allows, we are not responsible for
        indirect losses that come from using the app.
      </p>

      <h2>Changes</h2>
      <p>
        We may update the app and these terms. When the terms change, we will update this
        page and the date above. If you keep using the app after a change, you accept the
        new terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions? Email{' '}
        <a href="mailto:bahar.bahreman@gmail.com">bahar.bahreman@gmail.com</a>.
      </p>
    </main>
  )
}
