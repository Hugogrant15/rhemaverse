import React, { useState } from 'react';
import { CreditCard, X } from 'lucide-react';
import { GivingAccount, VerseItem } from '../../data/sampleData';
import { StudioState } from '../../stores/studioStore';
import { LoveWorldRibbon } from '../LoveWorldRibbon';
import {
  DEFAULT_GIVING_TITLE,
  ESPEES_BANK_LABEL,
  defaultGivingTitle,
  givingLiveText,
  givingTitle,
  isEspees
} from '../../utils/givingText';

interface GivingAccountModalProps {
  editingGiving: GivingAccount | null;
  state: StudioState;
  onSave: (draft: GivingAccount) => Promise<void> | void;
  onClose: () => void;
}

export const GivingAccountModal: React.FC<GivingAccountModalProps> = ({
  editingGiving,
  state,
  onSave,
  onClose
}) => {
  const [givingBank, setGivingBank] = useState(() => editingGiving?.bankName || '');
  const [givingAccountNum, setGivingAccountNum] = useState(() => editingGiving?.accountNumber || '');
  const [givingAccountName, setGivingAccountName] = useState(() => (editingGiving ? givingTitle(editingGiving) : ''));
  const [givingPlateHeading, setGivingPlateHeading] = useState(() =>
    editingGiving ? editingGiving.title || defaultGivingTitle(editingGiving) : DEFAULT_GIVING_TITLE
  );
  const [givingStyle, setGivingStyle] = useState<'plate' | 'band'>(() =>
    editingGiving?.style === 'band' ? 'band' : 'plate'
  );
  const [givingKind, setGivingKind] = useState<'bank' | 'espees'>(() =>
    editingGiving && isEspees(editingGiving) ? 'espees' : 'bank'
  );
  const [hasSecondAccount, setHasSecondAccount] = useState(() =>
    Boolean(editingGiving?.bankName2 && editingGiving?.accountNumber2)
  );
  const [givingBank2, setGivingBank2] = useState(() => editingGiving?.bankName2 || '');
  const [givingAccountNum2, setGivingAccountNum2] = useState(() => editingGiving?.accountNumber2 || '');
  const [givingAccountName2, setGivingAccountName2] = useState(() => editingGiving?.accountName2 || '');

  const espeesForm = givingKind === 'espees';
  const bank1 = espeesForm ? ESPEES_BANK_LABEL : givingBank.trim();
  const bank2 = espeesForm ? ESPEES_BANK_LABEL : givingBank2.trim();
  const secondOn = hasSecondAccount && Boolean(givingAccountNum2.trim() && bank2);

  const draftGiving: GivingAccount = {
    id: editingGiving?.id ?? 'draft',
    accountName: givingAccountName.trim(),
    accountNumber: givingAccountNum.trim(),
    bankName: bank1,
    accountName2: secondOn ? givingAccountName2.trim() || undefined : undefined,
    accountNumber2: secondOn ? givingAccountNum2.trim() : undefined,
    bankName2: secondOn ? bank2 : undefined,
    title:
      givingPlateHeading.trim() && givingPlateHeading.trim() !== defaultGivingTitle({ kind: givingKind })
        ? givingPlateHeading.trim()
        : undefined,
    style: givingStyle === 'band' ? 'band' : undefined,
    kind: espeesForm ? 'espees' : undefined
  };

  const previewVerse: VerseItem = {
    id: `preview-giving-${draftGiving.id}`,
    book: 'CHURCH GIVING',
    chapter: 1,
    verse: 1,
    translation: 'GIVING',
    confidence: 100,
    text: givingLiveText(draftGiving),
    isGiving: true,
    givingAccount: draftGiving
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftGiving.accountNumber || !draftGiving.accountName || !draftGiving.bankName) return;
    await onSave(draftGiving);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <CreditCard className="w-4 h-4" />
            <span>{editingGiving ? 'Edit Giving Account' : 'Add Church Offering Account'}</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* Bank transfer or Espees */}
          <div>
            <span className="text-slate-300 font-bold block mb-1">Type</span>
            <div className="inline-flex rounded-lg overflow-hidden border border-slate-700" role="group" aria-label="Account type">
              {([['bank', 'Bank transfer'], ['espees', 'Espees']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    if (value === givingKind) return;
                    if (!givingPlateHeading.trim() || givingPlateHeading.trim() === defaultGivingTitle({ kind: givingKind })) {
                      setGivingPlateHeading(defaultGivingTitle({ kind: value }));
                    }
                    setGivingKind(value);
                  }}
                  aria-pressed={givingKind === value}
                  className={`px-3 py-1.5 font-bold cursor-pointer transition ${givingKind === value ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {espeesForm && (
              <p className="text-[10px] text-slate-400 mt-1">Givers open the Espees app and enter the code. The plate shows the code where a bank account shows its number.</p>
            )}
          </div>

          {/* How it shows in Ribbon mode */}
          <div>
            <span className="text-slate-300 font-bold block mb-1">On screen as</span>
            <div className="inline-flex rounded-lg overflow-hidden border border-slate-700" role="group" aria-label="Offering style">
              {([['plate', 'Plate'], ['band', 'Full band']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setGivingStyle(value)}
                  aria-pressed={givingStyle === value}
                  className={`px-3 py-1.5 font-bold cursor-pointer transition ${givingStyle === value ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              {givingStyle === 'plate'
                ? 'A blue and gold plate over the camera, with the flags. Two accounts take turns.'
                : 'The older band across the full width of the screen.'}
            </p>
          </div>

          {givingStyle === 'plate' && (
            <div>
              <label htmlFor="give-title" className="text-slate-300 font-bold block mb-1">Title</label>
              <input
                id="give-title"
                type="text"
                placeholder={defaultGivingTitle({ kind: givingKind })}
                value={givingPlateHeading}
                onChange={(e) => setGivingPlateHeading(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">The white tab on top of the plate, e.g. change (NAIRA) to (USD).</p>
            </div>
          )}

          {/* ACCOUNT 1 */}
          <div className="space-y-2.5">
            <div>
              <label htmlFor="give-name" className="text-slate-300 font-bold block mb-1">Account name</label>
              <input
                id="give-name"
                type="text"
                required
                placeholder="e.g. TITHES, OFFERINGS, SPECIAL SEEDS, THANKSGIVING"
                value={givingAccountName}
                onChange={(e) => setGivingAccountName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">{espeesForm ? 'The church or ministry the code belongs to.' : 'Exactly as the bank has it.'}</p>
            </div>

            <div>
              <label htmlFor="give-number" className="text-slate-300 font-bold block mb-1">{espeesForm ? 'Espees code' : 'Account number'}</label>
              <input
                id="give-number"
                type="text"
                inputMode={espeesForm ? 'text' : 'numeric'}
                required
                placeholder={espeesForm ? 'e.g. CEXXXX' : 'e.g. 2030081814'}
                value={givingAccountNum}
                onChange={(e) => setGivingAccountNum(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
              />
            </div>

            {!espeesForm && (
              <div>
                <label htmlFor="give-bank" className="text-slate-300 font-bold block mb-1">Bank</label>
                <input
                  id="give-bank"
                  type="text"
                  required
                  placeholder="e.g. PARALLEX BANK"
                  value={givingBank}
                  onChange={(e) => setGivingBank(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {/* SECOND ACCOUNT */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold select-none">
              <input
                type="checkbox"
                checked={hasSecondAccount}
                onChange={(e) => setHasSecondAccount(e.target.checked)}
                className="rounded text-emerald-500 focus:ring-emerald-500"
              />
              <span>{givingStyle === 'plate' ? 'Add a second account (they take turns)' : 'Show a second account beside it'}</span>
            </label>

            {hasSecondAccount && (
              <div className="p-3 mt-2 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div>
                  <label htmlFor="give-name2" className="text-slate-300 font-bold block mb-1">Account name</label>
                  <input
                    id="give-name2"
                    type="text"
                    placeholder="Leave empty if it's the same name"
                    value={givingAccountName2}
                    onChange={(e) => setGivingAccountName2(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label htmlFor="give-number2" className="text-slate-300 font-bold block mb-1">{espeesForm ? 'Espees code' : 'Account number'}</label>
                  <input
                    id="give-number2"
                    type="text"
                    inputMode={espeesForm ? 'text' : 'numeric'}
                    required
                    placeholder={espeesForm ? 'e.g. CEXXXX' : 'e.g. 0098765432'}
                    value={givingAccountNum2}
                    onChange={(e) => setGivingAccountNum2(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {!espeesForm && (
                  <div>
                    <label htmlFor="give-bank2" className="text-slate-300 font-bold block mb-1">Bank</label>
                    <input
                      id="give-bank2"
                      type="text"
                      required
                      placeholder="e.g. ACCESS BANK"
                      value={givingBank2}
                      onChange={(e) => setGivingBank2(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Strip preview</span>
            <div
              className="rounded-lg overflow-hidden border border-slate-800 bg-[#090a10] flex flex-col justify-end"
              style={{ aspectRatio: state.ribbonHeight === '35%' ? 16 / (9 * 0.35) : 16 / (9 * 0.3) }}
            >
              <LoveWorldRibbon verse={previewVerse} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition shadow-lg"
            >
              {editingGiving ? 'Save Account' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
