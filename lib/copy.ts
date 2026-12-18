import { COUNTRIES } from './countries';
import type { DocumentId, Scenario, ScenarioSelection, ServiceScope, TradeTerm } from './types';

function trimTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, '');
}

function normalisePath(value: string): string {
  if (!value) return '/';
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.length > 1 ? trimTrailingSlashes(withLeadingSlash) : '/';
}

export const SITE_NAME = 'GlobalVertical';
export const SITE_URL = trimTrailingSlashes(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.global-vertical.com');
export const CANONICAL_PATH = normalisePath(process.env.NEXT_PUBLIC_CANONICAL_PATH || '/fcl-shipping-explained');
export const CANONICAL_URL = `${SITE_URL}${CANONICAL_PATH === '/' ? '' : CANONICAL_PATH}`;
export const OFFICIAL_SITE_URL = 'https://www.global-vertical.com/';
/** Set to /repository-name when the static export is served from GitHub Pages. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ? normalisePath(process.env.NEXT_PUBLIC_BASE_PATH) : '';
export const HOME_HREF = BASE_PATH ? `${BASE_PATH}/` : '/';

export function assetPath(asset: string): string {
  const suffix = asset.startsWith('/') ? asset : `/${asset}`;
  return `${BASE_PATH}${suffix}`;
}

export function assetUrl(asset: string): string {
  return `${SITE_URL}${assetPath(asset)}`;
}

export const PAGE_TITLE = 'FCL Shipping Explained: EXW, FOB, CIF with DAP & DDP';
export const META_TITLE = 'FCL Shipping Explained: EXW, FOB, CIF with DAP & DDP | GlobalVertical';
export const PAGE_DESCRIPTION =
  'See who acts, pays and carries the risk at every step of an FCL shipment from China to Canada, the U.S. or Australia. Compare EXW, FOB and CIF with DAP or DDP in plain English.';
export const OG_IMAGE_ALT =
  'GlobalVertical FCL shipping guide showing EXW, FOB and CIF terms with DAP and DDP delivery across Canada, the United States and Australia.';

export const HERO_COPY = {
  eyebrow: 'FCL responsibility simulator',
  title: PAGE_TITLE,
  subtitle:
    'Follow one full container from a supplier in China to its delivery address abroad. Choose your terms, then see who acts, what paperwork is needed and where the risk changes hands at every step.',
  subtitleMobile:
    'Pick your lane, press play and watch every handoff explained out loud.',
  chips: [
    '12 steps per lane',
    '3 destination markets',
    'DAP vs DDP made clear',
    'Plain-English, shipment-level detail'
  ],
  selectorTitle: 'Build your shipment lane',
  selectorHint: 'Pick four details. Every step, document and animation below updates to match.',
  trustNote: 'Built by GlobalVertical for importers in Canada, the United States and Australia.'
};

export const NAV_LINKS = [
  { label: 'Simulator', href: '#simulator' },
  { label: 'Walkthrough', href: '#walkthrough' },
  { label: 'Checklist', href: '#documents' },
  { label: 'FAQ', href: '#faq' }
] as const;

export const UI = {
  skipToContent: 'Skip to main content',
  homeLabel: 'GlobalVertical — back to top',
  share: 'Share scenario',
  shareShort: 'Share',
  compare: 'Compare DAP vs DDP',
  compareShort: 'Compare',
  openMenu: 'Open navigation',
  closeMenu: 'Close navigation',
  stepOf: 'Step',
  of: 'of',
  previousStep: 'Previous step',
  nextStep: 'Next step',
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  playWalkthrough: 'Play walkthrough',
  pauseWalkthrough: 'Pause walkthrough',
  autoplay: 'Auto-play',
  showOnlyCountry: 'Show only country-specific steps',
  countryOnlyShort: 'Country-specific only',
  close: 'Close',
  closeDialog: 'Close dialog',
  captions: 'Captions',
  captionsOn: 'Turn captions off',
  captionsOff: 'Turn captions on',
  liteOn: 'Switch to lite animation',
  liteOff: 'Switch to 3D scene',
  liteUnavailable: '3D is not available on this device; lite animation stays on.',
  useLite: 'Use lite visuals',
  use3D: 'Try 3D scene',
  openStep: 'Open step details',
  stepDetail: 'Step detail',
  footerNote:
    'This guide is an educational walkthrough of common FCL practice. It is not legal, customs or tax advice. Your contract, carrier terms and current border requirements always govern.',
  incotermsNote: 'Incoterms® is a trademark of the International Chamber of Commerce.',
  loadingLane: 'Preparing your lane…'
};

export const SELECTOR_COPY = {
  tradeTerm: {
    label: 'Trade term',
    shortLabel: 'Term',
    hint: 'Where the seller’s job ends'
  },
  country: {
    label: 'Destination country',
    shortLabel: 'Country',
    hint: 'Where the container is delivered'
  },
  serviceScope: {
    label: 'Service scope',
    shortLabel: 'Service',
    hint: 'Who handles import clearance'
  },
  loadingMode: {
    label: 'Loading mode',
    shortLabel: 'Loading',
    hint: 'Where the container is packed'
  }
};

export const STEP_LABELS = {
  plainEnglish: 'Plain-English explanation',
  whyItMatters: 'Why it matters',
  whoActs: 'Who acts at this step',
  gvAction: 'GlobalVertical action',
  customerAction: 'Customer action',
  documents: 'Documents at this step',
  risk: 'What goes wrong if missed',
  country: 'Country-specific flag',
  countryLens: 'Country lens',
  roleHandoff: 'Role handoff',
  milestone: 'Milestone',
  countryTwist: 'Country twist',
  illustration: 'Step illustration',
  sceneCaption: 'Scene caption'
};

export const RESPONSIBILITY_COPY = {
  title: 'Who is on the hook?',
  subtitle: 'Drag the rail or use the arrow keys to inspect each handoff. The glowing band is GlobalVertical’s share of the job.',
  sliderLabel: 'Responsibility explorer. Use the left and right arrow keys to move between handoffs.',
  legendSeller: 'Seller',
  legendGv: 'GlobalVertical',
  legendBuyer: 'Buyer',
  termHandoffChip: 'Trade-term handoff',
  importHandoffChip: 'Import handoff',
  zoneLabel: 'Current position',
  calloutTag: 'At this handoff',
  zoneTag: 'Inside this zone',
  sellerZone: 'Seller zone: the seller still owns the work in progress for this lane.',
  gvZone: 'GlobalVertical zone: we are running the physical chain, paperwork and handoffs on this lane.',
  buyerZone: 'Buyer zone: your side is on point for the remaining risk, import duties or receiving tasks.',
  sliderFootnote:
    'A simplified view of operational responsibility with GlobalVertical appointed. Your contract, the Incoterms® 2020 rule and the carrier’s terms always govern.'
};

export const TIMELINE_COPY = {
  eyebrow: 'The journey',
  title: 'One container, every handoff',
  hint: 'Tap a step, swipe, or use ← → to move. The current step stays centered.',
  filterActive: 'Showing only the country-specific step for this lane.',
  prev: 'Previous',
  next: 'Next',
  autoplayOn: 'Pause auto-play',
  autoplayOff: 'Auto-play this walkthrough'
};

export const PLAYER_COPY = {
  eyebrow: 'Animated walkthrough',
  title: 'Watch this step happen',
  stageLabel: 'Step animation',
  status3d: 'Enhanced 3D scene',
  statusLite: 'Lite animation',
  statusLoading: 'Loading scene',
  captionsHide: 'Hide captions',
  captionsShow: 'Show captions',
  container: 'Container',
  seal: 'Seal',
  sealPending: 'Seal pending',
  origin: 'China origin',
  destination: 'Destination',
  sceneLabel: 'Scene'
};

export const DRAWER_COPY = {
  collapsedRegion: 'Current step quick view',
  stepDrawerEyebrow: 'Step details',
  nextStep: 'Next step',
  backToStart: 'Back to step 1',
  finalStep: 'Final delivery step',
  scrollHint: 'Scroll for the full breakdown.'
};

export const CHECKLIST_COPY = {
  eyebrow: 'Document pack',
  title: 'Your document checklist',
  subtitle:
    'This list is built from the steps in your current lane, so it changes with the destination country, trade term, service scope and loading mode.',
  laneLabel: 'Showing documents for',
  progressLabel: 'ready',
  download: 'Download checklist',
  print: 'Print / save PDF',
  save: 'Save progress',
  saved: 'Checklist saved on this device',
  autoSave: 'Ticks and progress save automatically on this device.',
  reset: 'Clear ticks',
  resetDone: 'Checklist ticks cleared for this lane.',
  allReady: 'Every document on this lane is ticked off.',
  empty: 'No documents are required for this lane.',
  owner: 'Owner',
  downloadTitle: 'GlobalVertical FCL document checklist',
  printEyebrow: 'GlobalVertical · FCL document checklist',
  checklistHeading: 'Documents to collect',
  saveProgress: 'Progress saved locally. Your ticks will be here when you come back on this device.'
};

export const COMPARISON_COPY = {
  eyebrow: 'Decision guide',
  title: 'DAP vs DDP: who owns the border?',
  subtitle:
    'Both options get your container to the named place. The difference is who stands behind import clearance, duties and taxes when the border asks a question.',
  dap: 'DAP',
  ddp: 'DDP',
  current: 'Current selection',
  switchToDap: 'Use DAP',
  switchToDdp: 'Use DDP',
  close: 'Close comparison',
  notChanged:
    'DDP does not switch off product compliance, customs valuation, PGA checks, CARM, ISF or DAFF biosecurity powers. It moves the administrative work and payment to GlobalVertical.',
  choose: 'Change this lane to',
  chooseCurrent: 'Selected',
  openHint: 'Open the side-by-side comparison of DAP and DDP responsibilities, country by country.'
};

export const SHARE_COPY = {
  eyebrow: 'Share',
  title: 'Share this scenario',
  subtitle: 'Anyone who opens this link sees the same trade term, country, service scope, loading mode and step.',
  linkLabel: 'Shareable scenario link',
  copy: 'Copy link',
  copied: 'Link copied to your clipboard.',
  copyFailed: 'Copy was blocked by the browser. Select the link and copy it manually.',
  deviceShare: 'Share with device',
  email: 'Email this scenario',
  emailSubject: 'FCL responsibility walkthrough for your shipment',
  close: 'Close share dialog'
};

export const FAQ_COPY = {
  eyebrow: 'Quick answers',
  title: 'Questions importers ask before booking',
  subtitle: 'The short version of the four choices at the top of this page.'
};

export const FOOTER_COPY = {
  tagline: 'One partner from the factory floor in China to the delivery door abroad.',
  columns: [
    {
      title: 'On this page',
      links: [
        { label: 'Responsibility simulator', href: '#simulator' },
        { label: 'Step-by-step walkthrough', href: '#walkthrough' },
        { label: 'Document checklist', href: '#documents' },
        { label: 'Quick answers', href: '#faq' }
      ]
    },
    {
      title: 'Destination guides',
      links: [
        { label: 'Canada FCL guide', href: '#simulator' },
        { label: 'United States FCL guide', href: '#simulator' },
        { label: 'Australia FCL guide', href: '#simulator' },
        { label: 'DAP vs DDP comparison', href: '#compare' }
      ]
    }
  ],
  officialLabel: 'Visit the GlobalVertical website',
  copyright: 'GlobalVertical. All rights reserved.'
};

export const FAQS = [
  {
    question: 'What do EXW, FOB and CIF actually change in an FCL shipment?',
    answer:
      'They set where the seller’s commercial responsibility ends. EXW ends at the factory door. FOB ends when the container is on board the vessel in China. CIF adds seller-paid main freight and insurance to the destination port. None of them decides who clears import; that is the job of DAP or DDP.'
  },
  {
    question: 'What is the difference between DAP and DDP?',
    answer:
      'DAP means GlobalVertical delivers to the named place, but the buyer still handles import clearance and duties. DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service.'
  },
  {
    question: 'Do CARM, ISF or DAFF requirements disappear under DDP?',
    answer:
      'No. DDP changes who coordinates and pays, not the legal border steps. Canada’s CARM authorization, the U.S. ISF 10+2 deadline and Australia’s DAFF biosecurity assessment still apply. Under DDP, GlobalVertical handles the administrative work as importer of record or through its licensed broker. DAFF keeps its full statutory powers.'
  },
  {
    question: 'Why does my loading mode change the export steps?',
    answer:
      'Consolidation at GlobalVertical’s China warehouse starts when supplier cargo arrives at our dock, is checked and planned into the container. Factory Loading starts when an empty container is released and trucked to the supplier’s factory, where we supervise loading before the sealed box returns to port.'
  },
  {
    question: 'Is this guide legal or customs advice?',
    answer:
      'It is an educational walkthrough built around common Incoterms® 2020 practice and FCL operations in Canada, the United States and Australia. Your contract, carrier terms, product rules and current border requirements always govern. Ask us for a shipment-specific confirmation before you book.'
  }
] as const;

export interface DocumentMaster {
  id: DocumentId;
  name: string;
  shortName: string;
  description: string;
}

export const DOCUMENTS: Record<DocumentId, DocumentMaster> = {
  'commercial-invoice': {
    id: 'commercial-invoice',
    name: 'Commercial Invoice',
    shortName: 'Invoice',
    description: 'The seller’s bill of sale. Customs uses it for value, duty and tax, so every line must match the packing list.'
  },
  'packing-list': {
    id: 'packing-list',
    name: 'Packing List',
    shortName: 'Packing list',
    description: 'Shows how the goods are packed: cartons, pallets, marks, quantities, weights and dimensions.'
  },
  'bill-of-lading': {
    id: 'bill-of-lading',
    name: 'Bill of Lading',
    shortName: 'B/L',
    description: 'The carrier’s contract and receipt. The shipping line will not release cargo without it.'
  },
  'certificate-of-origin': {
    id: 'certificate-of-origin',
    name: 'Certificate of Origin',
    shortName: 'Origin certificate',
    description: 'Proves where the goods were made. It can unlock preferential duty rates under a free trade agreement.'
  },
  'isf-filing': {
    id: 'isf-filing',
    name: 'ISF filing',
    shortName: 'ISF 10+2',
    description: 'The U.S. Importer Security Filing. CBP needs it at least 24 hours before vessel loading.'
  },
  'carm-authorization': {
    id: 'carm-authorization',
    name: 'CARM authorization',
    shortName: 'CARM',
    description: 'The Canadian importer’s authority in the CARM Client Portal for a broker or GlobalVertical to file and receive CBSA release.'
  },
  bn15: {
    id: 'bn15',
    name: 'BN15',
    shortName: 'BN15',
    description: 'The Canadian business number used to identify the importer and open the CARM importer profile.'
  },
  'bicon-assessment': {
    id: 'bicon-assessment',
    name: 'BICON assessment',
    shortName: 'BICON',
    description: 'The Australian biosecurity conditions check for the goods, packaging and any permits or treatments.'
  },
  'ispm15-declaration': {
    id: 'ispm15-declaration',
    name: 'ISPM 15 declaration',
    shortName: 'ISPM 15',
    description: 'Evidence that solid-wood packaging and dunnage were heat-treated and carry the visible ISPM 15 mark.'
  },
  'customs-entry': {
    id: 'customs-entry',
    name: 'Customs Entry',
    shortName: 'Entry',
    description: 'The import declaration that tells customs what is arriving, who is importing it and what is owed.'
  },
  'delivery-order': {
    id: 'delivery-order',
    name: 'Delivery Order',
    shortName: 'D/O',
    description: 'The carrier’s release note. GlobalVertical uses it to collect the container and book the final truck.'
  },
  'export-declaration': {
    id: 'export-declaration',
    name: 'Export Declaration',
    shortName: 'Export declaration',
    description: 'The China export filing. The exporter or an authorised broker lodges it with China Customs before the container sails.'
  },
  'marine-insurance-certificate': {
    id: 'marine-insurance-certificate',
    name: 'Marine Insurance Certificate',
    shortName: 'Insurance certificate',
    description: 'Proof of cargo insurance. CIF requires the seller to arrange cover to the destination port.'
  },
  'warehouse-receipt': {
    id: 'warehouse-receipt',
    name: 'Warehouse Receipt',
    shortName: 'Warehouse receipt',
    description: 'Confirms what arrived at GlobalVertical’s China warehouse and in what condition.'
  }
};

export const DOCUMENT_ORDER: DocumentId[] = [
  'commercial-invoice',
  'packing-list',
  'bill-of-lading',
  'certificate-of-origin',
  'export-declaration',
  'warehouse-receipt',
  'marine-insurance-certificate',
  'isf-filing',
  'carm-authorization',
  'bn15',
  'bicon-assessment',
  'ispm15-declaration',
  'customs-entry',
  'delivery-order'
];

export interface DocumentGuidance {
  owner: string;
  note: string;
}

export function getDocumentGuidance(
  doc: DocumentId,
  scenario: Pick<Scenario, 'country' | 'tradeTerm' | 'serviceScope' | 'loadingMode'>
): DocumentGuidance {
  const country = COUNTRIES[scenario.country];
  switch (doc) {
    case 'commercial-invoice':
      return {
        owner: 'Seller',
        note: `Issued by the seller. It drives ${country.customsShort} valuation, duty and tax, so the description and value must match the goods and the packing list.`
      };
    case 'packing-list':
      return {
        owner: 'Seller · checked by GlobalVertical',
        note:
          scenario.loadingMode === 'consolidation'
            ? 'Must match the commercial invoice line by line; our warehouse verifies marks, counts and weights on receipt.'
            : 'Must match the commercial invoice and the container load plan; our supervisor checks marks and counts at the factory.'
      };
    case 'bill-of-lading':
      return {
        owner: 'Carrier',
        note: 'Issued by the shipping line. The container number, seal and parties on the bill of lading must match every other document.'
      };
    case 'certificate-of-origin':
      return scenario.tradeTerm === 'EXW'
        ? {
            owner: 'Buyer must request it',
            note: 'Under EXW the seller is not obliged to arrange a certificate of origin. Request it early if you want preferential tariff treatment.'
          }
        : {
            owner: 'Seller',
            note: 'The seller provides it as part of the origin documents. It supports preferential tariff claims in the destination market.'
          };
    case 'export-declaration':
      return scenario.tradeTerm === 'EXW'
        ? {
            owner: 'GlobalVertical, on your behalf',
            note: 'Export clearance is formally the buyer’s job under EXW. You appoint us to lodge it through our licensed China customs broker.'
          }
        : {
            owner: 'Seller · coordinated by GlobalVertical',
            note: 'The seller is responsible for China export clearance under this term. We prepare and coordinate the filing through our customs broker.'
          };
    case 'warehouse-receipt':
      return {
        owner: 'GlobalVertical',
        note: 'Issued at our China warehouse when the cargo is checked in. It records count, condition, marks and label status before loading.'
      };
    case 'marine-insurance-certificate':
      return {
        owner: 'Seller',
        note: 'Required under CIF. The seller arranges cargo insurance to the destination port and gives you the certificate so you can claim if the cargo is damaged.'
      };
    case 'isf-filing':
      return scenario.serviceScope === 'DDP'
        ? {
            owner: 'GlobalVertical assists · Buyer remains ISF Importer',
            note: 'We can prepare and file the ISF with CBP on your written authorization, but the ISF Importer keeps ultimate legal responsibility for accuracy and timing.'
          }
        : {
            owner: 'Buyer / broker',
            note: 'Your broker files with CBP at least 24 hours before vessel loading. GlobalVertical supplies the 10+2 data and a filing-ready pack.'
          };
    case 'carm-authorization':
      return scenario.serviceScope === 'DDP'
        ? {
            owner: 'GlobalVertical as importer of record',
            note: 'When we act as importer of record, we use our BN15 and CARM Client Portal authorization to set up the importer profile and receive CBSA release notices.'
          }
        : {
            owner: 'Buyer / broker',
            note: `Your BN15 and CARM Client Portal authorization must be active before the container arrives. Without it, a ${country.customsShort} broker cannot file.`
          };
    case 'bn15':
      return scenario.serviceScope === 'DDP'
        ? {
            owner: 'GlobalVertical (as IOR) or Buyer',
            note: 'If GlobalVertical is importer of record, we use our own BN15 and CARM profile. If you ask us to use your profile instead, your BN15 and portal access are required.'
          }
        : {
            owner: 'Buyer',
            note: 'Your BN15 identifies the importer in the CARM Client Portal. The broker cannot complete the CBSA entry without a valid importer profile.'
          };
    case 'bicon-assessment':
      return {
        owner: 'GlobalVertical with Buyer',
        note: 'We check BICON conditions before ETD. Any permit, treatment, supplier evidence or seasonal measure is confirmed with you before the container is loaded in China.'
      };
    case 'ispm15-declaration':
      return {
        owner: 'Seller / packer · checked by GlobalVertical',
        note: 'Every solid-wood package, pallet and piece of dunnage needs a visible ISPM 15 heat-treatment mark and must be free of bark and soil. We check it before ETD.'
      };
    case 'customs-entry':
      return scenario.serviceScope === 'DDP'
        ? {
            owner: 'GlobalVertical · paid by GlobalVertical',
            note: `We file the ${country.customsShort} entry as importer of record or through our licensed broker and pay the duties and taxes due on the shipment.`
          }
        : {
            owner: `Buyer / broker · paid by Buyer`,
            note: `Your broker files the ${country.customsShort} entry and you pay duties and taxes. GlobalVertical delivers once the release is confirmed.`
          };
    case 'delivery-order':
      return {
        owner: 'Carrier',
        note: 'Released by the shipping line once the bill of lading is surrendered or the cargo is released. We use it to collect the container and book the final-mile truck.'
      };
    default:
      return { owner: 'Shipment file', note: 'Keep a copy in the shipment file so every party works from the same facts.' };
  }
}

export const SCENARIO_DEFAULTS: ScenarioSelection = {
  country: 'CA',
  tradeTerm: 'FOB',
  serviceScope: 'DAP',
  loadingMode: 'consolidation'
};

export function selectionSummary(selection: ScenarioSelection): string {
  const country = COUNTRIES[selection.country];
  return `${selection.tradeTerm} · ${country.name} · ${selection.serviceScope} · ${
    selection.loadingMode === 'consolidation' ? 'Consolidation at GlobalVertical China Warehouse' : 'Factory Loading'
  }`;
}

export type ComparisonRow = {
  label: string;
  dap: string;
  ddp: string;
};

export function getComparisonRows(countryCode: Scenario['country'], term: TradeTerm, serviceScope: ServiceScope): ComparisonRow[] {
  const country = COUNTRIES[countryCode];
  const countryTwist: ComparisonRow =
    countryCode === 'CA'
      ? {
          label: 'CARM & BN15',
          dap: 'You hold the BN15 and CARM Client Portal authorization, and your broker files under your importer profile.',
          ddp: 'When we act as importer of record, GlobalVertical uses its BN15 and CARM authorization to handle the CBSA administration.'
        }
      : countryCode === 'US'
        ? {
            label: 'ISF 10+2',
            dap: 'Your broker files ISF with CBP at least 24 hours before loading; you remain the ISF Importer.',
            ddp: 'GlobalVertical can assist with filing under your written authorization, but the ISF Importer’s legal responsibility stays on the importer side.'
          }
        : {
            label: 'DAFF biosecurity',
            dap: 'You or your broker respond to DAFF requests, arrange any inspection or treatment, and pay the costs.',
            ddp: 'GlobalVertical coordinates the DAFF process and paperwork, but DAFF keeps its full statutory powers to inspect, treat, return or destroy goods.'
          };

  const rows: ComparisonRow[] = [
    {
      label: 'Import clearance',
      dap: 'Buyer or the buyer’s broker files with the destination customs authority.',
      ddp: 'GlobalVertical files as importer of record or through its licensed broker.'
    },
    {
      label: 'Duties & taxes',
      dap: 'Buyer pays duty, taxes and any customs adjustment directly.',
      ddp: 'GlobalVertical pays the duties and taxes due on the shipment.'
    },
    {
      label: 'Customs exams & holds',
      dap: 'Buyer responds to customs queries and pays exam, storage or demurrage costs.',
      ddp: 'GlobalVertical coordinates responses and pays duties and taxes; pass-through third-party costs can apply as agreed in your DDP terms.'
    },
    countryTwist,
    {
      label: `Final-mile delivery in ${country.name}`,
      dap: 'GlobalVertical delivers to the named place only after your import release is confirmed.',
      ddp: 'GlobalVertical delivers to the named place after it has completed import release and paid duties and taxes.'
    },
    {
      label: 'Best fit',
      dap: 'Buyers with their own importer profile, customs broker and duty payment process.',
      ddp: 'Buyers who want one door-to-door price, fewer handoffs and GlobalVertical owning the import administration.'
    },
    {
      label: 'What DDP does not change',
      dap: 'Product compliance, accurate values, permits and the importer’s own data obligations still sit with the buyer.',
      ddp: 'Product compliance, accurate values, permits, PGA checks and DAFF biosecurity powers do not disappear. The buyer still has to supply correct data.'
    }
  ];

  if (term === 'EXW') {
    rows.push({
      label: 'Origin pickup under EXW',
      dap: 'GlobalVertical collects from the supplier only because the buyer appoints us; the buyer carries risk from the factory door.',
      ddp: 'The same EXW origin handoff applies; DDP adds import clearance, duties and taxes on top.'
    });
  }

  if (serviceScope === 'DAP') {
    rows.push({
      label: 'Current lane',
      dap: 'You are viewing DAP. Import clearance and duties stay on the buyer’s side.',
      ddp: 'Switch to DDP to move import clearance, duties and taxes to GlobalVertical.'
    });
  } else {
    rows.push({
      label: 'Current lane',
      dap: 'Switch to DAP to keep import clearance and duty payment on the buyer’s side.',
      ddp: 'You are viewing DDP. GlobalVertical handles import clearance, duties and taxes.'
    });
  }

  return rows;
}
