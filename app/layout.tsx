import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import {
  CANONICAL_PATH,
  CANONICAL_URL,
  META_TITLE,
  OG_IMAGE_ALT,
  OFFICIAL_SITE_URL,
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  SITE_NAME,
  SITE_URL,
  assetPath,
  assetUrl
} from '@/lib/copy';
import './globals.css';

const manrope = localFont({
  src: './fonts/Manrope-Variable.woff2',
  variable: '--font-manrope',
  display: 'swap',
  weight: '200 800',
  style: 'normal',
  preload: true,
  fallback: ['system-ui', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'],
  adjustFontFallback: 'Arial'
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: META_TITLE,
    template: `%s | ${SITE_NAME}`
  },
  description: PAGE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: OFFICIAL_SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'Logistics',
  keywords: [
    'FCL shipping',
    'EXW',
    'FOB',
    'CIF',
    'DAP',
    'DDP',
    'FCL Canada',
    'FCL United States',
    'FCL Australia',
    'CARM Client Portal',
    'ISF 10+2',
    'DAFF biosecurity',
    'BICON',
    'ISPM 15',
    'GlobalVertical'
  ],
  alternates: {
    canonical: CANONICAL_PATH
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    title: META_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: assetUrl('/og-image.png'),
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
        type: 'image/png'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: META_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: assetUrl('/og-image.png'),
        alt: OG_IMAGE_ALT
      }
    ]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },
  icons: {
    icon: [
      { url: assetPath('/favicon.ico'), sizes: 'any' },
      { url: assetPath('/icons/icon-192.png'), type: 'image/png', sizes: '192x192' }
    ],
    apple: [{ url: assetPath('/apple-touch-icon.png'), sizes: '180x180', type: 'image/png' }],
    shortcut: assetPath('/favicon.ico')
  },
  manifest: assetPath('/manifest.webmanifest'),
  appleWebApp: {
    capable: true,
    title: 'GlobalVertical FCL',
    statusBarStyle: 'default'
  },
  formatDetection: {
    telephone: false,
    address: false,
    email: false
  }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBFAF6' },
    { media: '(prefers-color-scheme: dark)', color: '#0B2238' }
  ],
  colorScheme: 'light'
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: OFFICIAL_SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: assetUrl('/icons/icon-512.png'),
        width: 512,
        height: 512
      },
      description:
        'GlobalVertical is a one-stop import and export supply chain platform providing freight forwarding and door-to-door logistics from China.'
    },
    {
      '@type': 'WebApplication',
      '@id': `${CANONICAL_URL}#webapp`,
      name: PAGE_TITLE,
      url: CANONICAL_URL,
      description: PAGE_DESCRIPTION,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      browserRequirements:
        'Requires JavaScript. An enhanced WebGL 3D scene is available on supported devices, with an automatic vector animation fallback.',
      inLanguage: 'en',
      image: assetUrl('/og-image.png'),
      publisher: {
        '@id': `${SITE_URL}/#organization`
      }
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: OFFICIAL_SITE_URL
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: PAGE_TITLE,
          item: CANONICAL_URL
        }
      ]
    }
  ]
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
      </body>
    </html>
  );
}
