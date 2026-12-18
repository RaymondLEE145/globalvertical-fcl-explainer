import { COUNTRIES } from './countries';
import { LOADING_MODES, SERVICE_SCOPES, TRADE_TERMS } from './terms';
import {
  COUNTRY_CODES,
  LOADING_MODE_CODES,
  SERVICE_SCOPE_CODES,
  TRADE_TERM_CODES,
  type AnimationKey,
  type CountryCode,
  type CountryInfo,
  type CountryNote,
  type DocumentId,
  type LoadingMode,
  type LoadingModeInfo,
  type Phase,
  type Role,
  type RoleHandoff,
  type Scenario,
  type ScenarioKey,
  type ScenarioSelection,
  type ScenarioStep,
  type ServiceScope,
  type ServiceScopeInfo,
  type ThreeSceneKey,
  type TradeTerm,
  type TradeTermInfo
} from './types';

type StepDraft = Omit<ScenarioStep, 'order' | 'videoSrc'>;

interface BuildContext {
  countryCode: CountryCode;
  country: CountryInfo;
  term: TradeTerm;
  termInfo: TradeTermInfo;
  scope: ServiceScope;
  scopeInfo: ServiceScopeInfo;
  loading: LoadingMode;
  loadingInfo: LoadingModeInfo;
}

type LensKey = 'intake' | 'check' | 'plan' | 'loading' | 'seal' | 'export' | 'gate' | 'vessel' | 'ocean';

function makeContext(countryCode: CountryCode, term: TradeTerm, scope: ServiceScope, loading: LoadingMode): BuildContext {
  return {
    countryCode,
    country: COUNTRIES[countryCode],
    term,
    termInfo: TRADE_TERMS[term],
    scope,
    scopeInfo: SERVICE_SCOPES[scope],
    loading,
    loadingInfo: LOADING_MODES[loading]
  };
}

const isEXW = (ctx: BuildContext) => ctx.term === 'EXW';
const isFOB = (ctx: BuildContext) => ctx.term === 'FOB';
const isCIF = (ctx: BuildContext) => ctx.term === 'CIF';
const isDAP = (ctx: BuildContext) => ctx.scope === 'DAP';
const isDDP = (ctx: BuildContext) => ctx.scope === 'DDP';

const BASE_TAG: Record<CountryCode, string> = {
  CA: 'Canada · CBSA',
  US: 'United States · CBP',
  AU: 'Australia · ABF / DAFF'
};

const TWIST_TAG: Record<CountryCode, string> = {
  CA: 'Canada · CARM & CBSA',
  US: 'United States · CBP / ISF',
  AU: 'Australia · DAFF biosecurity'
};

const COUNTRY_LENS: Record<CountryCode, Record<LensKey, string>> = {
  CA: {
    intake:
      'For Canada, we confirm the importer’s legal name, BN15 and CARM access early, because CBSA release runs through the CARM Client Portal.',
    check:
      'Canadian-bound cargo needs an invoice that matches the packing list line by line. A mismatch found here is far cheaper than the same mismatch discovered by CBSA at arrival.',
    plan:
      'If several Canadian importers share the container, each shipment needs its own entry and CARM profile. We keep the cargo separated and documented by importer.',
    loading:
      'The container’s number and seal record become part of the Canadian import file. A broken or mismatched seal can trigger a CBSA examination.',
    seal:
      'We log the container and seal numbers in the file your Canadian broker will use. CBSA expects the bill of lading, manifest and entry to tell the same story.',
    export:
      'China export data must match the Canadian invoice and HS code. Catching a discrepancy before the declaration is lodged protects the CBSA entry that follows.',
    gate:
      'We send the arrival notice and draft document pack ahead so your Canadian broker can file in CARM once the carrier releases the bill of lading.',
    vessel:
      'Before the vessel sails, we confirm the Canadian importer details and the CARM release path. A missing importer name is easier to fix now than at the port.',
    ocean:
      'While the container is at sea, we watch the arrival notice and check that the BN15, importer of record and CARM authorization are ready for CBSA filing.'
  },
  US: {
    intake:
      'For the United States, we open the ISF 10+2 worksheet now so the data can be filed with CBP at least 24 hours before vessel loading.',
    check:
      'CBP compares the ISF, entry and bill of lading. We lock down supplier names, HTS codes and quantities while they are still easy to correct.',
    plan:
      'A shared container still produces one entry per importer. We align ISF Importer records, bonds and entries before loading day.',
    loading:
      'CBP and the terminal rely on one consistent container number and seal from gate-in to vessel loading. We verify both before the truck moves.',
    seal:
      'The seal and container number must match the ISF and bill of lading. We lock the evidence into the shipment record before the filing deadline.',
    export:
      'The HTS code and product description you confirm feed both the ISF and the eventual CBP entry. Inconsistent data is the fastest way to an exam.',
    gate:
      'The ISF deadline is measured from vessel loading, not sailing. We diarise 24 hours before loading and confirm the filing receipt before the port closes the window.',
    vessel:
      'After loading, the ISF clock is done but the CBP entry clock is not. We send the entry packet ahead so your broker or our team can file as soon as the bill of lading is released.',
    ocean:
      'After the vessel sails, we track the arrival notice and check that the continuous or single transaction bond, entry data and any PGA requirements are ready.'
  },
  AU: {
    intake:
      'For Australia, we start the BICON check now. Biosecurity conditions often have to be met before the vessel departs China, not after it arrives.',
    check:
      'Australian biosecurity depends on knowing exactly what is inside every package. We record packaging type, wood content and marks at the receipt or loading check.',
    plan:
      'Mixed freight can hide biosecurity risk. We isolate wood packaging, dunnage and any regulated goods so the BICON assessment reflects the real load.',
    loading:
      'DAFF looks at the container as a biosecurity pathway. Clean, dry containers and visible ISPM 15 marks on wood packaging reduce the chance of an inspection.',
    seal:
      'A clean seal is the first line of Australian biosecurity defence. We photograph it and confirm the container is clean, dry and free of loose wood or soil.',
    export:
      'Export data feeds the Australian customs entry and the BICON assessment. We check the goods description, packaging and origin before the declaration is lodged.',
    gate:
      'We confirm BICON conditions and ISPM 15 evidence before ETD. If a permit or treatment is still pending, we tell you before the container is loaded, not after it arrives.',
    vessel:
      'We check seasonal BMSB measures before the box sails. If your goods or sailing date falls inside a risk season, we tell you what DAFF will expect on arrival.',
    ocean:
      'BMSB season and DAFF seasonal measures can change the fate of a container on the water. We check the season and vessel routing while the cargo is still at sea.'
  }
};

function lens(ctx: BuildContext, key: LensKey): string {
  return COUNTRY_LENS[ctx.countryCode][key];
}

function docList(docs: Array<DocumentId | false | undefined>): DocumentId[] {
  return docs.filter((doc): doc is DocumentId => Boolean(doc));
}

/* -------------------------------------------------------------------------- */
/* Shared steps                                                               */
/* -------------------------------------------------------------------------- */

