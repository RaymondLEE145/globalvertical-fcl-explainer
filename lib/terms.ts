import type {
  LoadingMode,
  LoadingModeInfo,
  ResponsibilityRanges,
  ServiceScope,
  ServiceScopeInfo,
  TradeTerm,
  TradeTermInfo
} from './types';

export const TRADE_TERMS: Record<TradeTerm, TradeTermInfo> = {
  EXW: {
    code: 'EXW',
    name: 'Ex Works',
    shortDescriptor: 'Factory door',
    pickerDescription: 'The seller’s job ends when the goods are ready at their factory door.',
    handoffMoment: 'factory door',
    handoffTitle: 'Factory door handoff',
    boundaryCopy:
      'Under EXW, your responsibility starts at the seller’s factory door. GlobalVertical can still pick up, consolidate, export and deliver, but only because you asked us to.',
    gvRole: 'we collect, consolidate, export and carry the cargo because you appointed us',
    buyerRole: 'you carry the risk from the factory door and remain the importer on the destination side',
    riskLine: 'Risk and cost move to you at the factory door.',
    bestFor: 'Buyers who already control their suppliers and want to build the origin chain around their own forwarder.'
  },
  FOB: {
    code: 'FOB',
    name: 'Free On Board',
    shortDescriptor: 'On board in China',
    pickerDescription: 'The seller clears the cargo for export and puts it on board the vessel in China.',
    handoffMoment: 'point the container is lifted on board',
    handoffTitle: 'On-board risk handoff',
    boundaryCopy:
      'Once the container is lifted onto the vessel, the risk shifts to you. That’s why FOB is the most common term for buyers who want control of the main carriage.',
    gvRole: 'we run the consolidation, export coordination, ocean booking and destination delivery after the seller’s handoff',
    buyerRole: 'you take the risk once the container is on board and control the main carriage through us',
    riskLine: 'Risk moves to you when the container is lifted on board in China.',
    bestFor: 'Buyers who want to choose the freight forwarder and control the ocean leg while leaving export clearance to the seller.'
  },
  CIF: {
    code: 'CIF',
    name: 'Cost, Insurance and Freight',
    shortDescriptor: 'Freight + insurance',
    pickerDescription: 'The seller pays for main freight and insurance to the destination port.',
    handoffMoment: 'destination port, after the seller has paid freight and insurance',
    handoffTitle: 'Destination-port handoff',
    boundaryCopy:
      'CIF gets your cargo to the destination port and covers main freight and insurance, but import clearance and duties still sit with the buyer unless you add DDP.',
    gvRole: 'we coordinate the origin chain, monitor the seller-paid carriage and take over delivery once the cargo reaches the destination port',
    buyerRole: 'you still own import clearance, duties and taxes unless DDP is added, even though the seller paid main freight',
    riskLine: 'Risk moves to you when the container is loaded on board, but the seller pays freight and insurance to the destination port.',
    bestFor: 'Buyers who want freight and insurance bundled by the seller but still want a clear view of the destination handoffs.'
  }
};

export const SERVICE_SCOPES: Record<ServiceScope, ServiceScopeInfo> = {
  DAP: {
    code: 'DAP',
    name: 'Delivered at Place',
    shortDescriptor: 'Buyer clears import',
    pickerDescription: 'We deliver to the named place, but you keep import clearance, duties and taxes.',
    handoffTitle: 'Import handoff · Buyer',
    boundaryCopy:
      'DAP means GlobalVertical delivers to the named place, but the buyer still handles import clearance and duties.',
    gvRole: 'we deliver to the named place after your import release is confirmed',
    buyerRole: 'you handle import clearance, duties and taxes with your own broker or importer profile'
  },
  DDP: {
    code: 'DDP',
    name: 'Delivered Duty Paid',
    shortDescriptor: 'We clear import',
    pickerDescription: 'We handle import clearance, duties and taxes so you receive a true door-to-door service.',
    handoffTitle: 'Import handoff · GlobalVertical',
    boundaryCopy:
      'DDP means GlobalVertical handles import clearance, duties and taxes, so the buyer receives a truly door-to-door service.',
    gvRole: 'we handle import clearance, duties and taxes as importer of record or through our licensed broker',
    buyerRole: 'you provide accurate product and compliance data and receive the cargo at the door'
  }
};

export const LOADING_MODES: Record<LoadingMode, LoadingModeInfo> = {
  consolidation: {
    code: 'consolidation',
    name: 'Consolidation at GlobalVertical China Warehouse',
    shortLabel: 'GV warehouse consolidation',
    chipLabel: 'GV warehouse',
    pickerDescription: 'Suppliers deliver to our China warehouse. We check, plan, load and seal the container there.',
    dockLabel: 'GV warehouse consolidation',
    summary: 'Your suppliers’ cargo comes to our China warehouse, where we check it, plan the load and build the container under our own seal.'
  },
  factory: {
    code: 'factory',
    name: 'Factory Loading',
    shortLabel: 'Factory loading',
    chipLabel: 'Factory Loading',
    pickerDescription: 'We send an empty container to your supplier’s factory and supervise loading there.',
    dockLabel: 'Factory loading',
    summary: 'We release an empty container, truck it to your supplier’s factory, supervise the load and bring the sealed box back to port.'
  }
};

const SELLER_END: Record<TradeTerm, number> = {
  EXW: 8,
  FOB: 34,
  CIF: 44
};

const GV_END_DAP: Record<TradeTerm, number> = {
  EXW: 68,
  FOB: 64,
  CIF: 70
};

export const GV_END_DDP = 94;

/**
 * Percent of the door-to-door job owned by each party.
 * The seller's end moves with the trade term. The buyer's end moves when DDP is added.
 */
export function getResponsibilityRanges(term: TradeTerm, scope: ServiceScope): ResponsibilityRanges {
  const sellerEnd = SELLER_END[term];
  const gvEnd = scope === 'DDP' ? GV_END_DDP : GV_END_DAP[term];
  return {
    sellerEnd,
    gvEnd,
    seller: [0, sellerEnd],
    gv: [sellerEnd, gvEnd],
    buyer: [gvEnd, 100]
  };
}

export function getZoneForValue(value: number, ranges: ResponsibilityRanges): 'seller' | 'gv' | 'buyer' {
  if (value < ranges.sellerEnd) return 'seller';
  if (value < ranges.gvEnd) return 'gv';
  return 'buyer';
}

export function getFormatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
