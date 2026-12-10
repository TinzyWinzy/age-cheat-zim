import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

// The individual game card passport a child carries. It is a physical
// ID-sized card whose QR opens the live team card record, so an official
// scanning it at the gate sees current registry status rather than a
// static print. No photo is shown because no raw image is ever stored,
// which the card footer states plainly. The same component renders on
// screen and in print, inside a .print-area container.

const initialsOf = (name) =>
  String(name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const shortDid = (did) => (did && did.length > 26 ? `${did.slice(0, 14)}...${did.slice(-8)}` : did || '');

const serialOf = (did) => {
  const hex = String(did || '').replace(/[^0-9a-f]/gi, '').toUpperCase();
  return hex ? hex.slice(-6) : '000000';
};

export default function GameCard({ athlete, schoolName }) {
  const cardUrl = athlete?.did ? `${window.location.origin}/team-card/${encodeURIComponent(athlete.did)}` : '';
  const status = athlete?.status || 'Active';
  return (
    <div className="game-card" style={{
      width: '340px', maxWidth: '100%', aspectRatio: '85 / 54', borderRadius: '14px',
      background: 'var(--at-paper, #fffdf9)', color: 'var(--at-ink, #101828)',
      border: '1px solid var(--at-neutral-800, #101828)', boxShadow: '0 10px 24px rgba(16,24,40,0.18)',
      padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      fontFamily: 'var(--at-font-family)', breakInside: 'avoid',
      WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: '13px', letterSpacing: '0.04em' }}>AgeTrust Zimbabwe</div>
          <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--at-neutral-600, #475467)' }}>
            Game Card · Athlete Passport
          </div>
        </div>
        <span style={{
          fontSize: '9px', fontWeight: 800, letterSpacing: '0.08em', padding: '3px 8px', borderRadius: '999px',
          background: status === 'Active' ? 'var(--at-success-bg, #dcfae6)' : 'var(--at-error-bg, #fee4e2)',
          color: status === 'Active' ? 'var(--at-success-text, #027a48)' : 'var(--at-error-text, #b42318)',
        }}>{status.toUpperCase()}</span>
      </div>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <div style={{
          width: '52px', height: '52px', borderRadius: '50%', flex: 'none',
          background: 'var(--at-ink, #101828)', color: 'var(--at-paper, #fffdf9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '17px',
        }}>{initialsOf(athlete?.name)}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: '17px', lineHeight: 1.1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {athlete?.name || 'Athlete'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--at-neutral-700, #344054)' }}>
            {[schoolName, athlete?.sport].filter(Boolean).join(' · ')}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--at-neutral-700, #344054)' }}>
            Born {athlete?.dob || '—'}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', flex: 'none', textAlign: 'center' }}>
          {cardUrl && <QRCodeSVG value={cardUrl} size={72} level="M" bgColor="#FFFDF9" fgColor="#0B1F3A" />}
          <div style={{ fontSize: '8px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--at-neutral-600, #475467)' }}>Scan at gate</div>
        </div>
      </div>

      <div>
        <div style={{ fontFamily: 'var(--at-font-mono, monospace)', fontSize: '10px', wordBreak: 'break-all', color: 'var(--at-neutral-700, #344054)' }}>
          {shortDid(athlete?.did)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--at-neutral-600, #475467)', marginTop: '4px' }}>
          <span>AT-ZW · {serialOf(athlete?.did)}</span>
          <span>No photo stored · Biometric hash only</span>
        </div>
      </div>
    </div>
  );
}
