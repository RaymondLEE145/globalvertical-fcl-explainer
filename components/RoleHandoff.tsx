import type { Role, RoleHandoff as RoleHandoffType } from '@/lib/types';
import { ArrowRightIcon } from './Icons';

export function roleTone(role: Role): 'seller' | 'gv' | 'buyer' | 'authority' | 'logistics' {
  if (role === 'GlobalVertical') return 'gv';
  if (role === 'Buyer') return 'buyer';
  if (role === 'Seller') return 'seller';
  if (role === 'Customs authority' || role === 'Biosecurity authority') return 'authority';
  return 'logistics';
}

interface RoleHandoffProps {
  handoff: RoleHandoffType;
  className?: string;
}

export function RoleHandoff({ handoff, className = '' }: RoleHandoffProps) {
  return (
    <section
      className={`handoff ${className}`.trim()}
      aria-label={`Role handoff: responsibility passes from ${handoff.from} to ${handoff.to}`}
    >
      <h4 className="micro-label">Role handoff</h4>
      <div className="handoff__row">
        <span className="role-chip" data-tone={roleTone(handoff.from)}>
          {handoff.from}
        </span>
        <ArrowRightIcon size={18} className="handoff__arrow" />
        <span className="role-chip" data-tone={roleTone(handoff.to)}>
          {handoff.to}
        </span>
      </div>
      <p className="handoff__note">{handoff.note}</p>
    </section>
  );
}