function sealStep(ctx: BuildContext): StepDraft {
  const where = ctx.loading === 'consolidation' ? 'at our China warehouse' : 'at the supplier’s factory';
  return {
    id: 'seal-verification-container-identity-lock',
    phase: 'seal-lock',
    title: 'Seal verification and container identity lock',
    plainEnglish: `This is the step where the container gets its identity: once the seal is on, nobody should open it without a reason. We check the container number, attach a numbered seal ${where} and photograph both before the box moves.`,
    whyItMatters:
      'The container number and seal number tie the physical box to the bill of lading, the export declaration and the customs entry. A mismatch anywhere in that chain can turn into a hold or an exam.',
    whoActs: ['GlobalVertical', 'Trucker'],
    gvAction:
      'We verify the container number against the booking, fit the seal, record the seal number, take timestamped photos and lock the identity record for the carrier and broker.',
    customerAction:
      'Keep the container and seal numbers handy. They will appear on your bill of lading and every customs document, and you may be asked for them at delivery.',
    documents: docList(['bill-of-lading']),
    riskIfMissed:
      'A broken or mismatched seal is treated as a security event. The container can be stopped, inspected and delayed, and a damage claim becomes much harder to prove.',
    countrySpecific: lens(ctx, 'seal'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'seal-lock',
    threeSceneKey: 'seal-lock',
    durationSec: 9,
    roleHandoff: {
      from: 'GlobalVertical',
      to: 'Trucker',
      note: 'We lock the load and hand the sealed container to the trucker for the next leg.'
    },
    milestone: true
  };
}

function exportCustomsStep(ctx: BuildContext): StepDraft {
  const termLead = isEXW(ctx)
    ? 'Export clearance is formally your job under EXW, so you have appointed us to handle it.'
    : isFOB(ctx)
      ? 'Under FOB, the seller is responsible for China export clearance, so we coordinate the filing through our licensed broker with the seller’s authorisation.'
      : 'Under CIF, the seller is responsible for China export clearance, so we coordinate the filing through our licensed broker with the seller’s authorisation.';

  return {
    id: 'export-customs-declaration',
    phase: 'export-customs',
    title: 'Export customs declaration',
    plainEnglish: `${termLead} This is where your goods stop being just cargo and become a customs file. We lodge the China export declaration with the commercial invoice, packing list, HS codes and destination details, and China Customs decides whether to release the box.`,
    whyItMatters:
      'You cannot load a container onto a vessel in China without export release. This is also where the declared value, HS code and destination data must agree with every document that follows.',
    whoActs: isEXW(ctx)
      ? ['Buyer', 'GlobalVertical', 'Customs authority']
      : ['Seller', 'GlobalVertical', 'Customs authority'],
    gvAction:
      'We check the declaration against the invoice and packing list, submit it electronically, answer routine queries, and send you the export release once China Customs clears it.',
    customerAction: isEXW(ctx)
      ? 'Confirm the HS codes, declared value and destination details we send you, and tell us at once if the goods description changes.'
      : 'Confirm the HS codes and product data, and make sure the seller or its authorised representative approves the filing without delay.',
    documents: docList([
      'export-declaration',
      'commercial-invoice',
      'packing-list',
      'certificate-of-origin',
      isCIF(ctx) ? 'marine-insurance-certificate' : undefined
    ]),
    riskIfMissed:
      'A wrong HS code or value can stop the container at the customs gate, trigger an inspection or cause a correction problem at destination. A missed export release means the box never gets on the vessel.',
    countrySpecific: lens(ctx, 'export'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'customs-file',
    threeSceneKey: 'export-customs',
    durationSec: 10,
    roleHandoff: {
      from: 'GlobalVertical',
      to: 'Customs authority',
      note: isEXW(ctx)
        ? 'We lodge at your request under EXW; China Customs now controls the export release decision.'
        : 'We lodge on the seller’s behalf under this term; China Customs now controls the export release decision.'
    },
    milestone: true
  };
}

function portGateStep(ctx: BuildContext): StepDraft {
  const plainEnglish = isEXW(ctx)
    ? 'Our trucker takes the sealed container through the terminal gate and we confirm the vessel booking. From this point the container is in the port’s hands, but the booking, paperwork and any terminal issues are still ours to chase.'
    : isFOB(ctx)
      ? 'The sealed container enters the terminal against the vessel booking. The seller has delivered the cargo on board once loading is complete, so our job here is to make sure the container is accepted, tracked and on the right sailing.'
      : 'The sealed container enters the terminal against the vessel booking. The seller is paying the main carriage, but our operations team makes sure the box is accepted, tracked and loaded as planned.';

  return {
    id: 'port-gate-in-vessel-booking',
    phase: 'port-gate',
    title: 'Port gate-in and vessel booking',
    plainEnglish,
    whyItMatters:
      'Gate-in is where the terminal takes control of the physical box. Miss the booking cut-off or arrive with the wrong paperwork, and the container rolls to a later vessel.',
    whoActs: ['GlobalVertical', 'Trucker', 'Terminal', isEXW(ctx) ? 'Buyer' : 'Seller'],
    gvAction:
      'We send the driver, confirm gate-in and terminal acceptance, check the booking details and monitor cut-off times for the vessel.',
    customerAction:
      'Approve any extra charge or schedule change the terminal raises, and keep the cargo details consistent if the sailing moves.',
    documents: docList(['bill-of-lading', 'export-declaration']),
    riskIfMissed:
      'A late gate-in or a booking mismatch rolls the container to the next sailing. That can add storage, demurrage and re-planning costs before the ship has even left China.',
    countrySpecific: lens(ctx, 'gate'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'port-gate',
    threeSceneKey: 'port-gate',
    durationSec: 9,
    roleHandoff: {
      from: 'Trucker',
      to: 'Terminal',
      note: 'The trucker hands the sealed box to the terminal; the terminal now controls gate-in, storage and loading.'
    },
    milestone: false
  };
}

function vesselStep(ctx: BuildContext): StepDraft {
  const plainEnglish = isEXW(ctx)
    ? 'The terminal lifts your sealed container onto the vessel and the ship departs China. You have carried the risk since the factory door, so this is the moment your cargo leaves Chinese soil under the ocean booking you asked us to manage.'
    : isFOB(ctx)
      ? 'The crane lifts your sealed container onto the vessel and the ship departs China. Once the container is lifted onto the vessel, the risk shifts to you. That’s why FOB is the most common term for buyers who want control of the main carriage.'
      : 'The crane lifts your sealed container onto the vessel and the ship departs China. The risk shifts to you when the container is on board, but the seller is still paying the main freight and insurance to the destination port.';

  return {
    id: 'vessel-loading-departure',
    phase: 'vessel-loading',
    title: 'Vessel loading and departure',
    plainEnglish,
    whyItMatters:
      'Loading on board is the legal dividing line for risk under FOB and CIF, and the last moment for the U.S. ISF window. After the ship sails, problems at sea are handled through insurance, carrier liability and destination planning.',
    whoActs: ['Terminal', 'Carrier', 'GlobalVertical', isEXW(ctx) ? 'Buyer' : 'Seller'],
    gvAction:
      'We track the load confirmation, capture the on-board date and send you the departure update with the vessel, voyage and revised ETA. If the sailing slips, we tell you before the carrier notice does.',
    customerAction:
      'Check the departure notice and your insurance cover. If you need to change the delivery plan at destination, tell us now while the vessel is still at sea.',
    documents: docList(['bill-of-lading']),
    riskIfMissed: isEXW(ctx)
      ? 'A rolled container or shut-out adds days and cost. Because risk moved to you at the factory door, your insurance and delivery plan need to be ready for the change.'
      : 'If the vessel rolls or the container is shut out, the risk handoff still matters. Know exactly when the box was on board and keep your insurance informed.',
    countrySpecific: lens(ctx, 'vessel'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'crane-lift',
    threeSceneKey: 'vessel-loading',
    durationSec: 10,
    roleHandoff: {
      from: 'Terminal',
      to: 'Carrier',
      note: 'The crane places the container on the vessel; the carrier takes custody for the ocean voyage and the risk handoff follows the trade term.'
    },
    milestone: true
  };
}

/* -------------------------------------------------------------------------- */
/* Consolidation origin chain                                                 */
/* -------------------------------------------------------------------------- */

function buildConsolidationSteps(ctx: BuildContext): StepDraft[] {
  const arrivalPlain = isEXW(ctx)
    ? 'Your supplier has made the goods ready at the factory door. Because you appointed us, our truck collects the cartons and pallets and brings them to our China warehouse. The seller’s job under EXW is done at their door.'
    : isFOB(ctx)
      ? 'Under FOB, the seller brings your cargo to our China warehouse as agreed for this consolidation and keeps responsibility for it until it is loaded on board the vessel. We receive it here and take over the operational handoff.'
      : 'Under CIF, the seller delivers your cargo to our China warehouse and has already agreed to pay the main freight and insurance. We become the hands-on operators from this point, even though the seller still carries the commercial obligation for carriage.';

  const arrivalStep: StepDraft = {
    id: 'supplier-cargo-arrives',
    phase: 'origin-intake',
    title: 'Supplier cargo arrives at GlobalVertical China warehouse',
    plainEnglish: arrivalPlain,
    whyItMatters:
      'The origin clock starts when the cargo is physically in our control. From this moment, every carton, pallet and label is tied to a receipt record you can check.',
    whoActs: isEXW(ctx)
      ? ['Buyer', 'GlobalVertical', 'Trucker', 'Warehouse']
      : ['Seller', 'Trucker', 'GlobalVertical', 'Warehouse'],
    gvAction: isEXW(ctx)
      ? 'We book the pickup from the supplier’s factory, truck the cargo to our China warehouse, and issue a signed receipt with photos, piece counts and any visible damage.'
      : isFOB(ctx)
        ? 'We receive the seller’s delivery against your booking, scan every pallet, and confirm what arrived before we release the supplier from the handoff.'
        : 'We receive the seller’s delivery, verify it against the booking, and integrate it into the container plan while the seller’s freight arrangement stays in place.',
    customerAction: isEXW(ctx)
      ? 'Send us the supplier’s pickup address, ready date, contact name and a copy of the commercial invoice and packing list before pickup day.'
      : 'Tell your supplier to deliver to our warehouse on the booked date with the commercial invoice, packing list and delivery note, and share the documents with us in advance.',
    documents: docList(['commercial-invoice', 'packing-list']),
    riskIfMissed: isEXW(ctx)
      ? 'If the pickup is not booked or the supplier is not ready, our warehouse slot is lost and the container may miss its planned sailing.'
      : 'If the seller delivers without the agreed documents or misses the warehouse slot, the cargo cannot be checked in on time and the loading plan slips.',
    countrySpecific: lens(ctx, 'intake'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'pallets-arrive',
    threeSceneKey: 'origin-warehouse',
    durationSec: 8,
    roleHandoff: {
      from: 'Seller',
      to: 'GlobalVertical',
      note: isEXW(ctx)
        ? 'The seller’s EXW duty ends at the factory door; we take physical control only because you appointed us.'
        : 'The seller hands the cargo to our China warehouse; we take over the operational chain from receipt.'
    },
    milestone: false
  };

  const receiptStep: StepDraft = {
    id: 'receipt-check-label-verification',
    phase: 'origin-check',
    title: 'Receipt check and label verification',
    plainEnglish: isEXW(ctx)
      ? 'Now that our truck has delivered your supplier’s cargo, our warehouse team checks it piece by piece. We compare what arrived with the paperwork, count every piece, check labels and marks, and flag any shortage or damage while the truck is still fresh in everyone’s mind.'
      : 'When the seller’s delivery reaches our dock, our team checks it piece by piece. We compare what arrived with the paperwork, count every piece, check labels and marks, and flag any shortage or damage while the truck is still fresh in everyone’s mind.',
    whyItMatters:
      'A receiving check is your first real evidence. If a carton is short, damaged or mislabelled, it is much easier to fix before it disappears into a sealed container.',
    whoActs: ['GlobalVertical', 'Warehouse', isEXW(ctx) ? 'Buyer' : 'Seller'],
    gvAction:
      'We scan carton and pallet labels against the packing list, measure and weigh where needed, and send you a receipt report with exceptions highlighted.',
    customerAction:
      'Review the exception report the same day. Confirm whether we should hold, relabel or load the cargo, and tell the supplier about any shortage.',
    documents: docList(['warehouse-receipt', 'commercial-invoice', 'packing-list']),
    riskIfMissed:
      'A shortage found after loading becomes a dispute with no clear owner. A wrong label can send the wrong cartons to destination and trigger a customs mismatch.',
    countrySpecific: lens(ctx, 'check'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'receipt-scan',
    threeSceneKey: 'receipt-check',
    durationSec: 8,
    roleHandoff: {
      from: 'Trucker',
      to: 'Warehouse',
      note: 'The delivery is complete; the warehouse becomes custodian and our receipt is the evidence.'
    },
    milestone: false
  };

  const planningStep: StepDraft = {
    id: 'consolidation-planning-space-allocation',
    phase: 'origin-plan',
    title: 'Consolidation planning and space allocation',
    plainEnglish:
      'This is the load-planning step. We look at carton sizes, pallet heights, weight and fragility, then decide where each item sits inside the container so the load is stable, full and easy to unload.',
    whyItMatters:
      'A good plan protects the cargo and keeps the container efficient. A bad plan wastes space, crushes cartons and makes destination unloading slower and riskier.',
    whoActs: ['GlobalVertical', 'Warehouse'],
    gvAction:
      'We assign floor positions, stack heights and load order, check weight distribution and produce a loading plan that our dock team and the final delivery team can both use.',
    customerAction:
      'Tell us about fragile items, orientation labels, dangerous goods or unloading constraints at destination before we lock the plan.',
    documents: docList(['packing-list', 'warehouse-receipt']),
    riskIfMissed:
      'A load plan that ignores weight or fragility can cause crushed goods, an unstable container or a failed inspection at the port.',
    countrySpecific: lens(ctx, 'plan'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'space-plan',
    threeSceneKey: 'consolidation-plan',
    durationSec: 8,
    roleHandoff: {
      from: 'GlobalVertical',
      to: 'Warehouse',
      note: 'Planning stays with our consolidation team; the dock team receives the approved loading plan.'
    },
    milestone: false
  };

  const loadingStep: StepDraft = {
    id: 'container-loading-gv-warehouse',
    phase: 'container-loading',
    title: 'Container loading at GV warehouse',
    plainEnglish:
      'The container is parked at our loading bay and our team builds the load exactly to the approved plan. Pallets go in first, heavy items stay low, and nothing is wedged against the doors.',
    whyItMatters:
      'How the container is packed affects cargo damage, port inspections and how quickly the destination team can unload it. This is our load, under our roof.',
    whoActs: ['GlobalVertical', 'Warehouse'],
    gvAction:
      'Our dock team loads, braces and photographs the cargo, then records the final piece count and any last-minute changes before the doors close.',
    customerAction:
      'Keep your phone close. If we find a load problem that changes the plan, we send you a photo and a clear choice before we proceed.',
    documents: docList(['packing-list']),
    riskIfMissed:
      'Poor bracing lets cargo shift at sea, which can damage goods and give a surveyor or customs officer a reason to question the load.',
    countrySpecific: lens(ctx, 'loading'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'container-load',
    threeSceneKey: 'container-loading',
    durationSec: 9,
    roleHandoff: {
      from: 'Warehouse',
      to: 'GlobalVertical',
      note: 'The physical load is complete; GlobalVertical now locks the container and owns the handoff to customs.'
    },
    milestone: true
  };

  return [
    arrivalStep,
    receiptStep,
    planningStep,
    loadingStep,
    sealStep(ctx),
    exportCustomsStep(ctx),
    portGateStep(ctx),
    vesselStep(ctx)
  ];
}

/* -------------------------------------------------------------------------- */
/* Factory loading origin chain                                               */
/* -------------------------------------------------------------------------- */

function buildFactorySteps(ctx: BuildContext): StepDraft[] {
  const bookingPlain = isEXW(ctx)
    ? 'You have asked us to run the origin chain, so we confirm the ocean booking and release an empty container for your supplier’s factory. Under EXW, the seller’s only job is to have the goods ready at their door; everything from here is on your account through us.'
    : isFOB(ctx)
      ? 'We confirm the ocean booking and release an empty container to your supplier’s factory. Under FOB, the seller still has to clear the goods for export and deliver them on board in China, so we coordinate the factory loading around that obligation.'
      : 'We confirm the ocean booking and release an empty container to your supplier’s factory. Under CIF, the seller is paying main freight and insurance, so we align the container release and factory loading with the seller’s chosen sailing.';

  const bookingStep: StepDraft = {
    id: 'booking-confirmed-empty-container-released',
    phase: 'booking',
    title: 'Booking confirmed and empty container released',
    plainEnglish: bookingPlain,
    whyItMatters:
      'An empty container only helps if it reaches the factory at the right time. This step locks the booking, the container type and the loading window.',
    whoActs: ['GlobalVertical', 'Carrier', isEXW(ctx) ? 'Buyer' : 'Seller'],
    gvAction:
      'We confirm the vessel booking, pick up the empty container from the depot and issue the factory loading instructions to the driver and the supplier.',
    customerAction:
      'Confirm the factory address, loading date, contact person and any site restrictions such as a small yard or limited loading hours.',
    documents: docList(['commercial-invoice', 'packing-list']),
    riskIfMissed:
      'A missed empty-container pick-up or a factory that is not ready pushes the whole chain. Empty-container detention and a rolled booking follow quickly.',
    countrySpecific: lens(ctx, 'intake'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'booking-confirm',
    threeSceneKey: 'factory-booking',
    durationSec: 8,
    roleHandoff: {
      from: 'GlobalVertical',
      to: 'Trucker',
      note: 'We release the empty container and hand it to the trucker for delivery to the supplier’s factory.'
    },
    milestone: false
  };

  const emptyTruckStep: StepDraft = {
    id: 'empty-container-trucked-to-factory',
    phase: 'empty-container',
    title: 'Empty container trucked to factory',
    plainEnglish:
      'A trucker collects the empty container from the depot and drives it to your supplier’s factory. The container is still empty, but its number and condition are already part of your shipment record.',
    whyItMatters:
      'The empty container must arrive clean, dry and undamaged, with the right number. A rejected container at the factory gate costs a day before loading even begins.',
    whoActs: ['Trucker', 'GlobalVertical', 'Carrier', 'Seller'],
    gvAction:
      'We check the container’s condition and number before dispatch, track the driver to the factory and keep you posted on arrival.',
    customerAction:
      'Make sure the factory has a safe turning area, someone authorised to sign for the container, and enough time to load before the driver’s cut-off.',
    documents: docList(['packing-list', 'bill-of-lading']),
    riskIfMissed:
      'If the factory cannot accept the container or the driver is turned away, you pay trucking and container detention while the sailing date moves closer.',
    countrySpecific: lens(ctx, 'check'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'empty-truck',
    threeSceneKey: 'empty-container',
    durationSec: 8,
    roleHandoff: {
      from: 'Carrier',
      to: 'Trucker',
      note: 'The carrier releases the empty container; the trucker moves it to the factory under our instructions.'
    },
    milestone: false
  };

  const factoryLoadingStep: StepDraft = {
    id: 'factory-loading-gv-supervision',
    phase: 'container-loading',
    title: 'Factory loading under GV supervision',
    plainEnglish:
      'Our supervisor is on the factory floor while the container is loaded. We check the count, labels, bracing and load order, and we stop the line if something does not match the plan.',
    whyItMatters:
      'Factory loading is faster than warehouse consolidation, but nobody should load a container just because the cartons are close by. The quality of this load follows the box all the way to destination.',
    whoActs: ['Seller', 'GlobalVertical', 'Trucker'],
    gvAction:
      'We supervise the load against the plan, verify carton and pallet counts, check bracing and photograph the loaded container before the doors close.',
    customerAction:
      'Tell your supplier to keep the loading team and a sign-off person available during our supervisor’s window.',
    documents: docList(['packing-list', 'commercial-invoice']),
    riskIfMissed:
      'An unsupervised load can hide shortages, wrong labels or poor stacking. Those problems are expensive to fix once the container is sealed and on the road.',
    countrySpecific: lens(ctx, 'plan'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'factory-lift',
    threeSceneKey: 'factory-loading',
    durationSec: 9,
    roleHandoff: {
      from: 'Seller',
      to: 'GlobalVertical',
      note: 'The seller provides the goods and loading crew; GlobalVertical takes charge of how the container is built and verified.'
    },
    milestone: true
  };

  const returnStep: StepDraft = {
    id: 'container-returned-to-port-or-gv-yard',
    phase: 'container-return',
    title: 'Container returned to port or GV yard',
    plainEnglish:
      'The trucker drives the sealed container back to the port or our yard for export. The box leaves your supplier’s site with its number, seal and loading record already locked.',
    whyItMatters:
      'The container is now out of the factory’s hands. Any gap between factory dispatch and port gate-in is a custody gap that must be covered by the right paperwork and insurance.',
    whoActs: ['Trucker', 'GlobalVertical', 'Terminal'],
    gvAction:
      'We track the truck, confirm the seal is intact on arrival, and send the container into the port or hold it in our yard until the export slot is ready.',
    customerAction:
      'Confirm any change to the delivery plan if your supplier’s factory is far from the port, because transit time and trucking costs change with distance.',
    documents: docList(['bill-of-lading']),
    riskIfMissed:
      'A seal discrepancy or a missed port cut-off on the return leg can strand the container and force a re-booking before export.',
    countrySpecific: lens(ctx, 'loading'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'yard-return',
    threeSceneKey: 'container-return',
    durationSec: 8,
    roleHandoff: {
      from: 'Seller',
      to: 'Trucker',
      note: 'The factory handoff is complete; the trucker now carries the sealed container under GlobalVertical’s instructions.'
    },
    milestone: false
  };

  return [
    bookingStep,
    emptyTruckStep,
    factoryLoadingStep,
    sealStep(ctx),
    returnStep,
    exportCustomsStep(ctx),
    portGateStep(ctx),
    vesselStep(ctx)
  ];
}

/* -------------------------------------------------------------------------- */
/* Country-specific and destination steps                                     */
/* -------------------------------------------------------------------------- */

function isfStep(ctx: BuildContext): StepDraft {
  return {
    id: 'isf-deadline-24-hours-before-loading',
    phase: 'isf-deadline',
    title: 'ISF deadline — 24 hours before loading',
    plainEnglish:
      'The Importer Security Filing (ISF 10+2) is a U.S. CBP filing that must reach CBP at least 24 hours before your container is loaded on the vessel in China. The “10” is importer data such as manufacturer, seller, buyer, ship-to name, country of origin and HS code; the “2” is carrier data such as the vessel stowage plan and container status messages. There is no grace period once the clock runs out.',
    whyItMatters:
      'ISF is a pre-loading security check, not an arrival form. If CBP does not have a complete filing before the 24-hour cut-off, the carrier can be told not to load the container and CBP can pursue liquidated damages.',
    whoActs: isDDP(ctx)
      ? ['Buyer', 'GlobalVertical', 'Customs authority', 'Carrier']
      : ['Buyer', 'Customs authority', 'Carrier'],
    gvAction: isDDP(ctx)
      ? 'We collect the 10+2 data, check it against the commercial invoice, packing list and bill of lading, and can prepare and file the ISF with CBP where you authorise us in writing. We also confirm a continuous bond or a single transaction bond is in place. Helping with the filing does not make us the ISF Importer: that legal responsibility stays with the importer named on the filing.'
      : 'We collect the 10+2 data from your suppliers and send you and your broker a filing-ready pack with the 24-hour deadline highlighted. We confirm the bill of lading data, flag whether the entry will rely on a continuous bond or a single transaction bond, and chase any missing detail so your broker can file on time.',
    customerAction: isDDP(ctx)
      ? 'Confirm the ISF Importer name, importer of record number, consignee number, bond details and supplier data. Choose whether you want us to assist with filing, authorise us in writing, and review the filing receipt we send you. You remain the ISF Importer unless another importer is lawfully named.'
      : 'Confirm the ISF Importer name, importer of record number, consignee number, bond details (continuous or single transaction) and supplier data. Instruct your broker to file with CBP no later than 24 hours before loading, and send us the filing receipt.',
    documents: docList(['isf-filing', 'commercial-invoice', 'packing-list', 'bill-of-lading']),
    riskIfMissed:
      'Late, incomplete or inaccurate ISF can trigger $5,000 in liquidated damages per bill and CBP may hold, inspect or refuse to load the cargo. Fixing it after loading is far more expensive than filing on time.',
    countrySpecific:
      'ISF 10+2 is a U.S. CBP requirement. CBP can issue liquidated damages of $5,000 per bill for a late or inaccurate filing. A continuous bond or a single transaction bond must be valid for the entry, and a Partner Government Agency (PGA) flag can delay release if your product is regulated.',
    countryTag: TWIST_TAG.US,
    animationKey: 'isf-clock',
    threeSceneKey: 'isf-deadline',
    durationSec: 12,
    roleHandoff: isDDP(ctx)
      ? {
          from: 'Buyer',
          to: 'GlobalVertical',
          note: 'We can file on your written authorisation, but the ISF Importer’s legal responsibility stays with the importer.'
        }
      : {
          from: 'Buyer',
          to: 'Customs authority',
          note: 'Your broker files with CBP; GlobalVertical supplies the operational data and deadline control.'
        },
    milestone: true,
    isCountryTwist: true,
    voiceLine: isDDP(ctx)
      ? 'The ISF 10 plus 2 must reach CBP at least 24 hours before loading. Under DDP, GlobalVertical can assist with filing on your written authorization, but the ISF Importer remains legally responsible. Late or inaccurate filing can mean five thousand dollars in liquidated damages and a cargo hold.'
      : 'The ISF 10 plus 2 must reach CBP at least 24 hours before your container is loaded. Your broker files it, and you remain the ISF Importer. Late or inaccurate filing can mean five thousand dollars in liquidated damages and a cargo hold.'
  };
}

function oceanStep(ctx: BuildContext): StepDraft {
  const plainEnglish = isEXW(ctx)
    ? 'Your container is at sea. Because you carried the risk from the factory door and asked us to manage the carriage, we track the vessel, watch for schedule changes and prepare the arrival pack for your destination country.'
    : isFOB(ctx)
      ? 'Your container is at sea, and the risk is yours from the moment it was lifted on board. We track the vessel, watch for schedule changes and prepare the arrival pack while there is still time to fix missing data.'
      : 'Your container is at sea. The seller is paying the main freight and insurance to the destination port, and we are using the voyage time to assemble the arrival pack and line up the destination handoffs.';

  return {
    id: 'ocean-transit-arrival-notice',
    phase: 'ocean-transit',
    title: 'Ocean transit and arrival notice',
    plainEnglish,
    whyItMatters:
      'The sea leg feels quiet, but it is the best window to fix paperwork. A missing CARM authorization, ISF data point or BICON condition discovered now is a phone call; discovered at arrival, it is a delay.',
    whoActs: ['Carrier', 'GlobalVertical', isCIF(ctx) ? 'Seller' : 'Buyer'],
    gvAction: isDDP(ctx)
      ? 'We monitor the vessel, send the arrival notice, pre-build the import file in our name or through our broker, and confirm the duty and tax estimate before arrival.'
      : 'We monitor the vessel, send the arrival notice and draft documents, and coordinate with your nominated import broker so the file is ready for your action.',
    customerAction: isDDP(ctx)
      ? 'Confirm that the product data we hold is complete, review the duty and tax estimate, and flag any permit, PGA or biosecurity document we still need from you.'
      : 'Confirm your broker has the arrival notice, bill of lading and invoice, and that your import bond, CARM access or biosecurity paperwork is ready.',
    documents: docList(['bill-of-lading', 'customs-entry']),
    riskIfMissed:
      'A missing document, bond or authorization while the ship is at sea turns into port storage, demurrage and a later delivery window once the container arrives.',
    countrySpecific: lens(ctx, 'ocean'),
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'ocean-sail',
    threeSceneKey: 'ocean-transit',
    durationSec: 9,
    roleHandoff: {
      from: 'Carrier',
      to: 'GlobalVertical',
      note: 'The carrier sails the container; we take over the arrival notice and prepare the destination handoff.'
    },
    milestone: false
  };
}

function carmStep(ctx: BuildContext): StepDraft {
  const plainEnglish = isDDP(ctx)
    ? 'The CARM Client Portal is where Canadian importers manage their CBSA account, authorise their customs broker, see their entry and pay duties and taxes. Before the container arrives, the importer needs a BN15 business number, access to the portal and an Importer of Record (IOR) profile with the right authorization. Under DDP, when you appoint GlobalVertical as importer of record, we put those CARM administrative actions in place for you.'
    : 'The CARM Client Portal is where Canadian importers manage their CBSA account, authorise their customs broker, see their entry and pay duties and taxes. Before the container arrives, the importer needs a BN15 business number, access to the portal and an Importer of Record (IOR) profile with the right authorization. Under DAP, you or your broker own that setup.';

  return {
    id: 'carm-portal-authorization',
    phase: 'carm-authorization',
    title: 'CARM portal authorization — do this before the container arrives',
    plainEnglish,
    whyItMatters:
      'CBSA release is recorded in CARM and the terminal will not release the container to a trucker until it sees that release. A portal access problem on arrival day cannot be solved by the carrier.',
    whoActs: isDDP(ctx) ? ['GlobalVertical', 'Customs authority'] : ['Buyer', 'Customs authority'],
    gvAction: isDDP(ctx)
      ? 'When we act as importer of record, we use our BN15 and CARM Client Portal authorization to set up the importer profile, delegate our licensed broker and receive CBSA release notices. We do not need you to run the portal; we need accurate product and commercial data from you.'
      : 'We flag the CARM requirement before the vessel is loaded, send you a plain-English checklist, and confirm with your broker that the BN15 and CARM delegation will be active before arrival. We cannot file under your CARM profile unless you authorise us as your broker.',
    customerAction: isDDP(ctx)
      ? 'Share accurate product descriptions, values, HS codes and permits so we can clear as importer of record. If you prefer us to use your BN15 and CARM profile instead of ours, tell us early and activate the right delegation.'
      : 'Sign in to the CARM Client Portal with your BN15, confirm your Importer of Record details and authorise your customs broker to file on your behalf. Send us confirmation that the portal shows the authorization.',
    documents: docList(['carm-authorization', 'bn15', 'commercial-invoice']),
    riskIfMissed:
      'If the CARM authorization is missing, the broker cannot file and the cargo will not be released. CBSA may also hold the goods while storage and demurrage build up.',
    countrySpecific:
      'Canada’s CARM Client Portal authorization is a Canadian import requirement, not a carrier formality. CBSA release is recorded in CARM and the terminal checks it before releasing the container. Under DDP, GlobalVertical acting as importer of record can complete the CARM administrative steps; the importer of record remains responsible for accurate declarations.',
    countryTag: TWIST_TAG.CA,
    animationKey: 'carm-auth',
    threeSceneKey: 'carm-portal',
    durationSec: 12,
    roleHandoff: isDDP(ctx)
      ? {
          from: 'Buyer',
          to: 'GlobalVertical',
          note: 'Importer-of-record duties, including CARM portal administration, move to GlobalVertical under DDP.'
        }
      : {
          from: 'Buyer',
          to: 'Customs authority',
          note: 'You or your broker must hold the BN15 and CARM authorization before CBSA can release the cargo.'
        },
    milestone: true,
    isCountryTwist: true,
    voiceLine: isDDP(ctx)
      ? 'The CARM Client Portal is where Canadian importers authorize their broker and see CBSA release. Under DDP, GlobalVertical acts as importer of record and handles CARM administration for you, using our BN15 and authorization. You still provide accurate product data. If the CARM authorization is missing, the broker cannot file and the cargo will not be released.'
      : 'The CARM Client Portal is where Canadian importers authorize their broker and see CBSA release. Before the container arrives, you need a BN15 business number and an active CARM authorization. If the CARM authorization is missing, the broker cannot file and the cargo will not be released.'
  };
}

function importStep(ctx: BuildContext): StepDraft {
  if (isDAP(ctx)) {
    const plainEnglish =
      ctx.countryCode === 'CA'
        ? 'Under DAP, the buyer still handles import clearance and duties. Your broker files the CBSA entry in CARM, pays duty and taxes, and deals with any CBSA exam or document request. GlobalVertical delivers to the named place once your release is confirmed.'
        : ctx.countryCode === 'US'
          ? 'Under DAP, the buyer still handles import clearance and duties. Your broker files the CBP entry, pays duty and taxes, and confirms a continuous bond or a single transaction bond is in place. If your product is regulated, CBP’s Partner Government Agency (PGA) flag must clear before the container is released. GlobalVertical delivers once that release is confirmed.'
          : 'Under DAP, the buyer still handles import clearance and duties. Your broker lodges the ABF customs declaration and valuation, pays duty and GST, and deals with any ABF query. GlobalVertical delivers to the named place once customs release is confirmed — but biosecurity is a separate door we still have to pass.';

    const countrySpecific =
      ctx.countryCode === 'CA'
        ? 'CBSA releases the cargo through the CARM Client Portal. Release is an entry decision, not a delivery appointment: the terminal will not hand the container to a trucker until the release appears.'
        : ctx.countryCode === 'US'
          ? 'CBP entry release is the customs green light. Continuous bond coverage or a single transaction bond must be valid for this entry. If your product is regulated, the PGA flag must clear before CBP releases the goods.'
          : 'The ABF handles the customs declaration and valuation. The buyer’s broker lodges that declaration and pays duty and GST. ABF customs release does not equal DAFF biosecurity release, which is the next step.';

    return {
      id: 'import-clearance-buyer',
      phase: 'import-clearance',
      title: 'Import clearance handled by Buyer',
      plainEnglish,
      whyItMatters:
        'DAP puts the border in your hands. If your broker, bond or payment is not ready, the container waits at the port even though GlobalVertical has already delivered everything it can on the sea leg.',
      whoActs: ['Buyer', 'Customs authority', 'Terminal'],
      gvAction:
        'We send the arrival notice, bill of lading, invoice and packing list to you and your broker, hold the container at the terminal until release appears, and deliver once you confirm it. We do not file the import entry or pay duty and taxes.',
      customerAction:
        'Make sure your broker is appointed, your bond or payment method is in place, and the entry is filed as soon as the carrier releases the bill of lading. Send us the release confirmation.',
      documents: docList([
        'customs-entry',
        'commercial-invoice',
        'packing-list',
        'bill-of-lading',
        'delivery-order',
        ctx.countryCode === 'CA' ? 'carm-authorization' : undefined,
        ctx.countryCode === 'CA' ? 'bn15' : undefined
      ]),
      riskIfMissed:
        ctx.countryCode === 'AU'
          ? 'If the import entry is late or duty and GST are unpaid, the container sits at the port while storage and demurrage accrue. Even after ABF release, DAFF biosecurity must still clear before delivery.'
          : ctx.countryCode === 'US'
            ? 'If the import entry, bond or PGA clearance is late, the container sits at the port while storage and demurrage accrue. CBP release is required before delivery.'
            : 'If your broker has no authority or the CBSA entry is not filed, the container sits at the port while storage and demurrage accrue. Delivery only starts after release.',
      countrySpecific,
      countryTag:
        ctx.countryCode === 'CA'
          ? 'Canada · CBSA release'
          : ctx.countryCode === 'US'
            ? 'United States · CBP entry'
            : 'Australia · ABF customs',
      animationKey: 'import-clear',
      threeSceneKey: 'import-buyer',
      durationSec: 11,
      roleHandoff: {
        from: 'Buyer',
        to: 'Customs authority',
        note: 'You or your broker file the entry and pay duty and taxes; customs controls the release decision.'
      },
      milestone: true
    };
  }

  const plainEnglish =
    ctx.countryCode === 'CA'
      ? 'DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service. Where you appoint us as importer of record, we file the CBSA entry in CARM, pay duty and taxes and respond to CBSA requests.'
      : ctx.countryCode === 'US'
        ? 'DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service. We file the CBP entry as importer of record or through our licensed broker, pay duty and taxes and confirm the bond. If your product is regulated, a CBP Partner Government Agency (PGA) flag can still hold the entry until that agency signs off; we manage that follow-up.'
        : 'DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service. We lodge the ABF customs declaration and valuation as importer of record or through our licensed broker and pay duty and GST. ABF release does not end the process: DAFF biosecurity clearance is a separate decision that comes next.';

  const countrySpecific =
    ctx.countryCode === 'CA'
      ? 'GlobalVertical files the CBSA entry in CARM as importer of record or through its licensed broker and pays duty and taxes. CBSA release still has to land in CARM before the terminal releases the container.'
      : ctx.countryCode === 'US'
        ? 'GlobalVertical files the CBP entry and pays duty and taxes. We confirm continuous bond versus single transaction bond coverage before filing, and we monitor any PGA flag for regulated products until CBP releases the entry.'
        : 'GlobalVertical lodges the ABF customs declaration and valuation and pays duty and GST as importer of record or through its licensed broker. DAFF biosecurity clearance remains a separate statutory decision in the next step.';

  return {
    id: 'import-clearance-globalvertical',
    phase: 'import-clearance',
    title: 'Import clearance handled by GlobalVertical',
    plainEnglish,
    whyItMatters:
      'DDP removes the broker handoff from your desk, but it does not remove the need for accurate product data. The entry can only be as good as the invoice, packing list and permits behind it.',
    whoActs: ['GlobalVertical', 'Customs authority', 'Terminal'],
    gvAction:
      'We file the customs entry as importer of record or through our licensed broker, pay the duty and taxes due, and respond to customs requests. We also keep the terminal and trucker aligned so the container moves as soon as release lands.',
    customerAction:
      'Provide accurate product data, values, HS codes and any permits or PGA registrations. Confirm the duty and tax estimate we send and tell us at once if the goods or their value change.',
    documents: docList([
      'customs-entry',
      'commercial-invoice',
      'packing-list',
      'bill-of-lading',
      'delivery-order',
      ctx.countryCode === 'CA' ? 'carm-authorization' : undefined,
      ctx.countryCode === 'CA' ? 'bn15' : undefined
    ]),
    riskIfMissed:
      ctx.countryCode === 'AU'
        ? 'If the import entry or payment is wrong, ABF can reject or adjust it. Even after ABF release, DAFF biosecurity must still clear before the container can be delivered.'
        : ctx.countryCode === 'US'
          ? 'If the product data, permits or bond are wrong, CBP can reject the entry or hold the container; a PGA flag can delay release. We keep you informed, but release waits for accurate information.'
          : 'If the product data or permits are wrong, CBSA can reject the entry or adjust the value and duty. We keep you informed, but release waits for accurate information.',
    countrySpecific,
    countryTag:
      ctx.countryCode === 'CA'
        ? 'Canada · CBSA & CARM'
        : ctx.countryCode === 'US'
          ? 'United States · CBP entry & bond'
          : 'Australia · ABF customs',
    animationKey: 'import-clear',
    threeSceneKey: 'import-gv',
    durationSec: 11,
    roleHandoff: {
      from: 'GlobalVertical',
      to: 'Customs authority',
      note: 'We file and pay on the DDP basis; customs still makes its own release decision.'
    },
    milestone: true
  };
}

function daffStep(ctx: BuildContext): StepDraft {
  return {
    id: 'daff-biosecurity-clearance',
    phase: 'biosecurity',
    title: 'DAFF biosecurity clearance — customs release does not equal biosecurity release',
    plainEnglish:
      'Customs release is not the same as biosecurity release in Australia. One door can open while the other is still closed. The ABF handles customs declarations and valuation; DAFF handles biosecurity. Before ETD, we confirm BICON conditions for your goods, check that every solid-wood pallet and piece of dunnage carries a visible ISPM 15 heat-treatment mark, and review seasonal BMSB measures that could affect your goods or sailing. Only when DAFF is satisfied can the container move to final delivery.',
    whyItMatters:
      'DAFF can inspect, treat, return or destroy goods that fail biosecurity rules. That power exists whether you bought on DAP or DDP. Customs release will not save the delivery if the DAFF file is still open.',
    whoActs: ['Biosecurity authority', 'GlobalVertical', ...(isDAP(ctx) ? (['Buyer'] as Role[]) : []), 'Terminal'],
    gvAction:
      'We confirm BICON conditions before ETD, collect the ISPM 15 evidence, lodge the biosecurity information and manage DAFF correspondence. Under DDP we coordinate the process as importer of record or through our broker, but we cannot override a DAFF direction to inspect, treat, return or destroy goods.',
    customerAction:
      'Give us accurate goods descriptions, packaging details, treatment certificates and supplier contacts. If DAFF requests an inspection or treatment, approve the plan quickly so storage and delay costs do not build up.',
    documents: docList([
      'bicon-assessment',
      'ispm15-declaration',
      'commercial-invoice',
      'packing-list',
      'customs-entry'
    ]),
    riskIfMissed:
      'Miss a BICON condition, an ISPM 15 mark or a BMSB treatment window and DAFF can hold the container for inspection, treatment, export or destruction. Those costs and delays sit with the shipment, and customs release will not clear them.',
    countrySpecific:
      'DAFF enforces Australia’s biosecurity rules separately from the ABF. BICON conditions must be confirmed before ETD because some permits and treatments cannot be arranged after arrival. Wood packaging and dunnage need visible ISPM 15 heat-treatment marks. Seasonal BMSB measures can affect specific goods and vessel schedules. DDP does not remove DAFF’s statutory powers; it only moves the administrative coordination to GlobalVertical’s side.',
    countryTag: TWIST_TAG.AU,
    animationKey: 'biosecurity-check',
    threeSceneKey: 'biosecurity',
    durationSec: 12,
    roleHandoff: {
      from: 'Customs authority',
      to: 'Biosecurity authority',
      note: 'ABF customs clearance is done; the file now passes to DAFF for a separate biosecurity decision. GlobalVertical coordinates the response with you.'
    },
    milestone: true,
    isCountryTwist: true,
    voiceLine: 'Customs release is not the same as biosecurity release in Australia. The ABF clears customs, and DAFF handles biosecurity separately. BICON conditions are checked before ETD, wood packaging needs visible ISPM 15 marks, and seasonal BMSB measures can affect your goods. DDP does not remove DAFF’s powers; it only moves the administration to GlobalVertical.'
  };
}

function deliveryStep(ctx: BuildContext): StepDraft {
  const importLine = isDAP(ctx)
    ? 'Once import clearance and any country-specific biosecurity release are confirmed, we collect the container and truck it to your named place. With DAP, the customs entry and duties were handled on your side, but the final-mile trucking, delivery window and proof of delivery are ours.'
    : 'Once GlobalVertical has completed import clearance, duties and taxes and any country-specific biosecurity clearance, we truck the container to your named place. DDP is the version where the door-to-door promise includes the border work, not just the truck.';

  const insuranceLine = isEXW(ctx)
    ? 'Because risk has been yours since the factory door, your own cargo insurance is the policy you will rely on if the goods arrive damaged.'
    : isFOB(ctx)
      ? 'Risk transferred to you on board, so your own marine insurance is what protects the cargo for the sea leg and delivery.'
      : 'If the cargo is damaged, the seller’s CIF insurance certificate is the document your claim will rely on; we will document the delivery and any visible damage.';

  const countrySpecific =
    ctx.countryCode === 'CA'
      ? 'Canadian final delivery often needs a booked receiving window. We confirm dock access, tailgate needs and the site’s hours before dispatch. You inspect the seal and note any visible damage on the proof of delivery before the driver leaves.'
      : ctx.countryCode === 'US'
        ? 'U.S. final-mile deliveries frequently run on appointment windows. We confirm dock or tailgate access, receiving hours and any limited-access conditions before dispatch, and you note seal or cargo damage on the proof of delivery.'
        : 'Australian delivery is booked only after both ABF customs release and DAFF biosecurity clearance are confirmed. We check dock, tailgate or crane access and site hours, and you inspect the seal and record any damage on the proof of delivery.';

  return {
    id: 'final-mile-delivery-pod',
    phase: 'final-delivery',
    title: 'Final-mile delivery and proof of delivery',
    plainEnglish: `${importLine} ${insuranceLine}`,
    whyItMatters:
      'Delivery is not complete when the truck arrives. It is complete when the right container reaches the right site, the receiver signs, and any damage is recorded before the driver leaves.',
    whoActs: ['GlobalVertical', 'Trucker', 'Terminal', 'Buyer'],
    gvAction: isDAP(ctx)
      ? 'We book the final-mile truck, confirm the site can receive the container, arrange the pickup from the terminal after you confirm release, and send you the delivery window and proof-of-delivery record.'
      : 'We book the final-mile truck, arrange terminal pickup once our import and biosecurity releases are in place, confirm site access, and send you the delivery window and proof-of-delivery record.',
    customerAction:
      'Tell us the exact delivery address, receiving hours, access limits (tailgate, dock, crane or forklift) and who will sign. Inspect the container seal and visible cargo before signing and note any damage on the proof of delivery.',
    documents: docList([
      'delivery-order',
      'customs-entry',
      isCIF(ctx) ? 'marine-insurance-certificate' : undefined
    ]),
    riskIfMissed:
      'A missed delivery window, a site that cannot unload, or a signature given before inspecting the seal can add trucking and detention costs and weaken any damage claim.',
    countrySpecific,
    countryTag: BASE_TAG[ctx.countryCode],
    animationKey: 'final-delivery',
    threeSceneKey: 'final-delivery',
    durationSec: 10,
    roleHandoff: isDAP(ctx)
      ? {
          from: 'GlobalVertical',
          to: 'Buyer',
          note: 'You confirmed the import release; we complete the final handoff at the named place once you sign the proof of delivery.'
        }
      : {
          from: 'GlobalVertical',
          to: 'Buyer',
          note: 'We cleared and paid the import side; custody passes to you at the named place when you sign the proof of delivery.'
        },
    milestone: true
  };
}

/* -------------------------------------------------------------------------- */
/* Scenario assembly                                                          */
/* -------------------------------------------------------------------------- */

function orderSteps(loading: LoadingMode, countryCode: CountryCode, ctx: BuildContext): StepDraft[] {
  const exportSteps = loading === 'consolidation' ? buildConsolidationSteps(ctx) : buildFactorySteps(ctx);
  const steps: StepDraft[] = [...exportSteps];

  if (countryCode === 'US') {
    const vesselIndex = steps.findIndex((step) => step.phase === 'vessel-loading');
    steps.splice(vesselIndex, 0, isfStep(ctx));
  }

  steps.push(oceanStep(ctx));

  if (countryCode === 'CA') {
    steps.push(carmStep(ctx));
  }

  steps.push(importStep(ctx));

  if (countryCode === 'AU') {
    steps.push(daffStep(ctx));
  }

  steps.push(deliveryStep(ctx));
  return steps;
}

function buildCountryNotes(ctx: BuildContext): CountryNote[] {
  const notes: CountryNote[] = [];
  const { countryCode, term, scope, loading } = ctx;

  if (countryCode === 'CA') {
    notes.push({
      id: 'carm-first',
      title: 'CARM authorization comes before the container',
      tag: 'CARM',
      tone: 'warning',
      body: isDDP(ctx)
        ? 'When GlobalVertical acts as importer of record, we use our BN15 and CARM Client Portal authorization to handle CBSA administration. You still provide accurate product and commercial data.'
        : 'Under DAP, you or your broker must hold the BN15 and CARM Client Portal authorization. If the CARM authorization is missing, the broker cannot file and the cargo will not be released.'
    });
    notes.push({
      id: 'service-scope',
      title: 'DAP vs DDP at the Canadian border',
      tag: 'Service scope',
      tone: 'info',
      body: isDDP(ctx)
        ? 'GlobalVertical handles the CBSA entry, duties and taxes as importer of record or through its broker. CARM administration moves to our side; product accuracy stays with you.'
        : 'You keep the CBSA entry, duty and tax payment and CARM access. GlobalVertical delivers to the named place once your release is confirmed.'
    });
    notes.push({
      id: 'carm-ior',
      title: 'Who is the importer of record?',
      tag: 'IOR',
      tone: 'info',
      body: 'The importer of record named on the CBSA entry is accountable for the declaration. Under DDP, GlobalVertical can act as importer of record; under DAP, that role stays with you or your importer.'
    });
  }

  if (countryCode === 'US') {
    notes.push({
      id: 'isf-clock',
      title: 'ISF is a pre-loading deadline',
      tag: 'ISF 10+2',
      tone: 'warning',
      body: `ISF must be filed with CBP at least 24 hours before the container is loaded. Late or inaccurate filings can trigger $5,000 per bill in liquidated damages and a CBP hold. ${
        isDDP(ctx)
          ? 'Under DDP, we can assist with filing, but the ISF Importer remains legally responsible.'
          : 'Under DAP, your broker files; we supply the 10+2 data.'
      }`
    });
    notes.push({
      id: 'service-scope',
      title: 'DAP vs DDP at the U.S. border',
      tag: 'Service scope',
      tone: 'info',
      body: isDDP(ctx)
        ? 'GlobalVertical files the CBP entry and pays duty and taxes, confirms continuous or single transaction bond coverage and monitors any PGA flag. ISF filing can be handled with your written authorisation; the ISF Importer stays legally responsible.'
        : 'You or your broker file ISF and the CBP entry and pay duty and taxes. GlobalVertical supplies the data and delivers once CBP entry release is confirmed.'
    });
    notes.push({
      id: 'bond-and-pga',
      title: 'Bond check and PGA flags before the entry',
      tag: 'Bonds & PGA',
      tone: 'info',
      body:
        'Every CBP entry needs a valid continuous bond or a single transaction bond. We confirm which bond covers the shipment. If your product is regulated, a Partner Government Agency (PGA) flag can pause the entry until that agency signs off.'
    });
  }

  if (countryCode === 'AU') {
    notes.push({
      id: 'two-doors',
      title: 'Customs release is not biosecurity release',
      tag: 'DAFF',
      tone: 'warning',
      body: `The ABF handles customs and valuation; DAFF handles biosecurity. BICON conditions must be confirmed before ETD, wood packaging must show visible ISPM 15 heat-treatment marks, and seasonal BMSB measures can affect goods and sailing schedules. ${
        isDDP(ctx)
          ? 'DDP does not remove DAFF’s statutory powers; it moves the administrative coordination to GlobalVertical.'
          : 'Under DAP, you or your broker manage the DAFF response; GlobalVertical coordinates the operational handoff.'
      }`
    });
    notes.push({
      id: 'service-scope',
      title: 'DAP vs DDP at the Australian border',
      tag: 'Service scope',
      tone: 'info',
      body: isDDP(ctx)
        ? 'GlobalVertical handles the ABF customs entry and pays duty and GST, then coordinates DAFF biosecurity. DAFF still makes its own decision and can inspect, treat, return or destroy goods.'
        : 'You or your broker handle ABF customs clearance, duty and GST, and DAFF responses. GlobalVertical delivers once both customs and biosecurity releases are confirmed.'
    });
    notes.push({
      id: 'bicon-ispm-bmsb',
      title: 'BICON before ETD, ISPM 15 before loading',
      tag: 'Biosecurity prep',
      tone: 'info',
      body:
        'BICON conditions must be confirmed before the vessel leaves China. Every solid-wood pallet, crate and piece of dunnage needs a visible ISPM 15 heat-treatment mark, and seasonal BMSB measures can affect certain goods and vessel schedules.'
    });
  }

  notes.push(
    loading === 'consolidation'
      ? {
          id: 'loading-mode',
          title: 'Why the warehouse model gives you cleaner handoffs',
          tag: 'Consolidation',
          tone: 'info',
          body: 'Consolidation at GlobalVertical’s China warehouse puts receipt checks, label verification, load planning and sealing under one roof. We see every carton before it enters the container, so exceptions are documented before you pay for ocean freight.'
        }
      : {
          id: 'loading-mode',
          title: 'What changes with factory loading',
          tag: 'Factory Loading',
          tone: 'info',
          body: 'Factory Loading sends an empty container to your supplier and puts GlobalVertical’s supervisor on the loading floor. The seal lock starts at the factory, and the sealed container comes back to port under our control.'
        }
  );

  if (term === 'EXW') {
    notes.push({
      id: 'term-boundary',
      title: 'EXW is a handoff at the factory door',
      tag: 'EXW',
      tone: 'action',
      body: 'The seller’s job ends when the goods are ready at their factory door. GlobalVertical can still collect, consolidate, export and deliver, but only because you appointed us. Your risk starts at the factory door.'
    });
  } else if (term === 'FOB') {
    notes.push({
      id: 'term-boundary',
      title: 'FOB risk moves on board, not at the port gate',
      tag: 'FOB',
      tone: 'action',
      body: 'The risk handoff happens when the container is lifted onto the vessel. GlobalVertical controls the main carriage after that point on your behalf, while the seller remains responsible for export clearance under FOB.'
    });
  } else {
    notes.push({
      id: 'term-boundary',
      title: 'CIF covers freight and insurance, not import',
      tag: 'CIF',
      tone: 'action',
      body: 'The seller pays main freight and cargo insurance to the destination port, but you still own import clearance and duties unless DDP is added. Risk moves to you when the container is loaded on board, so read the insurance certificate carefully.'
    });
  }

  return notes;
}

function buildHeroSummary(ctx: BuildContext): string {
  const termLine = isEXW(ctx)
    ? 'Under EXW, your responsibility starts at the seller’s factory door, and we step in only because you appointed us.'
    : isFOB(ctx)
      ? 'Under FOB, the seller clears export and hands over on board, so the risk shifts to you when the container is lifted onto the vessel.'
      : 'Under CIF, the seller pays main freight and insurance to the destination port, but you keep import clearance and duties unless you add DDP.';
  const scopeLine = isDAP(ctx)
    ? 'With DAP, you keep import clearance and duties; we deliver to the named place once your release is confirmed.'
    : 'With DDP, we handle import clearance, duties and taxes, so you get a truly door-to-door service.';
  const countryLine =
    ctx.countryCode === 'CA'
      ? 'This lane includes the CARM portal authorization before the container arrives.'
      : ctx.countryCode === 'US'
        ? 'This lane includes the ISF 10+2 deadline 24 hours before the container is loaded.'
        : 'This lane includes DAFF biosecurity clearance after customs release and before final delivery.';
  const loadingLine =
    ctx.loading === 'consolidation'
      ? 'Your cargo is consolidated and sealed at GlobalVertical’s China warehouse.'
      : 'Your empty container is loaded at the supplier’s factory under GlobalVertical supervision.';
  return `${termLine} ${scopeLine} ${countryLine} ${loadingLine}`;
}

function buildScenarioId(country: CountryCode, term: TradeTerm, scope: ServiceScope, loading: LoadingMode): ScenarioKey {
  return `${country}-${term}-${scope}-${loading}` as ScenarioKey;
}

function finaliseSteps(
  country: CountryCode,
  term: TradeTerm,
  scope: ServiceScope,
  loading: LoadingMode,
  drafts: StepDraft[]
): ScenarioStep[] {
  return drafts.map((draft, index) => ({
    ...draft,
    order: index + 1,
    videoSrc: `/videos/${country.toLowerCase()}/${term}/${scope}/${loading}/${draft.id}.mp4`
  }));
}

function buildScenario(
  countryCode: CountryCode,
  term: TradeTerm,
  scope: ServiceScope,
  loading: LoadingMode
): Scenario {
  const ctx = makeContext(countryCode, term, scope, loading);
  const steps = finaliseSteps(countryCode, term, scope, loading, orderSteps(loading, countryCode, ctx));
  const loadingText = loading === 'consolidation' ? 'warehouse consolidation' : 'factory loading';
  const title = `FCL lane: ${term} to ${ctx.country.name} with ${scope} + ${loadingText}`;
  const subtitle = `${steps.length} steps from the factory floor in China to your delivery address in ${ctx.country.name}. Every handoff, document and border check is written in plain English for this exact lane.`;

  return {
    id: buildScenarioId(countryCode, term, scope, loading),
    country: countryCode,
    tradeTerm: term,
    serviceScope: scope,
    loadingMode: loading,
    title,
    subtitle,
    heroSummary: buildHeroSummary(ctx),
    steps,
    countryNotes: buildCountryNotes(ctx)
  };
}

/* -------------------------------------------------------------------------- */
/* Generated catalogue: all 36 lanes are centralised here                     */
/* -------------------------------------------------------------------------- */

function generateAllScenarios(): Scenario[] {
  const scenarios: Scenario[] = [];
  for (const country of COUNTRY_CODES) {
    for (const term of TRADE_TERM_CODES) {
      for (const scope of SERVICE_SCOPE_CODES) {
        for (const loading of LOADING_MODE_CODES) {
          scenarios.push(buildScenario(country, term, scope, loading));
        }
      }
    }
  }
  return scenarios;
}

export const ALL_SCENARIOS: Scenario[] = generateAllScenarios();

export const SCENARIOS = ALL_SCENARIOS.reduce<Record<ScenarioKey, Scenario>>((catalogue, scenario) => {
  catalogue[scenario.id as ScenarioKey] = scenario;
  return catalogue;
}, {} as Record<ScenarioKey, Scenario>);

export function getScenarioKey(selection: ScenarioSelection): ScenarioKey {
  return buildScenarioId(selection.country, selection.tradeTerm, selection.serviceScope, selection.loadingMode);
}

export function getScenario(selection: ScenarioSelection): Scenario {
  return SCENARIOS[getScenarioKey(selection)];
}

export function getScenarioByKey(key: ScenarioKey): Scenario {
  return SCENARIOS[key];
}

export function getScenarioForId(id: string): Scenario | undefined {
  return SCENARIOS[id as ScenarioKey];
}

export function getCountryTwistStep(scenario: Scenario): ScenarioStep | undefined {
  return scenario.steps.find((step) => step.isCountryTwist);
}

export function getVisibleSteps(scenario: Scenario, onlyCountrySpecific: boolean): ScenarioStep[] {
  if (!onlyCountrySpecific) return scenario.steps;
  const filtered = scenario.steps.filter((step) => step.isCountryTwist);
  return filtered.length > 0 ? filtered : scenario.steps;
}

export function getStepIndexById(steps: ScenarioStep[], stepId: string | null): number {
  if (!stepId) return 0;
  const index = steps.findIndex((step) => step.id === stepId);
  return index >= 0 ? index : 0;
}

/* -------------------------------------------------------------------------- */
/* Data integrity checks                                                      */
/* -------------------------------------------------------------------------- */

const CONSOLIDATION_EXPORT_TITLES = [
  'Supplier cargo arrives at GlobalVertical China warehouse',
  'Receipt check and label verification',
  'Consolidation planning and space allocation',
  'Container loading at GV warehouse',
  'Seal verification and container identity lock',
  'Export customs declaration',
  'Port gate-in and vessel booking',
  'Vessel loading and departure'
];

const FACTORY_EXPORT_TITLES = [
  'Booking confirmed and empty container released',
  'Empty container trucked to factory',
  'Factory loading under GV supervision',
  'Seal verification and container identity lock',
  'Container returned to port or GV yard',
  'Export customs declaration',
  'Port gate-in and vessel booking',
  'Vessel loading and departure'
];

function validateScenario(scenario: Scenario): void {
  const fail = (message: string): never => {
    throw new Error(`[scenarios] ${scenario.id}: ${message}`);
  };

  if (scenario.steps.length !== 12) fail(`expected 12 steps, got ${scenario.steps.length}`);

  const ids = new Set<string>();
  const titles = scenario.steps.map((step) => step.title);

  scenario.steps.forEach((step, index) => {
    if (step.order !== index + 1) fail(`step ${step.id} has order ${step.order}, expected ${index + 1}`);
    if (ids.has(step.id)) fail(`duplicate step id ${step.id}`);
    ids.add(step.id);
    if (!step.title || !step.plainEnglish || !step.whyItMatters || !step.gvAction || !step.customerAction) {
      fail(`step ${step.id} is missing required prose`);
    }
    if (!step.riskIfMissed || !step.countrySpecific || !step.countryTag) {
      fail(`step ${step.id} is missing risk or country content`);
    }
    if (step.whoActs.length === 0) fail(`step ${step.id} has no roles`);
    if (step.documents.length === 0) fail(`step ${step.id} has no documents`);
    if (!step.roleHandoff.note || !step.roleHandoff.from || !step.roleHandoff.to) {
      fail(`step ${step.id} has an incomplete role handoff`);
    }
    if (step.durationSec < 6 || step.durationSec > 20) fail(`step ${step.id} has an unexpected duration`);
    if (!step.videoSrc || !step.videoSrc.endsWith(`${step.id}.mp4`)) fail(`step ${step.id} has an invalid video path`);
  });

  const requiredExportTitles = scenario.loadingMode === 'consolidation' ? CONSOLIDATION_EXPORT_TITLES : FACTORY_EXPORT_TITLES;
  requiredExportTitles.forEach((title) => {
    if (!titles.includes(title)) fail(`missing required export title: ${title}`);
  });

  const importIndex = scenario.steps.findIndex((step) => step.phase === 'import-clearance');
  if (importIndex < 0) fail('missing import clearance step');
  const expectedImportTitle =
    scenario.serviceScope === 'DAP' ? 'Import clearance handled by Buyer' : 'Import clearance handled by GlobalVertical';
  if (scenario.steps[importIndex]?.title !== expectedImportTitle) {
    fail(`import clearance title must be "${expectedImportTitle}"`);
  }

  if (scenario.country === 'CA') {
    const carmIndex = scenario.steps.findIndex((step) => step.phase === 'carm-authorization');
    if (carmIndex < 0) fail('missing CARM step');
    if (carmIndex !== importIndex - 1) fail('CARM step must sit immediately before import clearance');
    if (scenario.steps[carmIndex]?.title !== 'CARM portal authorization — do this before the container arrives') {
      fail('CARM step title is not exact');
    }
  }

  if (scenario.country === 'US') {
    const isfIndex = scenario.steps.findIndex((step) => step.phase === 'isf-deadline');
    const vesselIndex = scenario.steps.findIndex((step) => step.phase === 'vessel-loading');
    if (isfIndex < 0) fail('missing ISF step');
    if (vesselIndex < 0) fail('missing vessel loading step');
    if (isfIndex !== vesselIndex - 1) fail('ISF step must sit immediately before vessel loading');
    if (scenario.steps[isfIndex]?.title !== 'ISF deadline — 24 hours before loading') {
      fail('ISF step title is not exact');
    }
  }

  if (scenario.country === 'AU') {
    const daffIndex = scenario.steps.findIndex((step) => step.phase === 'biosecurity');
    if (daffIndex < 0) fail('missing DAFF step');
    if (daffIndex !== importIndex + 1) fail('DAFF step must sit immediately after import clearance');
    if (scenario.steps[daffIndex]?.title !== 'DAFF biosecurity clearance — customs release does not equal biosecurity release') {
      fail('DAFF step title is not exact');
    }
  }

  if (scenario.tradeTerm === 'CIF') {
    if (!scenario.steps.some((step) => step.documents.includes('marine-insurance-certificate'))) {
      fail('CIF must include a marine insurance certificate');
    }
  }

  if (scenario.country === 'CA') {
    if (!scenario.steps.some((step) => step.documents.includes('carm-authorization'))) fail('Canada lane needs CARM authorization');
    if (!scenario.steps.some((step) => step.documents.includes('bn15'))) fail('Canada lane needs BN15');
  }
  if (scenario.country === 'US' && !scenario.steps.some((step) => step.documents.includes('isf-filing'))) {
    fail('U.S. lane needs ISF filing');
  }
  if (scenario.country === 'AU') {
    if (!scenario.steps.some((step) => step.documents.includes('bicon-assessment'))) fail('Australia lane needs BICON assessment');
    if (!scenario.steps.some((step) => step.documents.includes('ispm15-declaration'))) {
      fail('Australia lane needs ISPM 15 declaration');
    }
  }

  if (scenario.countryNotes.length < 4) fail('each scenario needs at least four country notes');
  if (!scenario.title || !scenario.subtitle || !scenario.heroSummary) fail('scenario copy is incomplete');
}

ALL_SCENARIOS.forEach(validateScenario);
